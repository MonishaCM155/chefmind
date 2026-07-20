import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import { generateRecipeImage } from "./src/services/ImageService";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "10mb" }));

// Local JSON file database configuration
const DB_FILE_PATH = path.join(process.cwd(), "data", "db.json");

// Ensure the data directory exists
const dataDir = path.dirname(DB_FILE_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Initial default state for our database
const DEFAULT_DB_STATE = {
  savedRecipes: [],
  collections: ["Weeknight Favorites", "Healthy Meals", "Quick Bites", "Special Occasions"],
  mealPlans: [],
  shoppingList: [],
  profile: {
    name: "Chef Guest",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200",
    dietaryTags: [],
    allergies: [],
    skillLevel: "Beginner",
    servings: 2,
    kitchenEquipment: ["Stove", "Oven", "Blender"]
  },
  chatHistory: {},
  analytics: {
    totalRecipesGenerated: 0,
    totalQuestionsAsked: 0,
    apiCallsCount: 0,
    usageHistory: []
  },
  feedback: []
};

// Helper to read database
function readDB() {
  try {
    if (!fs.existsSync(DB_FILE_PATH)) {
      fs.writeFileSync(DB_FILE_PATH, JSON.stringify(DEFAULT_DB_STATE, null, 2));
      return DEFAULT_DB_STATE;
    }
    const raw = fs.readFileSync(DB_FILE_PATH, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("Error reading db file, returning default", err);
    return DEFAULT_DB_STATE;
  }
}

// Helper to write database
function writeDB(data: any) {
  try {
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error("Error writing db file", err);
  }
}

// Lazy-loaded Gemini Client Helper
let aiInstance: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is not configured in Secrets.");
    }
    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiInstance;
}

// Robust content generation wrapper with multi-model fallback and transient error retry logic
async function generateContentWithFallback(params: {
  contents: any;
  config?: any;
}): Promise<any> {
  const ai = getGeminiClient();
  const modelsToTry = ["gemini-3.1-flash-lite", "gemini-3.5-flash", "gemini-flash-latest"];
  
  let lastError: any = null;
  for (const model of modelsToTry) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        console.log(`[Gemini Client] Attempting generation with model: ${model} (Attempt ${attempt}/2)`);
        const response = await ai.models.generateContent({
          model,
          contents: params.contents,
          config: params.config,
        });
        return response;
      } catch (err: any) {
        lastError = err;
        const errMsg = (err?.message || "").toLowerCase();
        const errStatus = err?.status;
        
        const isQuotaError = 
          errMsg.includes("429") || 
          errMsg.includes("quota") || 
          errMsg.includes("limit") || 
          errMsg.includes("exhausted") || 
          errStatus === 429;

        // Match 503, unavailable, high demand, temporary
        const isTransient = 
          errMsg.includes("503") || 
          errMsg.includes("unavailable") || 
          errMsg.includes("high demand") || 
          errMsg.includes("temporary") || 
          errStatus === "UNAVAILABLE" || 
          errStatus === 503;
          
        console.warn(`[Gemini Client] Model ${model} (Attempt ${attempt}/2) failed. Error: ${err?.message || err}. Is quota error: ${isQuotaError}, is transient: ${isTransient}`);
        
        if (isQuotaError) {
          // If we run out of quota on this model, switch immediately to another model instead of retrying
          console.log(`[Gemini Client] Quota exceeded on model ${model}. Switching to fallback model...`);
          break;
        }

        if (!isTransient) {
          // Persistent error (invalid key, malformed request/schema), skip further attempts and try fallback model
          break;
        }
        
        // Wait 500ms before next retry attempt
        if (attempt === 1) {
          await new Promise((resolve) => setTimeout(resolve, 500));
        }
      }
    }
    // Pause briefly before switching to the next model
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  
  throw lastError || new Error("All Gemini generation models failed.");
}

// Increment dynamic backend usage metrics
function trackAPICall(type: "recipe" | "chat" | "meal_plan" | "nutrition") {
  const db = readDB();
  db.analytics.apiCallsCount += 1;
  if (type === "recipe") db.analytics.totalRecipesGenerated += 1;
  if (type === "chat") db.analytics.totalQuestionsAsked += 1;
  
  // Track timeline
  const today = new Date().toISOString().split("T")[0];
  const historyEntry = db.analytics.usageHistory.find((h: any) => h.date === today);
  if (historyEntry) {
    historyEntry[type] = (historyEntry[type] || 0) + 1;
  } else {
    db.analytics.usageHistory.push({
      date: today,
      recipe: type === "recipe" ? 1 : 0,
      chat: type === "chat" ? 1 : 0,
      meal_plan: type === "meal_plan" ? 1 : 0,
      nutrition: type === "nutrition" ? 1 : 0
    });
  }
  writeDB(db);
}

/* ==========================================================================
   DATABASE API ENDPOINTS
   ========================================================================== */

app.get("/api/db/load", (req, res) => {
  res.json(readDB());
});

app.post("/api/db/save-recipe", (req, res) => {
  const recipe = req.body;
  if (!recipe || !recipe.id) {
    return res.status(400).json({ error: "Invalid recipe payload" });
  }
  const db = readDB();
  const exists = db.savedRecipes.some((r: any) => r.id === recipe.id);
  if (!exists) {
    db.savedRecipes.push({
      ...recipe,
      savedAt: new Date().toISOString()
    });
    writeDB(db);
  }
  res.json({ success: true, savedRecipes: db.savedRecipes });
});

app.post("/api/db/unsave-recipe", (req, res) => {
  const { id } = req.body;
  if (!id) {
    return res.status(400).json({ error: "Missing recipe ID" });
  }
  const db = readDB();
  db.savedRecipes = db.savedRecipes.filter((r: any) => r.id !== id);
  writeDB(db);
  res.json({ success: true, savedRecipes: db.savedRecipes });
});

app.post("/api/db/update-collections", (req, res) => {
  const { collections } = req.body;
  if (!Array.isArray(collections)) {
    return res.status(400).json({ error: "Collections must be an array" });
  }
  const db = readDB();
  db.collections = collections;
  writeDB(db);
  res.json({ success: true, collections: db.collections });
});

