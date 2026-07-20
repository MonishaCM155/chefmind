import dotenv from "dotenv";
dotenv.config();

// Memory cache to store successfully found image URLs by Recipe ID
const IMAGE_URL_CACHE = new Map<string, string>();

// Keep track of regeneration attempts to cycle through alternative keywords and search result offsets
const REGEN_ATTEMPTS = new Map<string, number>();

/**
 * Filter search results to ensure highest quality food photography with no people, logos, text, or illustrations.
 */
function filterFoodImages(photos: any[], source: "pexels" | "unsplash"): string[] {
  const blacklist = [
    "person", "man", "woman", "girl", "boy", "people", "face", "hand", "model", "human",
    "illustration", "vector", "drawing", "cartoon", "clipart", "graphic", "art", "sketch",
    "logo", "watermark", "text", "sign", "label", "writing", "font", "camera", "photographer",
    "backdrop", "studio backdrop"
  ];

  const filteredUrls: string[] = [];

  for (const img of photos) {
    let textToCheck = "";
    let url = "";

    if (source === "pexels") {
      textToCheck = `${img.alt || ""} ${img.url || ""}`.toLowerCase();
      // Use large2x or large for high-resolution landscape images
      url = img.src?.large2x || img.src?.large || img.src?.landscape || img.src?.original || "";
    } else if (source === "unsplash") {
      const tagTitles = img.tags?.map((t: any) => t.title).join(" ") || "";
      textToCheck = `${img.alt_description || ""} ${img.description || ""} ${tagTitles}`.toLowerCase();
      // Use regular or full for high-resolution Unsplash images
      url = img.urls?.regular || img.urls?.full || img.urls?.small || "";
    }

    if (!url) continue;

    // Reject portrait/square images if dimensions are available (landscape standard: width > height)
    if (img.width && img.height && img.width <= img.height) {
      continue;
    }

    // Check if the image matches any blacklisted concepts
    const isBlacklisted = blacklist.some((word) => textToCheck.includes(word));
    if (isBlacklisted) {
      console.log(`[ImageService] Filtered out unwanted image (${source}): "${textToCheck.slice(0, 70)}..."`);
      continue;
    }

    filteredUrls.push(url);
  }

  return filteredUrls;
}

/**
 * Searches the Pexels API for landscape food photographs.
 * @param query The search keyword.
 * @returns Array of validated image URLs.
 */
export async function searchPexels(query: string): Promise<string[]> {
  const apiKey = process.env.PEXELS_API_KEY;
  if (!apiKey) {
    console.warn("[ImageService] PEXELS_API_KEY is not configured in settings.");
    return [];
  }

  // Use orientation=landscape to automatically request landscape photographs
  const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=15&orientation=landscape`;
  
  try {
    const response = await fetch(url, {
      headers: {
        "Authorization": apiKey
      }
    });

    if (!response.ok) {
      console.warn(`[ImageService] Pexels API returned HTTP error ${response.status}`);
      return [];
    }

    const data = await response.json() as any;
    if (data.photos && Array.isArray(data.photos)) {
      return filterFoodImages(data.photos, "pexels");
    }
  } catch (error: any) {
    console.error(`[ImageService] Pexels search failed for query "${query}":`, error.message || error);
  }

  return [];
}

/**
 * Searches the Unsplash API for landscape food photographs.
 * @param query The search keyword.
 * @returns Array of validated image URLs.
 */
export async function searchUnsplash(query: string): Promise<string[]> {
  const accessKey = process.env.UNSPLASH_ACCESS_KEY;
  if (!accessKey) {
    console.warn("[ImageService] UNSPLASH_ACCESS_KEY is not configured in settings.");
    return [];
  }

  const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=15&orientation=landscape`;
  
  try {
    const response = await fetch(url, {
      headers: {
        "Authorization": `Client-ID ${accessKey}`
      }
    });

    if (!response.ok) {
      console.warn(`[ImageService] Unsplash API returned HTTP error ${response.status}`);
      return [];
    }

    const data = await response.json() as any;
    if (data.results && Array.isArray(data.results)) {
      return filterFoodImages(data.results, "unsplash");
    }
  } catch (error: any) {
    console.error(`[ImageService] Unsplash search failed for query "${query}":`, error.message || error);
  }

  return [];
}

/**
 * Caches an image URL locally for the recipe to prevent duplicate external requests.
 */
export function cacheImage(recipeId: string, imageUrl: string): void {
  IMAGE_URL_CACHE.set(recipeId, imageUrl);
}

/**
 * Generates custom alternative keywords for a given recipe name to enable high-quality regeneration variety.
 */
function getAlternativeQueries(recipeName: string, cuisine: string = ""): string[] {
  const name = recipeName.trim();
  const queries: string[] = [];

  // 1. Gourmet prefix
  queries.push(`Gourmet ${name}`);
  
  // 2. Regional / Authentic variation
  if (cuisine) {
    queries.push(`${cuisine} ${name}`);
    queries.push(`Authentic ${cuisine} ${name}`);
  } else {
    queries.push(`Authentic ${name}`);
  }

  // 3. Base dish variation (e.g. "Chicken Biryani" -> "Biryani Rice")
  const words = name.split(" ");
  const baseDish = words[words.length - 1];
  if (baseDish && baseDish.toLowerCase() !== name.toLowerCase()) {
    queries.push(`${baseDish} Rice`);
    queries.push(`${name} Dish`);
  } else {
    queries.push(`${name} Platter`);
    queries.push(`${name} Meal`);
  }

  // 4. Rustic style
  queries.push(`Rustic ${name}`);
  queries.push(`Homemade ${name}`);

  return queries.filter(Boolean);
}