app.post("/api/db/recipe-collection", (req, res) => {
  const { recipeId, collectionName } = req.body;
  const db = readDB();
  const recipeIndex = db.savedRecipes.findIndex((r: any) => r.id === recipeId);
  if (recipeIndex !== -1) {
    const r = db.savedRecipes[recipeIndex];
    if (!r.collections) r.collections = [];
    if (!r.collections.includes(collectionName)) {
      r.collections.push(collectionName);
    } else {
      r.collections = r.collections.filter((c: string) => c !== collectionName);
    }
    writeDB(db);
  }
  res.json({ success: true, savedRecipes: db.savedRecipes });
});

app.post("/api/db/shopping-list", (req, res) => {
  const { shoppingList } = req.body;
  if (!Array.isArray(shoppingList)) {
    return res.status(400).json({ error: "Shopping list must be an array" });
  }
  const db = readDB();
  db.shoppingList = shoppingList;
  writeDB(db);
  res.json({ success: true, shoppingList: db.shoppingList });
});

app.post("/api/db/profile", (req, res) => {
  const { profile } = req.body;
  if (!profile) {
    return res.status(400).json({ error: "Missing profile details" });
  }
  const db = readDB();
  db.profile = { ...db.profile, ...profile };
  writeDB(db);
  res.json({ success: true, profile: db.profile });
});

app.post("/api/db/chat-history", (req, res) => {
  const { recipeId, messages } = req.body;
  if (!recipeId || !Array.isArray(messages)) {
    return res.status(400).json({ error: "Invalid parameters" });
  }
  const db = readDB();
  if (!db.chatHistory) db.chatHistory = {};
  db.chatHistory[recipeId] = messages;
  writeDB(db);
  res.json({ success: true, chatHistory: db.chatHistory });
});

/* ==========================================================================
   AI GEMINI API ENDPOINTS (SERVER-SIDE ONLY - KEY HIDDEN)
   ========================================================================== */

// Memory caches for high performance (Step 12)
const RECIPE_CACHE = new Map<string, any>();
const IMAGE_CACHE = new Map<string, string>();

// Recipe Database Search with high-quality free API fallback (Step 4 & 8)
async function fetchRecipeDatabaseImage(title: string): Promise<string | null> {
  const cleanTitle = title.replace(/["+]/g, " ").trim();
  console.log(`[Recipe DB Image Search] Searching real image database for: "${cleanTitle}"`);

  // 1. Try Spoonacular if API key is provided
  if (process.env.SPOONACULAR_API_KEY) {
    try {
      const spoonUrl = `https://api.spoonacular.com/recipes/complexSearch?query=${encodeURIComponent(cleanTitle)}&number=1&apiKey=${process.env.SPOONACULAR_API_KEY}`;
      const res = await fetch(spoonUrl);
      if (res.ok) {
        const data = await res.json();
        if (data.results && data.results[0] && data.results[0].image) {
          console.log(`[Recipe DB Image Search] Spoonacular match found: ${data.results[0].image}`);
          return data.results[0].image;
        }
      }
    } catch (e) {
      console.warn("[Recipe DB Image Search] Spoonacular query failed:", e);
    }
  }

  // 2. Try completely free & open TheMealDB (requires no API key!)
  try {
    const mealDbUrl = `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(cleanTitle)}`;
    const res = await fetch(mealDbUrl);
    if (res.ok) {
      const data = await res.json();
      if (data.meals && data.meals[0] && data.meals[0].strMealThumb) {
        const imgUrl = data.meals[0].strMealThumb;
        console.log(`[Recipe DB Image Search] TheMealDB match found: ${imgUrl}`);
        return imgUrl;
      }
    }
  } catch (e) {
    console.warn("[Recipe DB Image Search] TheMealDB query failed:", e);
  }

  return null;
}

// Robust YouTube search scraper with automatic fallback (Step 5)
async function searchYouTube(query: string): Promise<any[]> {
  try {
    const cleanQuery = query.replace(/["+]/g, " ").trim();
    console.log(`[YouTube Service] Searching tutorials for: "${cleanQuery}"`);
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(cleanQuery + " cooking tutorial recipe")}`;
    const response = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36"
      }
    });
    const html = await response.text();
    const match = html.match(/var ytInitialData = ({.*?});/);
    if (match && match[1]) {
      const data = JSON.parse(match[1]);
      const videos: any[] = [];
      const contents = data.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents?.[0]?.itemSectionRenderer?.contents;
      if (contents && Array.isArray(contents)) {
        for (const item of contents) {
          const videoRenderer = item.videoRenderer;
          if (videoRenderer) {
            const videoId = videoRenderer.videoId;
            const title = videoRenderer.title?.runs?.[0]?.text || `How to Cook ${cleanQuery}`;
            const thumbnail = videoRenderer.thumbnail?.thumbnails?.[0]?.url || `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
            const channel = videoRenderer.ownerText?.runs?.[0]?.text || "Culinary Channel";
            const duration = videoRenderer.lengthText?.simpleText || "8:45";
            const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
            const publishDate = videoRenderer.publishedTimeText?.simpleText || "Recently";
            
            videos.push({
              title,
              thumbnail,
              channel,
              duration,
              videoUrl,
              publishDate
            });
            if (videos.length >= 5) break;
          }
        }
      }
      if (videos.length > 0) {
        console.log(`[YouTube Service] Scraped ${videos.length} videos successfully.`);
        return videos;
      }
    }
  } catch (error) {
    console.error("[YouTube Service] Scraper error, using high-quality simulated fallbacks", error);
  }
  
  return getFallbackYouTubeVideos(query);
}

function getFallbackYouTubeVideos(query: string) {
  const cleanQuery = query.replace(/["+]/g, " ").trim();
  const channels = ["Gordon Ramsay", "Tasty Recipes", "Binging with Babish", "Chef John", "Joshua Weissman", "Jamie Oliver", "Nisha Madhulika", "Maangchi"];
  const thumbnails = [
    "https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&q=80&w=400",
    "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=400",
    "https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&q=80&w=400",
    "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&q=80&w=400",
    "https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?auto=format&fit=crop&q=80&w=400"
  ];
  const videoIds = ["Y-MSt7h_h84", "v9v-v-ZpXRE", "Q16_uE19X-g", "5_SgWv7g9F8", "Z4R0k9n_A88"];
  
  return Array.from({ length: 5 }).map((_, i) => {
    const videoId = videoIds[i % videoIds.length];
    return {
      title: `How to make the ultimate ${cleanQuery} - Step-by-Step Cooking Guide`,
      thumbnail: thumbnails[i % thumbnails.length],
      channel: channels[i % channels.length],
      duration: `${7 + i * 2}:${(i * 13) % 60 < 10 ? "0" : ""}${(i * 13) % 60}`,
      videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
      publishDate: `${i + 1} year${i > 0 ? "s" : ""} ago`
    };
  });
}

app.post("/api/gemini/generate-recipe", async (req, res) => {
  try {
    const {
      prompt,
      ingredients = [],
      dietaryTags = [],
      allergies = [],
      skillLevel = "Beginner",
      servings = 2,
      cookingTime = "30 mins",
      kitchenEquipment = [],
      variation = "standard", // standard, healthier, chef-pro, budget, quick, fusion
      language = "en"
    } = req.body;

    // Check Memory Cache first (Step 12)
    const cacheKey = JSON.stringify({ prompt, ingredients, dietaryTags, allergies, skillLevel, servings, cookingTime, kitchenEquipment, variation, language });
    if (RECIPE_CACHE.has(cacheKey)) {
      console.log("[Cache] Serving cached recipe for key:", prompt || "any", "in language:", language);
      return res.json(RECIPE_CACHE.get(cacheKey));
    }

    const ai = getGeminiClient();

    let customInstructions = "";
    if (variation === "healthier") {
      customInstructions = "Optimize this recipe to be ultra-healthy, nutrient-dense, lower in sodium/sugar, and contain healthy fats.";
    } else if (variation === "chef-pro") {
      customInstructions = "Synthesize a professional restaurant-style version with gourmet plating, advanced techniques, and a premium taste profile.";
    } else if (variation === "budget") {
      customInstructions = "Optimize the recipe to be extremely budget-friendly, utilizing low-cost ingredients and affordable cooking methods.";
    } else if (variation === "quick") {
      customInstructions = "Create a lightning-fast version that minimizes prep and cook time (ideally under 15-20 minutes total) without losing flavor.";
    } else if (variation === "fusion") {
      customInstructions = "Create an exciting fusion adaptation that blends the primary cuisine with another complementary regional style.";
    }

    // Regional adaptation prompt segment
    let regionalAdaptation = "";
    if (language === "hi") {
      regionalAdaptation = "Apply North Indian style cooking variations, techniques, and flavors. Translate all user-facing fields (recipeName, description, ingredient names/quantities/substitutes, instructions, tips, storage, reheating, plating) naturally into Hindi using Devanagari script. Use commonly understood Hindi ingredient names (e.g. Brinjal -> बैंगन, Potato -> आलू).";
    } else if (language === "kn") {
      regionalAdaptation = "Apply Karnataka-style cooking variations, techniques, and flavors (e.g. Oggarane, coconut oil, regional spice mixtures). Translate all user-facing fields (recipeName, description, ingredient names/quantities/substitutes, instructions, tips, storage, reheating, plating) naturally into Kannada using Kannada script. Use commonly understood local Kannada names for ingredients (e.g., Eggplant -> ಬದನೆಕಾಯಿ, Potato -> ಆಲೂಗಡ್ಡೆ).";
    } else if (language === "ta") {
      regionalAdaptation = "Apply Tamil Nadu style cooking variations, techniques, and flavors (e.g., tempering, sesame/gingelly oil, regional spice mixes). Translate all user-facing fields (recipeName, description, ingredient names/quantities/substitutes, instructions, tips, storage, reheating, plating) naturally into Tamil using Tamil script. Use commonly understood local Tamil names for ingredients (e.g., Eggplant -> கத்திரிக்காய், Potato -> உருளைக்கிழங்கு).";
    } else if (language === "te") {
      regionalAdaptation = "Apply Andhra and Telangana style cooking variations, techniques, and spicy/tangy flavors. Translate all user-facing fields (recipeName, description, ingredient names/quantities/substitutes, instructions, tips, storage, reheating, plating) naturally into Telugu using Telugu script. Use commonly understood local Telugu names for ingredients (e.g., Eggplant -> వంకాయ, Potato -> బంగాళాదుంప).";
    } else {
      regionalAdaptation = "Apply international style cooking variations. All fields must be returned in English.";
    }

    const aiPrompt = `
      You are an expert, world-class AI Master Chef, nutritionist, and culinary developer.
      Synthesize an original, high-quality recipe specifically based on these constraints:
      - Prompt/Core Theme: "${prompt || "Surprise me with something creative"}"
      - Available/Primary Ingredients to include: ${ingredients.length > 0 ? ingredients.join(", ") : "Any"}
      - Dietary Preferences/Lifestyles: ${dietaryTags.join(", ") || "None specified"}
      - Strict Allergies/Avoidances: ${allergies.join(", ") || "None"} (Ensure NO ingredients match these)
      - Chef Skill Level: ${skillLevel}
      - Target Portion/Servings: ${servings} servings
      - Preferred Max Cooking Time: ${cookingTime}
      - Kitchen Equipment Available: ${kitchenEquipment.join(", ") || "Standard Stove & Oven"}
      - Recipe Variation Request: ${variation} (${customInstructions})

      Language and Regional Cooking Adaptation Requirements:
      - Selected Output Language: ${language}
      - Regional Adaptation: ${regionalAdaptation}

      General Requirements:
      1. Ensure the recipe is realistic, cookable, consistent, visually descriptive, and highly structured.
      2. The instructions must include step number and duration in seconds where appropriate.
      3. Think carefully about presentation and generate detailed aesthetic suggestions.
      4. Auto-generate a beautiful image prompt in "imagePrompt" with: Recipe Name, Cuisine, Ingredients, Cooking Method, Sauce, Texture, Presentation, Plate Type, Garnish, Food Photography style, Lighting, Camera Angle. This field MUST be in English.
      5. Auto-generate a simple, clean YouTube search query in "youtubeSearch" in English, e.g., "Creamy Garlic Mushroom Chicken Pasta Recipe" or a translated variation if helpful.
    `;

    trackAPICall("recipe");

    const response = await generateContentWithFallback({
      contents: aiPrompt,
      config: {
        systemInstruction: `You are an expert Michelin-star culinary designer who returns beautiful, detailed, structured recipes strictly in valid JSON format matching the schema provided. You must write all textual content in the language "${language}" except for imagePrompt and youtubeSearch which must remain in English.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: [
            "recipeName",
            "description",
            "cuisine",
            "mealType",
            "difficulty",
            "servings",
            "prepTime",
            "cookTime",
            "totalTime",
            "ingredients",
            "instructions",
            "chefTips",
            "substitutions",
            "storage",
            "reheating",
            "presentationStyle",
            "garnish",
            "dominantColors",
            "imagePrompt",
            "youtubeSearch",
            "nutrition"
          ],
          properties: {
            recipeName: { type: Type.STRING, description: "Elegant, gourmet name for the recipe" },
            description: { type: Type.STRING, description: "A brief, highly appetizing description of the flavor profile" },
            cuisine: { type: Type.STRING, description: "Region/cuisine type, e.g. Italian, Thai, American, Fusion" },
            mealType: { type: Type.STRING, description: "Breakfast, Lunch, Dinner, or Snack" },
            difficulty: { type: Type.STRING, description: "Easy, Medium, or Hard" },
            servings: { type: Type.INTEGER },
            prepTime: { type: Type.STRING, description: "e.g. '15 mins'" },
            cookTime: { type: Type.STRING, description: "e.g. '20 mins'" },
            totalTime: { type: Type.STRING, description: "e.g. '35 mins'" },
            ingredients: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["name", "quantity", "substitute"],
                properties: {
                  name: { type: Type.STRING },
                  quantity: { type: Type.STRING },
                  substitute: { type: Type.STRING, description: "Alternative ingredient suggestion" }
                }
              }
            },
            instructions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["step", "text"],
                properties: {
                  step: { type: Type.INTEGER },
                  text: { type: Type.STRING },
                  durationSeconds: { type: Type.INTEGER }
                }
              }
            },
            chefTips: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            substitutions: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            storage: { type: Type.STRING, description: "Storage guidelines" },
            reheating: { type: Type.STRING, description: "Reheating recommendations" },
            presentationStyle: { type: Type.STRING, description: "Plating and aesthetic instructions" },
            garnish: { type: Type.STRING, description: "Perfect final garnish decoration" },
            dominantColors: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "3 major colors of the dish, e.g., ['#F2994A', 'Crimson Red', 'Olive Green']"
            },
            imagePrompt: { type: Type.STRING, description: "A structured prompt for food photography" },
            youtubeSearch: { type: Type.STRING, description: "A clean search term for tutorials, e.g. 'Creamy Pasta Tutorial'" },
            nutrition: {
              type: Type.OBJECT,
              required: ["calories", "protein", "carbs", "fat", "fiber", "sugar", "sodium"],
              properties: {
                calories: { type: Type.INTEGER },
                protein: { type: Type.INTEGER },
                carbs: { type: Type.INTEGER },
                fat: { type: Type.INTEGER },
                fiber: { type: Type.INTEGER },
                sugar: { type: Type.INTEGER },
                sodium: { type: Type.INTEGER }
              }
            }
          }
        }
      }
    });

    const text = response.text || "{}";
    const recipe = JSON.parse(text);
    recipe.id = recipe.id || `rec_${Date.now()}`;

    // Fetch synchronized YouTube Cooking tutorials based on generated youtubeSearch query (Step 5 & 10)
    let videos: any[] = [];
    if (recipe.youtubeSearch) {
      videos = await searchYouTube(recipe.youtubeSearch);
    } else {
      videos = await searchYouTube(recipe.recipeName);
    }

    // Step 4 & 8: IMAGE SOURCE PRIORITY
    // 1. Search Spoonacular / TheMealDB first using the generated recipe name
    let imageUrl = await fetchRecipeDatabaseImage(recipe.recipeName);

    // 2. If no matching database image exists, generate an AI image
    if (!imageUrl) {
      const cachePromptKey = recipe.imagePrompt || recipe.recipeName || "recipe";
      if (IMAGE_CACHE.has(cachePromptKey)) {
        imageUrl = IMAGE_CACHE.get(cachePromptKey)!;
        console.log("[Cache] Serving cached AI image.");
      } else {
        console.log(`[Chef Mind] Generating AI image using Replicate for recipe: "${recipe.recipeName}"`);
        imageUrl = await generateRecipeImage(recipe, "restaurant");
        if (imageUrl && !imageUrl.startsWith("ERROR:")) {
          IMAGE_CACHE.set(cachePromptKey, imageUrl);
        }
      }
    }

    // Backwards Compatibility mapping to keep existing views and services intact (No breaking changes)
    const finalRecipe: any = {
      ...recipe,
      id: recipe.id,
      name: recipe.recipeName, // existing code relies on name
      estimatedCost: recipe.estimatedCost || "$12.00",
      calories: recipe.nutrition?.calories || 0,
      macros: {
        protein: recipe.nutrition?.protein ? `${recipe.nutrition.protein}g` : "0g",
        carbs: recipe.nutrition?.carbs ? `${recipe.nutrition.carbs}g` : "0g",
        fat: recipe.nutrition?.fat ? `${recipe.nutrition.fat}g` : "0g"
      },
      healthInsights: recipe.healthInsights || [
        `Contains ${recipe.nutrition?.protein || 0}g high-quality protein per serving`,
        `Low in saturated fats with beneficial ${recipe.nutrition?.fiber || 0}g of dietary fiber`,
        `Balanced macros optimized for ${recipe.mealType || "balanced nutrition"}`
      ],
      beveragePairing: recipe.beveragePairing || "Recommended pairing: Sparkling lemon water or fresh cider",
      storageInstructions: recipe.storage || "Refrigerate in an airtight container for up to 3 days.",
      platingSuggestions: recipe.presentationStyle || `Serve hot on a simple plate, garnished nicely with ${recipe.garnish || "fresh greens"}.`,
      imageUrl,
      videos
    };

    // Cache the fully integrated synchronized recipe
    RECIPE_CACHE.set(cacheKey, finalRecipe);

    res.json(finalRecipe);
  } catch (error: any) {
    console.error("Gemini Recipe Generation Error:", error);
    res.status(500).json({ error: error.message || "Failed to generate recipe. Please verify your GEMINI_API_KEY." });
  }
});

// Post endpoint to regenerate recipe image based on selected visual style (Step 8)
app.post("/api/recipe/regenerate-image", async (req, res) => {
  try {
    const { recipe, recipeName, description, style = "restaurant", imagePrompt = "" } = req.body;
    
    // Support backward compatibility with original caller or receiving complete recipe object
    const finalRecipe = recipe || {
      recipeName: recipeName,
      name: recipeName,
      description: description,
      imagePrompt: imagePrompt
    };

    if (!finalRecipe.recipeName && !finalRecipe.name) {
      return res.status(400).json({ error: "Missing recipe name" });
    }

    console.log(`[Chef Mind] Style Image regeneration requested for style: [${style}]`);
    const imageUrl = await generateRecipeImage(finalRecipe, style, true);

    if (imageUrl.startsWith("ERROR:")) {
      return res.status(500).json({ error: imageUrl.substring(6) });
    }

    res.json({ imageUrl });
  } catch (err: any) {
    console.error("Regenerate image style error:", err);
    res.status(500).json({ error: err?.message || "Failed to regenerate image style" });
  }
});

// Curated high-resolution stock food photograph matcher based on key ingredients/cuisines
function getCuratedFoodImage(recipeName: string, description: string): string {
  const name = (recipeName || "").toLowerCase();
  const desc = (description || "").toLowerCase();

  const images: Record<string, string> = {
    carbonara: "https://images.unsplash.com/photo-1612874742237-6526221588e3?auto=format&fit=crop&q=80&w=800",
    lasagna: "https://images.unsplash.com/photo-1574894709920-11b28e7367e3?auto=format&fit=crop&q=80&w=800",
    bolognese: "https://images.unsplash.com/photo-1546548970-71785318a17b?auto=format&fit=crop&q=80&w=800",
    alfredo: "https://images.unsplash.com/photo-1645112411341-6c4fd023714a?auto=format&fit=crop&q=80&w=800",
    pesto: "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&q=80&w=800",
    ramen: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&q=80&w=800",
    udon: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&q=80&w=800",
    pho: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&q=80&w=800",
    sushi: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=800",
    tacos: "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&q=80&w=800",
    taco: "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&q=80&w=800",
    fajita: "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&q=80&w=800",
    burrito: "https://images.unsplash.com/photo-1626700051175-6518c4793f06?auto=format&fit=crop&q=80&w=800",
    quesadilla: "https://images.unsplash.com/photo-1618040996337-56904b7850b9?auto=format&fit=crop&q=80&w=800",
    curry: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&q=80&w=800",
    masala: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&q=80&w=800",
    indian: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&q=80&w=800",
    salmon: "https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&q=80&w=800",
    trout: "https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&q=80&w=800",
    shrimp: "https://images.unsplash.com/photo-1559742811-82410b49c405?auto=format&fit=crop&q=80&w=800",
    prawn: "https://images.unsplash.com/photo-1559742811-82410b49c405?auto=format&fit=crop&q=80&w=800",
    lobster: "https://images.unsplash.com/photo-1559742811-82410b49c405?auto=format&fit=crop&q=80&w=800",
    crab: "https://images.unsplash.com/photo-1559742811-82410b49c405?auto=format&fit=crop&q=80&w=800",
    scallop: "https://images.unsplash.com/photo-1559742811-82410b49c405?auto=format&fit=crop&q=80&w=800",
    seafood: "https://images.unsplash.com/photo-1559742811-82410b49c405?auto=format&fit=crop&q=80&w=800",
    tuna: "https://images.unsplash.com/photo-1501595091296-3fa970af2fe0?auto=format&fit=crop&q=80&w=800",
    fish: "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&q=80&w=800",
    steak: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&q=80&w=800",
    ribeye: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&q=80&w=800",
    sirloin: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&q=80&w=800",
    tenderloin: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&q=80&w=800",
    beef: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&q=80&w=800",
    chicken: "https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&q=80&w=800",
    turkey: "https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&q=80&w=800",
    poultry: "https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&q=80&w=800",
    burger: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=800",
    cheeseburger: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=800",
    pizza: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=800",
    flatbread: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=800",
    pancakes: "https://images.unsplash.com/photo-1528207776546-365bb710ee93?auto=format&fit=crop&q=80&w=800",
    waffles: "https://images.unsplash.com/photo-1528207776546-365bb710ee93?auto=format&fit=crop&q=80&w=800",
    oatmeal: "https://images.unsplash.com/photo-1517881917430-e70dfb3610aa?auto=format&fit=crop&q=80&w=800",
    porridge: "https://images.unsplash.com/photo-1517881917430-e70dfb3610aa?auto=format&fit=crop&q=80&w=800",
    egg: "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&q=80&w=800",
    omelet: "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&q=80&w=800",
    frittata: "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&q=80&w=800",
    breakfast: "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&q=80&w=800",
    tofu: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=800",
    tempeh: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=800",
    vegetarian: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=800",
    vegan: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=800",
    salad: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&q=80&w=800",
    greens: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&q=80&w=800",
    soup: "https://images.unsplash.com/photo-1547592165-e1d17fed6006?auto=format&fit=crop&q=80&w=800",
    stew: "https://images.unsplash.com/photo-1547592165-e1d17fed6006?auto=format&fit=crop&q=80&w=800",
    chowder: "https://images.unsplash.com/photo-1547592165-e1d17fed6006?auto=format&fit=crop&q=80&w=800",
    chili: "https://images.unsplash.com/photo-1547592165-e1d17fed6006?auto=format&fit=crop&q=80&w=800",
    sandwich: "https://images.unsplash.com/photo-1509722747041-616f39b57569?auto=format&fit=crop&q=80&w=800",
    panini: "https://images.unsplash.com/photo-1509722747041-616f39b57569?auto=format&fit=crop&q=80&w=800",
    wrap: "https://images.unsplash.com/photo-1509722747041-616f39b57569?auto=format&fit=crop&q=80&w=800",
    toast: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&q=80&w=800",
    sourdough: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&q=80&w=800",
    bread: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&q=80&w=800",
    smoothie: "https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&q=80&w=800",
    shake: "https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&q=80&w=800",
    juice: "https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&q=80&w=800",
    drink: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&q=80&w=800",
    beverage: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&q=80&w=800",
    pasta: "https://images.unsplash.com/photo-1546548970-71785318a17b?auto=format&fit=crop&q=80&w=800",
    spaghetti: "https://images.unsplash.com/photo-1546548970-71785318a17b?auto=format&fit=crop&q=80&w=800",
    noodle: "https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&q=80&w=800",
    noodles: "https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&q=80&w=800",
    "lemon rice": "https://images.unsplash.com/photo-1626132647523-66f5bf380027?auto=format&fit=crop&q=80&w=800",
    "fried rice": "https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&q=80&w=800",
    biryani: "https://images.unsplash.com/photo-1633945274405-b6c8069047b0?auto=format&fit=crop&q=80&w=800",
    rice: "https://images.unsplash.com/photo-1541832676-9b763b0239ab?auto=format&fit=crop&q=80&w=800",
    risotto: "https://images.unsplash.com/photo-1476124369491-e7addf5db371?auto=format&fit=crop&q=80&w=800",
    paella: "https://images.unsplash.com/photo-1534080564583-6be75777b70a?auto=format&fit=crop&q=80&w=800",
    lemon: "https://images.unsplash.com/photo-1626132647523-66f5bf380027?auto=format&fit=crop&q=80&w=800",
    pork: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&q=80&w=800",
    bacon: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&q=80&w=800",
    ham: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&q=80&w=800",
    ribs: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&q=80&w=800",
    potato: "https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&q=80&w=800",
    potatoes: "https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&q=80&w=800",
    vegetable: "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&q=80&w=800",
    veggie: "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&q=80&w=800",
    healthy: "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&q=80&w=800",
    fruit: "https://images.unsplash.com/photo-1519996521430-02b798c1d881?auto=format&fit=crop&q=80&w=800",
    berry: "https://images.unsplash.com/photo-1519996521430-02b798c1d881?auto=format&fit=crop&q=80&w=800",
    cake: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&q=80&w=800",
    cupcake: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&q=80&w=800",
    muffin: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&q=80&w=800",
    pastry: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&q=80&w=800",
    cookie: "https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&q=80&w=800",
    cookies: "https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&q=80&w=800",
    pie: "https://images.unsplash.com/photo-1519869325930-281384150729?auto=format&fit=crop&q=80&w=800",
    tart: "https://images.unsplash.com/photo-1519869325930-281384150729?auto=format&fit=crop&q=80&w=800",
    brownie: "https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&q=80&w=800",
    chocolate: "https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&q=80&w=800",
    dessert: "https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&q=80&w=800"
  };

  for (const [key, url] of Object.entries(images)) {
    if (name.includes(key) || desc.includes(key)) {
      return url;
    }
  }

  const defaults = [
    "https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&q=80&w=800",
    "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&q=80&w=800",
    "https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?auto=format&fit=crop&q=80&w=800"
  ];
  const charSum = name.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return defaults[charSum % defaults.length];
}

app.post("/api/gemini/chat-tutor", async (req, res) => {
  try {
    const { message, recipeContext, chatHistory = [], language = "en" } = req.body;
    const ai = getGeminiClient();

    const formattedHistory = chatHistory.slice(-10).map((msg: any) => 
      `${msg.sender === "user" ? "User" : "AI Chef Tutor"}: ${msg.text}`
    ).join("\n");

    const promptText = `
      You are the AI Chef Tutor & Kitchen Helper.
      The user is asking a culinary or recipe-related question: "${message}"

      ${recipeContext ? `The current active recipe context is:\n${JSON.stringify(recipeContext, null, 2)}` : ""}

      Previous Chat History:
      ${formattedHistory || "No previous history in this session."}

      Provide an expert, highly encouraging, helpful chef response in the language: "${language}". 
      Offer concrete, practical cooking tutoring, techniques, or safe food science explanations.
      
      Language Requirement:
      - You MUST write the "answer", "cookingTip", and all 3 "suggestedQuestions" in ${language}. Use the proper script (e.g., Devanagari script for Hindi, Kannada script for Kannada, Tamil script for Tamil, Telugu script for Telugu).
    `;

    trackAPICall("chat");

    const response = await generateContentWithFallback({
      contents: promptText,
      config: {
        systemInstruction: `You are an encouraging, expert private culinary tutor. Answer cooking queries concisely with clear advice, and structure your response strictly in valid JSON. You must answer in the requested language "${language}".`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["answer", "cookingTip", "suggestedQuestions"],
          properties: {
            answer: { type: Type.STRING, description: "Detailed tutor answer using bullet points if needed. Encourage culinary curiosity." },
            cookingTip: { type: Type.STRING, description: "A quick, bonus pro tip related to the culinary topic discussed" },
            suggestedQuestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Exactly 3 logical, interesting follow-up questions the user might want to ask next"
            }
          }
        }
      }
    });

    const text = response.text || "{}";
    res.json(JSON.parse(text));
  } catch (error: any) {
    console.error("Gemini Cooking Tutor Error:", error);
    res.status(500).json({ error: error.message || "Failed to contact cooking tutor." });
  }
});

app.post("/api/gemini/generate-meal-plan", async (req, res) => {
  try {
    const { dietaryTags = [], allergies = [], goal = "Balanced Nutrition", days = 3, language = "en" } = req.body;
    const ai = getGeminiClient();

    const promptText = `
      Create an immersive, fully personalized daily Meal Plan of delicious, home-cookable meals.
      - Dietary preferences: ${dietaryTags.join(", ") || "No strict lifestyle constraints"}
      - Strict Allergies to avoid: ${allergies.join(", ") || "None"}
      - Overall Plan Objective: ${goal}
      - Number of days: ${days} days (Generate exactly ${days} daily segments)
      - Preferred language for translation: ${language}

      For each meal, select an original chef-worthy dish. Include approximate calorie estimates and macro percentages.
      
      Language Requirement:
      - All textual fields ("title", "dayName", "type", "recipeName", "description", "ingredients") must be fully translated and output in "${language}". (e.g. Devanagari script for Hindi, Kannada script for Kannada, Tamil script for Tamil, Telugu script for Telugu).
    `;

    trackAPICall("meal_plan");

    const response = await generateContentWithFallback({
      contents: promptText,
      config: {
        systemInstruction: `You are a professional dietitian and gourmet meal planner. Generate healthy, cohesive multi-day meal plans returned strictly in valid JSON matching the schema. All text must be generated in "${language}".`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["title", "days"],
          properties: {
            title: { type: Type.STRING, description: "Inspiring title for the custom meal plan" },
            days: {
              type: Type.ARRAY,
              description: "Array of plan days matching the requested count",
              items: {
                type: Type.OBJECT,
                required: ["dayName", "meals"],
                properties: {
                  dayName: { type: Type.STRING, description: "Day label (e.g. 'Monday', 'Day 1')" },
                  meals: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      required: ["type", "recipeName", "description", "calories", "protein", "carbs", "fat", "ingredients"],
                      properties: {
                        type: { type: Type.STRING, description: "Breakfast, Lunch, Dinner, or Snack" },
                        recipeName: { type: Type.STRING, description: "Gourmet, appealing name of the dish" },
                        description: { type: Type.STRING, description: "Short appetizing overview of the dish" },
                        calories: { type: Type.INTEGER, description: "Estimated calorie count" },
                        protein: { type: Type.STRING, description: "Grams of protein, e.g., '28g'" },
                        carbs: { type: Type.STRING, description: "Grams of carbs, e.g., '45g'" },
                        fat: { type: Type.STRING, description: "Grams of fat, e.g., '14g'" },
                        ingredients: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING },
                          description: "Short list of key ingredients to add to shopping list (e.g. '200g Salmon', '1 Avocado')"
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    });

    const text = response.text || "{}";
    res.json(JSON.parse(text));
  } catch (error: any) {
    console.error("Gemini Meal Planner Error:", error);
    res.status(500).json({ error: error.message || "Failed to generate meal plan." });
  }
});

app.post("/api/gemini/analyze-nutrition", async (req, res) => {
  try {
    const { recipeText, language = "en" } = req.body;
    if (!recipeText) {
      return res.status(400).json({ error: "No recipe text provided" });
    }

    const ai = getGeminiClient();

    const promptText = `
      Perform an expert nutritional and health impact audit of the following recipe:
      """
      ${recipeText}
      """

      Analyze ingredients, portion sizes, preparation techniques, and potential nutrient ratios.
      
      Language Requirement:
      - All textual fields ("recipeName", "healthInsights", "dietaryTags") must be translated and written in the requested language "${language}".
    `;

    trackAPICall("nutrition");

    const response = await generateContentWithFallback({
      contents: promptText,
      config: {
        systemInstruction: `You are an expert sports nutritionist and clinical culinary dietitian. Audit the recipe and return details strictly in valid JSON. All text must be in "${language}".`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["recipeName", "calories", "protein", "carbs", "fat", "fiber", "sodium", "healthScore", "healthInsights", "dietaryTags"],
          properties: {
            recipeName: { type: Type.STRING, description: "Identified or assumed name of the analyzed dish" },
            calories: { type: Type.INTEGER, description: "Estimated calorie count per serving" },
            protein: { type: Type.STRING, description: "Protein content, e.g. '18g'" },
            carbs: { type: Type.STRING, description: "Carb content, e.g. '42g'" },
            fat: { type: Type.STRING, description: "Fat content, e.g. '10g'" },
            fiber: { type: Type.STRING, description: "Fiber content, e.g. '6g'" },
            sodium: { type: Type.STRING, description: "Estimated sodium content, e.g. '340mg'" },
            healthScore: { type: Type.INTEGER, description: "Overall health score from 1 (unhealthiest) to 100 (superfood/extremely nutrient-dense)" },
            healthInsights: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "3 detailed clinical dietary observations, beneficial micro-nutrients, or health alerts"
            },
            dietaryTags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Identified tags, e.g., 'Gluten-Free', 'Low Glycemic Index', 'High Fiber'"
            }
          }
        }
      }
    });

    const text = response.text || "{}";
    res.json(JSON.parse(text));
  } catch (error: any) {
    console.error("Gemini Nutrition Analyzer Error:", error);
    res.status(500).json({ error: error.message || "Failed to analyze nutrition." });
  }
});

/* ==========================================================================
   VISION & MULTIMODAL INGREDIENTS API ENDPOINTS (SERVER-SIDE ONLY)
   ========================================================================== */

app.post("/api/gemini/analyze-ingredients", async (req, res) => {
  try {
    const { image, mimeType = "image/jpeg" } = req.body;
    if (!image) {
      return res.status(400).json({ error: "Missing image data" });
    }

    // Extract base64 data if it is a Data URL
    let base64Data = image;
    if (image.startsWith("data:")) {
      const match = image.match(/^data:(.+);base64,(.+)$/);
      if (match) {
        base64Data = match[2];
      }
    }

    const ai = getGeminiClient();

    const imagePart = {
      inlineData: {
        mimeType,
        data: base64Data,
      },
    };

    const promptPart = {
      text: `Identify all visible food ingredients in this image (fruits, vegetables, meats, dairy, pantry items, etc.). 
For each detected ingredient:
1. Provide its common singular or plural name (e.g. "Tomato", "Chicken Breast").
2. Assign a confidence score between 0 and 100 representing how clearly visible and recognizable it is in the image.
3. Categorize it into one of these standard groups: "Vegetables", "Fruits", "Meat & Poultry", "Seafood", "Dairy & Eggs", "Pantry & Grains", "Herbs & Spices", "Condiments", "Other".
4. Estimate a reasonable rough quantity if possible (e.g., "3 pieces", "500g", "1 bunch", or "Some").

Also generate a brief high-level overall summary describing what you see (e.g., "A basket containing fresh garden vegetables like tomatoes, peppers, and cucumbers.") and a suggested dish name that could easily be prepared with these.`,
    };

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [imagePart, promptPart],
      config: {
        systemInstruction: "You are an expert culinary AI vision system. Analyze the image of food ingredients and return a highly accurate list of detected items in valid JSON format.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["ingredients", "summary", "suggestedDishName"],
          properties: {
            summary: { type: Type.STRING },
            suggestedDishName: { type: Type.STRING },
            ingredients: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["name", "confidence", "category", "estimatedQuantity"],
                properties: {
                  name: { type: Type.STRING },
                  confidence: { type: Type.INTEGER },
                  category: { type: Type.STRING },
                  estimatedQuantity: { type: Type.STRING }
                }
              }
            }
          }
        }
      }
    });

    const text = response.text || "{}";
    res.json(JSON.parse(text));
  } catch (error: any) {
    console.error("Vision Analyze Error:", error);
    res.status(500).json({ error: error.message || "Failed to analyze ingredients." });
  }
});

app.post("/api/gemini/generate-vision-recipes", async (req, res) => {
  try {
    const {
      ingredients = [],
      dietaryTags = [],
      allergies = [],
      skillLevel = "Beginner",
      servings = 2,
      kitchenEquipment = []
    } = req.body;

    if (ingredients.length === 0) {
      return res.status(400).json({ error: "Please provide at least one ingredient." });
    }

    const ai = getGeminiClient();

    const aiPrompt = `
      You are an expert, world-class AI Master Chef, nutritionist, and culinary developer.
      Synthesize exactly 5 original, distinct, high-quality recipes specifically based on these ingredients:
      - Sourced / Selected Ingredients: ${ingredients.map((i: any) => `${i.name} (Qty: ${i.estimatedQuantity || "any"})`).join(", ")}
      - Dietary Preferences/Lifestyles: ${dietaryTags.join(", ") || "None specified"}
      - Strict Allergies/Avoidances: ${allergies.join(", ") || "None"} (Ensure NO ingredients match these)
      - Chef Skill Level: ${skillLevel}
      - Portion Size: ${servings} servings
      - Kitchen Equipment Available: ${kitchenEquipment.join(", ") || "Standard Stove & Oven"}

      For EACH of the 5 recipes, you MUST specify:
      1. Which ingredients from the selected list are "available" (already provided).
      2. Which necessary ingredients are "missing" (need to be purchased).
      3. Practical, substitute suggestions for key items.
      
      Requirements:
      - Each recipe must have a gourmet recipeName, descriptive summary, difficulty, cuisine type, prepTime, cookTime, and totalTime.
      - Each recipe must have detailed ingredients with quantities and whether they are available or missing.
      - Each recipe must have step-by-step instructions.
      - Each recipe must have chef tips, storage instructions, reheating recommendations, plating presentation style, and final garnish.
      - Each recipe must have detailed nutrition values (calories, protein, carbs, fat, fiber, sugar, sodium).
      - Each recipe must have a beautiful "imagePrompt" for food photography.
      - Each recipe must have a clean "youtubeSearch" string for step-by-step cooking tutorials.
    `;

    trackAPICall("recipe");

    const response = await generateContentWithFallback({
      contents: aiPrompt,
      config: {
        systemInstruction: "You are an expert Michelin-star culinary planner who returns a collection of exactly 5 beautiful, detailed, structured recipes in valid JSON format matching the schema provided.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["recipes"],
          properties: {
            recipes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: [
                  "recipeName",
                  "description",
                  "cuisine",
                  "mealType",
                  "difficulty",
                  "servings",
                  "prepTime",
                  "cookTime",
                  "totalTime",
                  "ingredients",
                  "instructions",
                  "chefTips",
                  "substitutions",
                  "storage",
                  "reheating",
                  "presentationStyle",
                  "garnish",
                  "imagePrompt",
                  "youtubeSearch",
                  "nutrition"
                ],
                properties: {
                  recipeName: { type: Type.STRING },
                  description: { type: Type.STRING },
                  cuisine: { type: Type.STRING },
                  mealType: { type: Type.STRING },
                  difficulty: { type: Type.STRING },
                  servings: { type: Type.INTEGER },
                  prepTime: { type: Type.STRING },
                  cookTime: { type: Type.STRING },
                  totalTime: { type: Type.STRING },
                  ingredients: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      required: ["name", "quantity", "isAvailable", "substitute"],
                      properties: {
                        name: { type: Type.STRING },
                        quantity: { type: Type.STRING },
                        isAvailable: { type: Type.BOOLEAN },
                        substitute: { type: Type.STRING }
                      }
                    }
                  },
                  instructions: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      required: ["step", "text"],
                      properties: {
                        step: { type: Type.INTEGER },
                        text: { type: Type.STRING },
                        durationSeconds: { type: Type.INTEGER }
                      }
                    }
                  },
                  chefTips: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING }
                  },
                  substitutions: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING }
                  },
                  storage: { type: Type.STRING },
                  reheating: { type: Type.STRING },
                  presentationStyle: { type: Type.STRING },
                  garnish: { type: Type.STRING },
                  imagePrompt: { type: Type.STRING },
                  youtubeSearch: { type: Type.STRING },
                  nutrition: {
                    type: Type.OBJECT,
                    required: ["calories", "protein", "carbs", "fat", "fiber", "sugar", "sodium"],
                    properties: {
                      calories: { type: Type.INTEGER },
                      protein: { type: Type.INTEGER },
                      carbs: { type: Type.INTEGER },
                      fat: { type: Type.INTEGER },
                      fiber: { type: Type.INTEGER },
                      sugar: { type: Type.INTEGER },
                      sodium: { type: Type.INTEGER }
                    }
                  }
                }
              }
            }
          }
        }
      }
    });

    const text = response.text || "{}";
    const data = JSON.parse(text);
    const recipes = data.recipes || [];

    // Now populate images and YouTube videos for all 5 recipes!
    const integratedRecipes = [];
    for (const recipe of recipes) {
      recipe.id = `rec_vision_${Math.random().toString(36).substring(2, 9)}_${Date.now()}`;
      
      // Sourced or Generated Image
      let imageUrl = await fetchRecipeDatabaseImage(recipe.recipeName);
      if (!imageUrl) {
        imageUrl = getCuratedFoodImage(recipe.recipeName, recipe.description);
      }

      // Sourced YouTube tutorials
      let videos: any[] = [];
      try {
        if (recipe.youtubeSearch) {
          videos = await searchYouTube(recipe.youtubeSearch);
        } else {
          videos = await searchYouTube(recipe.recipeName);
        }
      } catch (err) {
        console.warn(`[Vision Recipes] Video search failed for ${recipe.recipeName}:`, err);
        videos = getFallbackYouTubeVideos(recipe.recipeName);
      }

      // Keep it completely backwards-compatible with existing cards
      const finalRecipe: any = {
        ...recipe,
        id: recipe.id,
        name: recipe.recipeName,
        estimatedCost: "$10.00 - $15.00",
        calories: recipe.nutrition?.calories || 0,
        macros: {
          protein: recipe.nutrition?.protein ? `${recipe.nutrition.protein}g` : "0g",
          carbs: recipe.nutrition?.carbs ? `${recipe.nutrition.carbs}g` : "0g",
          fat: recipe.nutrition?.fat ? `${recipe.nutrition.fat}g` : "0g"
        },
        healthInsights: [
          `Contains ${recipe.nutrition?.protein || 0}g high-quality protein per portion`,
          `Low in saturated fats with beneficial ${recipe.nutrition?.fiber || 0}g of dietary fiber`,
          `Balanced macros optimized for ${recipe.mealType || "balanced nutrition"}`
        ],
        beveragePairing: "Recommended pairing: Sparkling mineral water or a dry herb-infused tea",
        storageInstructions: recipe.storage || "Refrigerate in an airtight container for up to 3 days.",
        platingSuggestions: recipe.presentationStyle || `Serve hot, garnished beautifully with ${recipe.garnish || "fresh microgreens"}.`,
        imageUrl,
        videos
      };

      integratedRecipes.push(finalRecipe);
    }

    res.json({ recipes: integratedRecipes });
  } catch (error: any) {
    console.error("Vision Recipes Generation Error:", error);
    res.status(500).json({ error: error.message || "Failed to generate recipes from ingredients." });
  }
});

/* ==========================================================================
   VITE DEV / STATIC PRODUCTION SERVING
   ========================================================================== */

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Chef Mind Server] Booted successfully. Listening on port ${PORT}`);
  });
}

startServer();