/**
 * Primary multi-source retrieval pipeline logic.
 */
async function executeRetrievalPipeline(recipe: any): Promise<string[]> {
  const recipeName = recipe.recipeName || recipe.name || "";
  const cuisine = recipe.cuisine || "";

  if (!recipeName) return [];

  console.log(`[ImageService] Initiating image search for: "${recipeName}" (Cuisine: ${cuisine})`);

  // STEP 3: Try Pexels first with descending specific queries
  if (process.env.PEXELS_API_KEY) {
    // Attempt 1: "{recipe name} food"
    let results = await searchPexels(`${recipeName} food`);
    if (results.length > 0) return results;

    // Attempt 2: "{recipe name}"
    results = await searchPexels(recipeName);
    if (results.length > 0) return results;

    // Attempt 3: "{cuisine} food"
    if (cuisine) {
      results = await searchPexels(`${cuisine} food`);
      if (results.length > 0) return results;
    }
  }

  // STEP 4: If Pexels returns nothing (or key is missing), search Unsplash API
  if (process.env.UNSPLASH_ACCESS_KEY) {
    // Attempt 1: "{recipe name} food"
    let results = await searchUnsplash(`${recipeName} food`);
    if (results.length > 0) return results;

    // Attempt 2: "{cuisine} food"
    if (cuisine) {
      results = await searchUnsplash(`${cuisine} food`);
      if (results.length > 0) return results;
    }
  }

  return [];
}

/**
 * Handles image search retries / manual regenerations with offset rotation and custom queries.
 */
export async function retryImage(recipe: any, style: string = "restaurant"): Promise<string> {
  const recipeId = recipe.id || recipe.recipeName || recipe.name || `rec_${Date.now()}`;
  const recipeName = recipe.recipeName || recipe.name || "";
  const cuisine = recipe.cuisine || "";

  // Increment and get the regeneration attempt count
  const currentCount = REGEN_ATTEMPTS.get(recipeId) || 0;
  const nextCount = currentCount + 1;
  REGEN_ATTEMPTS.set(recipeId, nextCount);

  console.log(`[ImageService] Retry requested for recipe ${recipeId}. Regeneration index: ${nextCount}`);

  // Fetch alternative search term queries
  const altQueries = getAlternativeQueries(recipeName, cuisine);
  const selectedQuery = altQueries[currentCount % altQueries.length];

  console.log(`[ImageService] Regeneration query chosen: "${selectedQuery}"`);

  let results: string[] = [];

  // Query external search APIs
  if (process.env.PEXELS_API_KEY) {
    results = await searchPexels(selectedQuery);
  }
  if (results.length === 0 && process.env.UNSPLASH_ACCESS_KEY) {
    results = await searchUnsplash(selectedQuery);
  }

  // If a list of images was found, select an offset index to guarantee different images
  if (results.length > 0) {
    const selectedIndex = nextCount % results.length;
    const imageUrl = results[selectedIndex];
    cacheImage(recipeId, imageUrl);
    return imageUrl;
  }

  // Fallback: try other alternative queries in order
  for (const query of altQueries) {
    if (query === selectedQuery) continue;
    console.log(`[ImageService] Fallback query: "${query}"`);
    
    if (process.env.PEXELS_API_KEY) {
      results = await searchPexels(query);
    }
    if (results.length === 0 && process.env.UNSPLASH_ACCESS_KEY) {
      results = await searchUnsplash(query);
    }

    if (results.length > 0) {
      const imageUrl = results[0];
      cacheImage(recipeId, imageUrl);
      return imageUrl;
    }
  }

  // STEP 5: If everything fails, return the explicit unavailable status
  return "ERROR:Image unavailable for this recipe";
}

/**
 * Main entrypoint function called by server endpoints.
 */
export async function generateRecipeImage(recipe: any, style: string = "restaurant", forceRegen: boolean = false): Promise<string> {
  const recipeId = recipe.id || recipe.recipeName || recipe.name || `rec_${Date.now()}`;

  if (forceRegen) {
    return retryImage(recipe, style);
  }

  // Return locally cached image if it exists to avoid duplicate external queries (as requested)
  if (IMAGE_URL_CACHE.has(recipeId)) {
    console.log(`[ImageService] Serving cached image for recipe: ${recipeId}`);
    return IMAGE_URL_CACHE.get(recipeId)!;
  }

  const results = await executeRetrievalPipeline(recipe);
  if (results && results.length > 0) {
    const imageUrl = results[0];
    cacheImage(recipeId, imageUrl);
    return imageUrl;
  }

  console.warn(`[ImageService] Image retrieval failed completely for recipe: ${recipeId}`);
  return "ERROR:Image unavailable for this recipe";
}
