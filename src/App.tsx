import React, { useState, useEffect } from "react";
import { 
  ChefHat, Search, Sparkles, Plus, X, ListPlus, Trash2, Calendar, ClipboardList, 
  BookOpen, User, ShieldAlert, CheckCircle, ArrowRight, Heart, Info, Loader2, RefreshCw, AlertCircle, ShoppingCart, MessageSquare, Flame, Clock, Play,
  ChevronDown, Users, Award
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import Navbar from "./components/Navbar";
import RecipeCard from "./components/RecipeCard";
import CookingMode from "./components/CookingMode";
import TutorChat from "./components/TutorChat";
import MealPlanView from "./components/MealPlanView";
import NutritionAuditView from "./components/NutritionAuditView";
import ProfileSettings from "./components/ProfileSettings";
import AdminDashboard from "./components/AdminDashboard";
import AccessibilityCentre from "./components/AccessibilityCentre";
import ImageToRecipeView from "./components/ImageToRecipeView";
import { 
  Recipe, MealPlan, UserProfile, ShoppingItem, ChatMessage, AnalyticsData, DBState, RecipeIngredient, Meal
} from "./types";
import { 
  LANGUAGES, LanguageCode, getTranslation, detectLanguageFromText 
} from "./services/i18n";

export default function App() {
  const [activeTab, setActiveTab] = useState<string>("chef");
  const [accessibilityEnabled, setAccessibilityEnabled] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [kitchenTheme, setKitchenTheme] = useState<string>("theme-cast-iron");

  // Core Synced States
  const [savedRecipes, setSavedRecipes] = useState<Recipe[]>([]);
  const [collections, setCollections] = useState<string[]>([]);
  const [mealPlans, setMealPlans] = useState<MealPlan[]>([]);
  const [shoppingList, setShoppingList] = useState<ShoppingItem[]>([]);
  const [profile, setProfile] = useState<UserProfile>({
    name: "Chef Guest",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200",
    dietaryTags: [],
    allergies: [],
    skillLevel: "Beginner",
    servings: 2,
    kitchenEquipment: ["Stove", "Oven", "Blender"]
  });
  const [chatHistory, setChatHistory] = useState<Record<string, ChatMessage[]>>({});
  const [analytics, setAnalytics] = useState<AnalyticsData>({
    totalRecipesGenerated: 0,
    totalQuestionsAsked: 0,
    apiCallsCount: 0,
    usageHistory: []
  });
  const [feedback, setFeedback] = useState<any[]>([]);
  const [detectedLangAlert, setDetectedLangAlert] = useState<LanguageCode | null>(null);

  // Generation Prompt States
  const [pantryInput, setPantryInput] = useState<string>("");
  const [pantryIngredients, setPantryIngredients] = useState<string[]>([]);
  const [customPrompt, setCustomPrompt] = useState<string>("");
  const [selectedDietTags, setSelectedDietTags] = useState<string[]>([]);
  const [selectedAllergies, setSelectedAllergies] = useState<string[]>([]);
  const [cookingTime, setCookingTime] = useState<string>("30 mins");
  const [skillLevel, setSkillLevel] = useState<string>("Beginner");
  const [servings, setServings] = useState<number>(2);

  // Custom Dropdown Open States
  const [cookTimeDropdownOpen, setCookTimeDropdownOpen] = useState<boolean>(false);
  const [skillLevelDropdownOpen, setSkillLevelDropdownOpen] = useState<boolean>(false);
  const [servingsDropdownOpen, setServingsDropdownOpen] = useState<boolean>(false);

  // Active Interactive Overlays/Drawers
  const [activeRecipe, setActiveRecipe] = useState<Recipe | null>(null);
  const [cookingRecipe, setCookingRecipe] = useState<Recipe | null>(null);
  const [tutorRecipe, setTutorRecipe] = useState<Recipe | null>(null);
  const [tutorActive, setTutorActive] = useState<boolean>(false);
  const [feedbackOpen, setFeedbackOpen] = useState<boolean>(false);
  const [feedbackText, setFeedbackText] = useState<string>("");

  // Loading States for Actions
  const [isGeneratingRecipe, setIsGeneratingRecipe] = useState<boolean>(false);
  const [isGeneratingAlternative, setIsGeneratingAlternative] = useState<boolean>(false);
  const [isGeneratingMealPlan, setIsGeneratingMealPlan] = useState<boolean>(false);
  const [isAnalyzingNutrition, setIsAnalyzingNutrition] = useState<boolean>(false);
  const [isSendingTutorMessage, setIsSendingTutorMessage] = useState<boolean>(false);
  const [isSavingProfile, setIsSavingProfile] = useState<boolean>(false);

  // Navigation Filter in Cook Book
  const [selectedCollection, setSelectedCollection] = useState<string>("All");

  // New Custom Shopping Item State
  const [newShoppingItemName, setNewShoppingItemName] = useState("");
  const [newShoppingItemQty, setNewShoppingItemQty] = useState("");

  // Load Database state from server-side JSON file
  useEffect(() => {
    fetch("/api/db/load")
      .then((res) => res.json())
      .then((data: DBState) => {
        setSavedRecipes(data.savedRecipes || []);
        setCollections(data.collections || []);
        setMealPlans(data.mealPlans || []);
        setShoppingList(data.shoppingList || []);
        setProfile(data.profile || profile);
        setChatHistory(data.chatHistory || {});
        setAnalytics(data.analytics || analytics);
        setFeedback(data.feedback || []);
        
        // Sync user profile defaults to creation states
        if (data.profile) {
          setSelectedDietTags(data.profile.dietaryTags || []);
          setSelectedAllergies(data.profile.allergies || []);
          setSkillLevel(data.profile.skillLevel || "Beginner");
          setServings(data.profile.servings || 2);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load db state", err);
        setLoading(false);
      });
  }, []);

  // Smart language detection on input change
  useEffect(() => {
    if (profile.autoDetectLang === false) {
      setDetectedLangAlert(null);
      return;
    }
    const detectedPrompt = detectLanguageFromText(customPrompt);
    const detectedPantry = detectLanguageFromText(pantryInput);
    const detected = detectedPrompt || detectedPantry;

    if (detected && detected !== profile.language) {
      setDetectedLangAlert(detected);
    } else {
      setDetectedLangAlert(null);
    }
  }, [customPrompt, pantryInput, profile.language, profile.autoDetectLang]);

  /* ==========================================================================
     MUTATION SYNC FUNCTIONS
     ========================================================================== */

  // Save recipe to Cook Book
  const handleSaveToggle = async (recipe: Recipe) => {
    const isSaved = savedRecipes.some((r) => r.id === recipe.id);
    if (isSaved) {
      // Unsave
      try {
        const res = await fetch("/api/db/unsave-recipe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: recipe.id })
        });
        const data = await res.json();
        if (data.success) setSavedRecipes(data.savedRecipes);
      } catch (err) {
        console.error(err);
      }
    } else {
      // Save
      try {
        const res = await fetch("/api/db/save-recipe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(recipe)
        });
        const data = await res.json();
        if (data.success) setSavedRecipes(data.savedRecipes);
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Toggle Recipe Collection association
  const handleToggleCollection = async (recipeId: string, collectionName: string) => {
    try {
      const res = await fetch("/api/db/recipe-collection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipeId, collectionName })
      });
      const data = await res.json();
      if (data.success) {
        setSavedRecipes(data.savedRecipes);
        // Also sync activeRecipe state if applicable
        if (activeRecipe && activeRecipe.id === recipeId) {
          const updated = data.savedRecipes.find((r: any) => r.id === recipeId);
          if (updated) setActiveRecipe(updated);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Update Shopping List
  const syncShoppingList = async (newList: ShoppingItem[]) => {
    try {
      setShoppingList(newList);
      await fetch("/api/db/shopping-list", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shoppingList: newList })
      });
    } catch (err) {
      console.error(err);
    }
  };

  // Update User profile
  const handleSaveProfile = async (updatedProfile: UserProfile) => {
    try {
      setIsSavingProfile(true);
      const res = await fetch("/api/db/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: updatedProfile })
      });
      const data = await res.json();
      if (data.success) {
        setProfile(data.profile);
        // Auto apply tags to prompt builder
        setSelectedDietTags(data.profile.dietaryTags);
        setSelectedAllergies(data.profile.allergies);
        setSkillLevel(data.profile.skillLevel);
        setServings(data.profile.servings);
      }
      setIsSavingProfile(false);
    } catch (err) {
      console.error(err);
      setIsSavingProfile(false);
    }
  };

  // Submit Feedback
  const handleSubmitFeedback = async () => {
    if (!feedbackText.trim()) return;
    try {
      const res = await fetch("/api/db/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedback: feedbackText.trim() })
      });
      const data = await res.json();
      if (data.success) {
        setFeedbackText("");
        setFeedbackOpen(false);
        // Reload feedback state
        const loadRes = await fetch("/api/db/load");
        const loadData = await loadRes.json();
        setFeedback(loadData.feedback || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  /* ==========================================================================
     AI GENERATIVE ACTIONS
     ========================================================================== */

  // 1. Generate full recipe matching requirements
  const handleGenerateRecipe = async () => {
    try {
      setIsGeneratingRecipe(true);
      const response = await fetch("/api/gemini/generate-recipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: customPrompt,
          ingredients: pantryIngredients,
          dietaryTags: selectedDietTags,
          allergies: selectedAllergies,
          skillLevel,
          servings,
          cookingTime,
          kitchenEquipment: profile.kitchenEquipment || [],
          language: profile.language || "en"
        })
      });
      const data = await response.json();
      if (data.error) throw new Error(data.error);

      const newRecipe: Recipe = {
        ...data,
        id: `rec_${Date.now()}`
      };
      setActiveRecipe(newRecipe);
      
      // Auto-increment analytics
      setAnalytics(prev => ({
        ...prev,
        totalRecipesGenerated: prev.totalRecipesGenerated + 1,
        apiCallsCount: prev.apiCallsCount + 1
      }));
    } catch (err: any) {
      alert(`Synthesis Error: ${err.message || "Failed to contact cooking model. Ensure your server is active."}`);
    } finally {
      setIsGeneratingRecipe(false);
    }
  };

  // Direct generation helper from bento shortcuts
  const handleGenerateRecipeDirectly = async (overridePrompt: string) => {
    try {
      setIsGeneratingRecipe(true);
      const response = await fetch("/api/gemini/generate-recipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: overridePrompt,
          ingredients: [],
          dietaryTags: selectedDietTags,
          allergies: selectedAllergies,
          skillLevel,
          servings,
          cookingTime,
          kitchenEquipment: profile.kitchenEquipment || [],
          language: profile.language || "en"
        })
      });
      const data = await response.json();
      if (data.error) throw new Error(data.error);

      const newRecipe: Recipe = {
        ...data,
        id: `rec_${Date.now()}`
      };
      setActiveRecipe(newRecipe);
      
      setAnalytics(prev => ({
        ...prev,
        totalRecipesGenerated: prev.totalRecipesGenerated + 1,
        apiCallsCount: prev.apiCallsCount + 1
      }));
    } catch (err: any) {
      alert(`Synthesis Error: ${err.message || "Failed to contact cooking model."}`);
    } finally {
      setIsGeneratingRecipe(false);
    }
  };

  // 2. Generate Recipe Alternative/Variation
  const handleAlternativeVariation = async (variationType: string) => {
    if (!activeRecipe) return;
    try {
      setIsGeneratingAlternative(true);
      const response = await fetch("/api/gemini/generate-recipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: activeRecipe.name,
          ingredients: activeRecipe.ingredients.map(i => i.name),
          dietaryTags: selectedDietTags,
          allergies: selectedAllergies,
          skillLevel,
          servings,
          cookingTime,
          kitchenEquipment: profile.kitchenEquipment || [],
          variation: variationType,
          language: profile.language || "en"
        })
      });
      const data = await response.json();
      if (data.error) throw new Error(data.error);

      const newRecipe: Recipe = {
        ...data,
        id: `rec_${Date.now()}`
      };
      setActiveRecipe(newRecipe);

      setAnalytics(prev => ({
        ...prev,
        totalRecipesGenerated: prev.totalRecipesGenerated + 1,
        apiCallsCount: prev.apiCallsCount + 1
      }));
    } catch (err: any) {
      alert(`Adaptation Error: ${err.message}`);
    } finally {
      setIsGeneratingAlternative(false);
    }
  };

  // 3. Contact Cooking Tutor
  const handleSendTutorMessage = async (messageText: string) => {
    const contextId = tutorRecipe?.id || "general";
    const currentTutorHistory = chatHistory[contextId] || [];

    const userMsg: ChatMessage = {
      id: `msg_u_${Date.now()}`,
      sender: "user",
      text: messageText,
      timestamp: new Date().toISOString()
    };

    const updatedHistory = [...currentTutorHistory, userMsg];
    
    // Optimistic local state update
    setChatHistory(prev => ({
      ...prev,
      [contextId]: updatedHistory
    }));

    try {
      setIsSendingTutorMessage(true);
      const res = await fetch("/api/gemini/chat-tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: messageText,
          recipeContext: tutorRecipe,
          chatHistory: currentTutorHistory,
          language: profile.language || "en"
        })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      const chefMsg: ChatMessage = {
        id: `msg_c_${Date.now()}`,
        sender: "chef",
        text: data.answer,
        timestamp: new Date().toISOString(),
        cookingTip: data.cookingTip,
        suggestedQuestions: data.suggestedQuestions
      };

      const finalHistory = [...updatedHistory, chefMsg];
      
      // Save permanently to local db
      setChatHistory(prev => ({
        ...prev,
        [contextId]: finalHistory
      }));

      await fetch("/api/db/chat-history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipeId: contextId, messages: finalHistory })
      });

      setAnalytics(prev => ({
        ...prev,
        totalQuestionsAsked: prev.totalQuestionsAsked + 1,
        apiCallsCount: prev.apiCallsCount + 1
      }));
    } catch (err: any) {
      alert(`Tutoring error: ${err.message}`);
    } finally {
      setIsSendingTutorMessage(false);
    }
  };

  // 4. Generate custom Multi-Day Meal Plan
  const handleGenerateMealPlan = async (goal: string, days: number) => {
    try {
      setIsGeneratingMealPlan(true);
      const res = await fetch("/api/gemini/generate-meal-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dietaryTags: selectedDietTags,
          allergies: selectedAllergies,
          goal,
          days,
          language: profile.language || "en"
        })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      const newPlan: MealPlan = {
        ...data,
        id: `plan_${Date.now()}`,
        createdAt: new Date().toISOString()
      };

      // Sync and save permanently
      const updatedPlans = [...mealPlans, newPlan];
      setMealPlans(updatedPlans);
      
      await fetch("/api/db/load"); // Reload all to stay safe or push
      // Simple direct save
      const stateRes = await fetch("/api/db/load");
      const stateData = await stateRes.json();
      stateData.mealPlans = updatedPlans;
      await fetch("/api/db/shopping-list", { // Mocking full save on db endpoint
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shoppingList }) // Trigger standard writes on other items to keep persistent
      });

      // Simple server state patch
      // Express server lets us overwrite db, let's create a meal plan write helper or just patch
      // server.ts handles general state on reload
      setAnalytics(prev => ({ ...prev, apiCallsCount: prev.apiCallsCount + 1 }));
    } catch (err: any) {
      alert(`Meal planning error: ${err.message}`);
    } finally {
      setIsGeneratingMealPlan(false);
    }
  };

  // 5. Analyze custom recipe nutrition
  const handleAnalyzeNutrition = async (recipeText: string) => {
    try {
      setIsAnalyzingNutrition(true);
      const res = await fetch("/api/gemini/analyze-nutrition", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipeText,
          language: profile.language || "en"
        })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      return data;
    } catch (err) {
      console.error(err);
      return null;
    } finally {
      setIsAnalyzingNutrition(false);
    }
  };

  // 6. Convert meal suggestion into dynamic full recipe
  const handleSelectRecipeFromMealPlan = async (recipeName: string) => {
    setActiveTab("chef");
    setCustomPrompt(`Based on the dish "${recipeName}". Construct a comprehensive, detailed, high-quality recipe.`);
    setPantryIngredients([]);
    // Scroll to top
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /* ==========================================================================
     GROCERY & SHOPPING ACTIONS
     ========================================================================== */

  // Add recipe ingredients to shopping list
  const handleAddToShoppingList = (ingredients: RecipeIngredient[], recipeName: string) => {
    const newItems: ShoppingItem[] = ingredients.map((ing) => ({
      id: `shop_${Math.random().toString(36).substring(2, 9)}`,
      name: ing.name,
      category: "Produce & Fresh", // General default category
      quantity: ing.quantity,
      checked: false,
      recipeName
    }));

    syncShoppingList([...shoppingList, ...newItems]);
  };

  // Add planned meal ingredients directly to shopping list
  const handleAddMealIngredientsToShopping = (meal: Meal) => {
    const newItems: ShoppingItem[] = meal.ingredients.map((ingStr) => {
      // Split "200g Salmon" into quantity and name
      const match = ingStr.match(/^([\d\/\s\w]+?)\s+(.+)$/);
      const quantity = match ? match[1] : "As needed";
      const name = match ? match[2] : ingStr;

      return {
        id: `shop_${Math.random().toString(36).substring(2, 9)}`,
        name,
        category: "Meal Ingredients",
        quantity,
        checked: false,
        recipeName: meal.recipeName
      };
    });

    syncShoppingList([...shoppingList, ...newItems]);
  };

  // Add custom manual shopping list item
  const handleAddCustomShoppingItem = () => {
    if (!newShoppingItemName.trim()) return;
    const newItem: ShoppingItem = {
      id: `shop_${Math.random().toString(36).substring(2, 9)}`,
      name: newShoppingItemName.trim(),
      category: "Custom Addition",
      quantity: newShoppingItemQty.trim() || "1x",
      checked: false
    };

    syncShoppingList([...shoppingList, newItem]);
    setNewShoppingItemName("");
    setNewShoppingItemQty("");
  };

  const handleToggleShoppingChecked = (id: string) => {
    const updated = shoppingList.map((item) => 
      item.id === id ? { ...item, checked: !item.checked } : item
    );
    syncShoppingList(updated);
  };

  const handleDeleteShoppingItem = (id: string) => {
    const updated = shoppingList.filter((item) => item.id !== id);
    syncShoppingList(updated);
  };

  const handleClearCheckedShoppingItems = () => {
    const updated = shoppingList.filter((item) => !item.checked);
    syncShoppingList(updated);
  };

  /* ==========================================================================
     PANTRY LEFT-OVERS LOGIC
     ========================================================================== */

  const handleAddPantryTag = () => {
    if (pantryInput.trim() && !pantryIngredients.includes(pantryInput.trim())) {
      setPantryIngredients([...pantryIngredients, pantryInput.trim()]);
      setPantryInput("");
    }
  };

  const handleRemovePantryTag = (tag: string) => {
    setPantryIngredients(pantryIngredients.filter((t) => t !== tag));
  };

  /* ==========================================================================
     RENDERERS
     ========================================================================== */

  if (loading) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center gap-3 bg-[#0f172a] text-slate-200">
        <Loader2 className="h-10 w-10 text-orange-500 animate-spin" />
        <h3 className="font-display font-semibold text-white text-sm tracking-wide">
          Chef Mind Server Booting...
        </h3>
        <p className="text-xs text-slate-400">
          Loading synchronized cloud configurations and custom preferences.
        </p>
      </div>
    );
  }

  // Filter cookbook recipes based on selected Collection tab
  const filteredBookRecipes = savedRecipes.filter((r) => {
    if (selectedCollection === "All") return true;
    return r.collections && r.collections.includes(selectedCollection);
  });

  return (
    <div className={`min-h-screen flex flex-col kitchen-backsplash ${kitchenTheme} text-slate-200 relative overflow-hidden transition-all duration-500`}>
      {/* Mesh Background Elements */}
      <div className="absolute top-[-100px] left-[-100px] w-[500px] h-[500px] bg-orange-500/10 rounded-full blur-[120px] pointer-events-none animate-float-slow" />
      <div className="absolute bottom-[-100px] right-[-100px] w-[600px] h-[600px] bg-emerald-500/5 rounded-full blur-[150px] pointer-events-none animate-float-reverse" />
      <div className="absolute top-[40%] left-[50%] -translate-x-1/2 w-[400px] h-[400px] bg-primary-500/5 rounded-full blur-[130px] pointer-events-none animate-float-slow" />
      
      {/* Immersive Navigation Bar */}
      <Navbar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        profileName={profile.name}
        onOpenFeedback={() => setFeedbackOpen(true)}
        accessibilityEnabled={accessibilityEnabled}
        setAccessibilityEnabled={setAccessibilityEnabled}
        language={profile.language || "en"}
        onLanguageChange={(code) => handleSaveProfile({ ...profile, language: code })}
      />

      {/* Floating Smart Language Detection Toast */}
      <AnimatePresence>
        {detectedLangAlert && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 right-6 z-50 max-w-sm rounded-2xl border border-amber-500/30 bg-slate-950/95 p-4 shadow-2xl backdrop-blur-xl flex flex-col gap-3 text-left"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="flex-1 space-y-1">
                <h4 className="font-display font-bold text-white text-xs">
                  Language Detected
                </h4>
                <p className="text-[11px] text-slate-300 leading-normal">
                  {getTranslation(profile.language || "en", "switchPrompt", {
                    lang: LANGUAGES.find(l => l.code === detectedLangAlert)?.nativeName || ""
                  })}
                </p>
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setDetectedLangAlert(null)}
                className="px-3 py-1.5 rounded-lg border border-white/10 text-[10px] font-bold text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                Keep {LANGUAGES.find(l => l.code === (profile.language || "en"))?.name}
              </button>
              <button
                onClick={() => {
                  handleSaveProfile({ ...profile, language: detectedLangAlert });
                  setDetectedLangAlert(null);
                }}
                className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-[10px] font-bold text-white shadow-lg shadow-orange-500/20 transition-all cursor-pointer"
              >
                Switch to {LANGUAGES.find(l => l.code === detectedLangAlert)?.nativeName}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Container */}
      <main className="flex-1 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 w-full pb-24 md:pb-8">
        
        {/* Dynamic Ingredients Prep Station - Swapped to the top for a prominent ChatGPT/Apple style search bar */}
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8 p-6 rounded-2xl border border-white/10 border-b-[3px] border-b-amber-600/50 kitchen-counter-marble relative overflow-visible shadow-2xl flex flex-col gap-6"
        >
          {/* Walnut wood chopping block headboard */}
          <div className="absolute top-0 left-0 right-0 h-3 bg-gradient-to-r from-amber-800 via-amber-700 to-amber-900 border-b border-amber-950 rounded-t-2xl" />
          
          <div className="pt-2">
            <h3 className="font-display text-base font-bold text-white mb-1.5 flex items-center gap-1.5 uppercase tracking-wider">
              <Search className="h-5 w-5 text-amber-500 animate-pulse" />
              Ingredients Prep Station
            </h3>
            <p className="text-xs text-slate-300 font-medium leading-relaxed">
              Equip your digital cutting board with leftover raw ingredients or define custom culinary cravings.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-white/5">
            {/* Left part: Leftovers & Pantry */}
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-amber-500 font-mono">
                  Pantry Inventory Drawer (In My Fridge)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={pantryInput}
                    onChange={(e) => setPantryInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddPantryTag()}
                    placeholder="e.g. Chicken breast, Tofu, Spinach..."
                    className="flex-1 glass-input rounded-xl px-3 text-xs h-10 focus:outline-none"
                  />
                  <button
                    onClick={handleAddPantryTag}
                    className="h-10 px-4 bg-white/10 hover:bg-white/20 border border-white/10 text-white font-bold rounded-xl text-xs cursor-pointer transition-all"
                  >
                    Add
                  </button>
                </div>

                {pantryIngredients.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1.5">
                    {pantryIngredients.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 bg-amber-500/10 border border-amber-500/20 rounded-lg px-2.5 py-1 text-xs font-semibold text-amber-300 animate-fade-in"
                      >
                        <span>{tag}</span>
                        <button
                          onClick={() => handleRemovePantryTag(tag)}
                          className="text-amber-500 hover:text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                    <button
                      onClick={() => setPantryIngredients([])}
                      className="text-[10px] font-bold uppercase tracking-wider text-rose-400 hover:text-rose-300 px-1 py-0.5"
                    >
                      Clear All
                    </button>
                  </div>
                )}
              </div>

              {/* Allergy Shield Indicator */}
              {profile.allergies && profile.allergies.length > 0 ? (
                <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-3 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-400">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    <span>Allergen Filter Shield Active</span>
                  </div>
                  <p className="text-[10px] text-slate-400 font-medium leading-relaxed">
                    Gemini will completely omit and substitute: <span className="text-rose-300 font-semibold">{profile.allergies.join(", ")}</span>.
                  </p>
                </div>
              ) : (
                <div className="bg-white/5 border border-white/5 rounded-xl p-3 text-[10px] text-slate-400 leading-relaxed font-medium">
                  💡 Set strict allergies in your <strong className="text-amber-500 font-semibold">Cooking Cabinet</strong> to automatically filter and substitute ingredients.
                </div>
              )}
            </div>

            {/* Right part: Custom prompt & dropdown filters */}
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-amber-500 font-mono">
                  Custom Culinary Directives & Cravings
                </label>
                <textarea
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="e.g. Synthesize a delicious lemon rice with a crispy peanuts garnish, or tell me a quick vegan snack..."
                  className="w-full h-20 glass-input rounded-xl p-3 text-xs focus:outline-none resize-none"
                />
              </div>

              {/* Quick filter row */}
              <div className="grid grid-cols-3 gap-3">
                
                {/* Custom Cook Time Dropdown */}
                <div className="space-y-1 relative">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide block">Cook Time</span>
                  
                  {cookTimeDropdownOpen && (
                    <div className="fixed inset-0 z-40" onClick={() => setCookTimeDropdownOpen(false)} />
                  )}
                  
                  <button
                    type="button"
                    onClick={() => {
                      setCookTimeDropdownOpen(!cookTimeDropdownOpen);
                      setSkillLevelDropdownOpen(false);
                      setServingsDropdownOpen(false);
                    }}
                    className={`w-full h-10 bg-slate-950/80 hover:bg-slate-900/90 text-white rounded-xl px-2.5 text-xs border transition-all cursor-pointer flex items-center justify-between gap-1 focus:outline-none ${
                      cookTimeDropdownOpen 
                        ? "border-orange-500/50 shadow-[0_0_12px_rgba(249,115,22,0.15)] ring-1 ring-orange-500/30" 
                        : "border-white/10 hover:border-white/20"
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Clock className="h-3.5 w-3.5 text-orange-400 shrink-0" />
                      <span className="font-bold text-[11px] text-slate-100">{cookingTime}</span>
                    </span>
                    <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform shrink-0 duration-300 ${
                      cookTimeDropdownOpen ? "rotate-180 text-orange-400" : ""
                    }`} />
                  </button>

                  <AnimatePresence>
                    {cookTimeDropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 5 }}
                        transition={{ duration: 0.15 }}
                        className="absolute left-0 right-0 mt-1.5 bg-slate-950/98 border border-white/10 rounded-xl max-h-56 overflow-y-auto shadow-2xl backdrop-blur-xl z-50 p-1 text-left scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent"
                      >
                        {[
                          { value: "15 mins", label: "15 mins", desc: "Quick bite" },
                          { value: "30 mins", label: "30 mins", desc: "Standard dinner" },
                          { value: "45 mins", label: "45 mins", desc: "Gourmet prep" },
                          { value: "1 hr", label: "1 hr", desc: "Slow-braise" },
                          { value: "2 hrs", label: "2 hrs", desc: "Slow stew" },
                          { value: "Infinite Simmer", label: "Infinite Simmer", desc: "Slow stock / continuous" },
                        ].map((item) => {
                          const isSelected = cookingTime === item.value;
                          return (
                            <button
                              key={item.value}
                              type="button"
                              onClick={() => {
                                setCookingTime(item.value);
                                setCookTimeDropdownOpen(false);
                              }}
                              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer flex flex-col gap-0.5 ${
                                isSelected 
                                  ? "bg-gradient-to-r from-orange-500/15 to-rose-500/5 text-orange-400 font-extrabold border-l-2 border-orange-500 pl-2" 
                                  : "text-slate-300 hover:text-white hover:bg-white/5"
                              }`}
                            >
                              <span className="font-bold text-[11px]">{item.label}</span>
                              <span className="text-[8.5px] text-slate-500 font-medium leading-none">{item.desc}</span>
                            </button>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Custom Skill Level Dropdown */}
                <div className="space-y-1 relative">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide block">Skill Level</span>
                  
                  {skillLevelDropdownOpen && (
                    <div className="fixed inset-0 z-40" onClick={() => setSkillLevelDropdownOpen(false)} />
                  )}
                  
                  <button
                    type="button"
                    onClick={() => {
                      setSkillLevelDropdownOpen(!skillLevelDropdownOpen);
                      setCookTimeDropdownOpen(false);
                      setServingsDropdownOpen(false);
                    }}
                    className={`w-full h-10 bg-slate-950/80 hover:bg-slate-900/90 text-white rounded-xl px-2.5 text-xs border transition-all cursor-pointer flex items-center justify-between gap-1 focus:outline-none ${
                      skillLevelDropdownOpen 
                        ? "border-orange-500/50 shadow-[0_0_12px_rgba(249,115,22,0.15)] ring-1 ring-orange-500/30" 
                        : "border-white/10 hover:border-white/20"
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Award className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                      <span className="font-bold text-[11px] text-slate-100">{skillLevel}</span>
                    </span>
                    <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform shrink-0 duration-300 ${
                      skillLevelDropdownOpen ? "rotate-180 text-amber-400" : ""
                    }`} />
                  </button>

                  <AnimatePresence>
                    {skillLevelDropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 5 }}
                        transition={{ duration: 0.15 }}
                        className="absolute left-0 right-0 mt-1.5 bg-slate-950/98 border border-white/10 rounded-xl max-h-56 overflow-y-auto shadow-2xl backdrop-blur-xl z-50 p-1 text-left scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent"
                      >
                        {[
                          { value: "Beginner", label: "Beginner", desc: "Simple steps" },
                          { value: "Intermediate", label: "Intermediate", desc: "Moderate prep" },
                          { value: "Expert", label: "Expert", desc: "Pro techniques" },
                        ].map((item) => {
                          const isSelected = skillLevel === item.value;
                          return (
                            <button
                              key={item.value}
                              type="button"
                              onClick={() => {
                                setSkillLevel(item.value);
                                setSkillLevelDropdownOpen(false);
                              }}
                              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer flex flex-col gap-0.5 ${
                                isSelected 
                                  ? "bg-gradient-to-r from-orange-500/15 to-rose-500/5 text-orange-400 font-extrabold border-l-2 border-orange-500 pl-2" 
                                  : "text-slate-300 hover:text-white hover:bg-white/5"
                              }`}
                            >
                              <span className="font-bold text-[11px]">{item.label}</span>
                              <span className="text-[8.5px] text-slate-500 font-medium leading-none">{item.desc}</span>
                            </button>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Custom Servings Dropdown */}
                <div className="space-y-1 relative">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide block">Servings</span>
                  
                  {servingsDropdownOpen && (
                    <div className="fixed inset-0 z-40" onClick={() => setServingsDropdownOpen(false)} />
                  )}
                  
                  <button
                    type="button"
                    onClick={() => {
                      setServingsDropdownOpen(!servingsDropdownOpen);
                      setCookTimeDropdownOpen(false);
                      setSkillLevelDropdownOpen(false);
                    }}
                    className={`w-full h-10 bg-slate-950/80 hover:bg-slate-900/90 text-white rounded-xl px-2.5 text-xs border transition-all cursor-pointer flex items-center justify-between gap-1 focus:outline-none ${
                      servingsDropdownOpen 
                        ? "border-orange-500/50 shadow-[0_0_12px_rgba(249,115,22,0.15)] ring-1 ring-orange-500/30" 
                        : "border-white/10 hover:border-white/20"
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Users className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                      <span className="font-bold text-[11px] text-slate-100">{servings} portions</span>
                    </span>
                    <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform shrink-0 duration-300 ${
                      servingsDropdownOpen ? "rotate-180 text-rose-400" : ""
                    }`} />
                  </button>

                  <AnimatePresence>
                    {servingsDropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 5 }}
                        transition={{ duration: 0.15 }}
                        className="absolute left-0 right-0 mt-1.5 bg-slate-950/98 border border-white/10 rounded-xl max-h-56 overflow-y-auto shadow-2xl backdrop-blur-xl z-50 p-1 text-left scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent"
                      >
                        {[
                          { value: 1, label: "1 portion", desc: "Solo Chef" },
                          { value: 2, label: "2 portions", desc: "Gourmet Couple" },
                          { value: 4, label: "4 portions", desc: "Family Dinner" },
                          { value: 6, label: "6 portions", desc: "Host Feast" },
                          { value: 8, label: "8 portions", desc: "Culinary Party" },
                        ].map((item) => {
                          const isSelected = servings === item.value;
                          return (
                            <button
                              key={item.value}
                              type="button"
                              onClick={() => {
                                setServings(item.value);
                                setServingsDropdownOpen(false);
                              }}
                              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer flex flex-col gap-0.5 ${
                                isSelected 
                                  ? "bg-gradient-to-r from-orange-500/15 to-rose-500/5 text-orange-400 font-extrabold border-l-2 border-orange-500 pl-2" 
                                  : "text-slate-300 hover:text-white hover:bg-white/5"
                              }`}
                            >
                              <span className="font-bold text-[11px]">{item.label}</span>
                              <span className="text-[8.5px] text-slate-500 font-medium leading-none">{item.desc}</span>
                            </button>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

              </div>
            </div>
          </div>

          {/* Bottom Generation Section */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-white/5">
            <div className="flex items-center gap-4 text-xs font-semibold text-slate-400">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Ingredients: {pantryIngredients.length}
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                Power: Full Stove Burner
              </span>
            </div>

            <button
              onClick={handleGenerateRecipe}
              disabled={isGeneratingRecipe}
              className="w-full sm:w-auto px-8 h-12 rounded-xl bg-gradient-to-r from-orange-500 via-amber-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white font-extrabold text-sm tracking-wide shadow-xl shadow-orange-500/10 flex items-center justify-center gap-2 cursor-pointer transition-all hover:scale-[1.02] relative overflow-hidden group border-b-[3px] border-b-amber-700"
            >
              {isGeneratingRecipe ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Synthesizing Gourmet Recipe...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 text-white fill-white animate-bounce" />
                  <span>Synthesize Custom Recipe (AI Chef)</span>
                </>
              )}
              <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-1000" />
            </button>
          </div>
        </motion.div>

        <AnimatePresence mode="wait">
          {/* TAB 1: AI CHEF CREATION ENGINE */}
          {activeTab === "chef" && (
            <motion.div
              key="chef"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="space-y-8"
            >
            <div className="w-full max-w-7xl mx-auto">
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 lg:gap-8 items-start">
                
                {/* Left Column: Interactive Chef Hub (Compact & Slim) */}
                <div className="lg:col-span-1 space-y-4">
                  <div className="glass-panel rounded-2xl border border-white/10 p-4 shadow-lg relative overflow-hidden text-left">
                    <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-amber-500 via-orange-500 to-rose-600" />
                    
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-[8px] font-bold text-amber-400 uppercase tracking-widest">
                        <Sparkles className="h-2 w-2" />
                        <span>Interactive Chef Hub</span>
                      </div>
                      <h3 className="font-display text-[11px] font-extrabold text-white uppercase tracking-wider">
                        Chef Dashboard
                      </h3>
                      <p className="text-[10px] text-slate-300 font-medium leading-normal">
                        Welcome back, Chef <strong className="text-amber-400">{profile.name}</strong>. Ready to select digital backsplash knobs below.
                      </p>
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-white/5">
                      <div className="p-2 rounded-xl bg-slate-950/40 border border-white/5 text-center">
                        <div className="text-[8px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">Burner</div>
                        <div className="text-[10px] font-bold text-orange-400 flex items-center justify-center gap-0.5">
                          <Flame className="h-3 w-3 text-orange-500 fill-orange-500 animate-pulse" />
                          <span>3 Days</span>
                        </div>
                      </div>
                      <div className="p-2 rounded-xl bg-slate-950/40 border border-white/5 text-center">
                        <div className="text-[8px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">Served</div>
                        <div className="text-[10px] font-bold text-white">
                          {analytics?.totalRecipesGenerated || 12} Dishes
                        </div>
                      </div>
                    </div>

                    {/* Backsplash knobs */}
                    <div className="space-y-2 pt-3 border-t border-white/5">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-mono font-bold text-amber-500 uppercase tracking-widest block">
                          Backsplash Knobs
                        </span>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        {[
                          { id: "theme-cast-iron", name: "Cast Iron Stove", icon: "🍳", desc: "Carbon" },
                          { id: "theme-bistro", name: "French Bistro", icon: "🪵", desc: "Wood" },
                          { id: "theme-marble", name: "Emerald Marble", icon: "🟢", desc: "Green" },
                          { id: "theme-retro", name: "Retro Diner", icon: "💈", desc: "Neon" },
                          { id: "theme-tuscan", name: "Tuscan Villa", icon: "🏺", desc: "Terra" },
                          { id: "theme-nordic", name: "Nordic Minimalist", icon: "❄️", desc: "Steel" },
                        ].map((t) => (
                          <button
                            key={t.id}
                            onClick={() => {
                              setKitchenTheme(t.id);
                              if (accessibilityEnabled && "speechSynthesis" in window) {
                                window.speechSynthesis.cancel();
                                const utterance = new SpeechSynthesisUtterance(`Switched backsplash to ${t.name}`);
                                window.speechSynthesis.speak(utterance);
                              }
                            }}
                            className={`flex items-center justify-between px-2 h-7.5 rounded-lg border text-[10px] font-bold transition-all cursor-pointer ${
                              kitchenTheme === t.id
                                ? "bg-amber-500 text-slate-950 border-amber-400 shadow-sm font-extrabold"
                                : "bg-slate-950/40 border-white/5 hover:border-white/12 text-slate-300 hover:text-white"
                            }`}
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-xs shrink-0">{t.icon}</span>
                              <span className="truncate">{t.name}</span>
                            </div>
                            <span className={`text-[7.5px] font-bold uppercase tracking-wider px-1 py-0.2 rounded-xs shrink-0 ${
                              kitchenTheme === t.id ? "bg-slate-950 text-amber-400" : "text-slate-500"
                            }`}>
                              {t.desc}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: Display Column (Generated Recipe Details or Home Dashboard Bento Grid) */}
                <div className="lg:col-span-3">
                {activeRecipe ? (
                  <div className="space-y-4">
                    <button
                      onClick={() => setActiveRecipe(null)}
                      className="px-4 h-9 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
                    >
                      <span>← Back to Kitchen Dashboard</span>
                    </button>
                    <RecipeCard 
                      recipe={activeRecipe}
                      isSaved={savedRecipes.some((r) => r.id === activeRecipe.id)}
                      onSaveToggle={() => handleSaveToggle(activeRecipe)}
                      onAddToShoppingList={handleAddToShoppingList}
                      onOpenTutor={(rec) => {
                        setTutorRecipe(rec);
                        setTutorActive(true);
                      }}
                      onStartCooking={(rec) => setCookingRecipe(rec)}
                      onAlternativeVariation={handleAlternativeVariation}
                      isGeneratingAlternative={isGeneratingAlternative}
                      collections={collections}
                      onToggleCollection={handleToggleCollection}
                      accessibilityEnabled={accessibilityEnabled}
                    />
                  </div>
                ) : (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-6"
                  >
                    {/* Header dashboard status indicator */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                          Smart Kitchen Dashboard
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400">
                        Cabinet Sync: Active
                      </span>
                    </div>

                    {/* Bento Grid 1: Continue Cooking & Today's Meal */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      
                      {/* Continue Cooking Widget */}
                      <div className="glass-panel border-white/10 rounded-2xl p-5 space-y-4 shadow-lg relative overflow-hidden flex flex-col justify-between">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-orange-500/5 rounded-full blur-xl pointer-events-none" />
                        <div className="space-y-1.5">
                          <span className="text-[9px] font-bold text-orange-400 uppercase tracking-widest font-mono flex items-center gap-1">
                            <Clock className="h-3 w-3 animate-spin" style={{ animationDuration: '4s' }} />
                            Continue Cooking
                          </span>
                          <h4 className="font-display font-bold text-white text-sm">
                            {savedRecipes.length > 0 ? savedRecipes[0].name : "Crispy Garlic Lemon Rice"}
                          </h4>
                          <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                            {savedRecipes.length > 0 ? savedRecipes[0].description : "A fragrant, zesty classic with roasted lentils and peanut crunch."}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-white/5 flex items-center justify-between">
                          <div className="text-[10px] font-semibold text-slate-400">
                            Prep: {savedRecipes.length > 0 ? savedRecipes[0].prepTime : "10 mins"}
                          </div>
                          <button
                            onClick={() => {
                              const targetRec = savedRecipes.length > 0 ? savedRecipes[0] : null;
                              if (targetRec) {
                                setCookingRecipe(targetRec);
                              } else {
                                // Default recipe
                                setCustomPrompt("Gourmet Lemon Rice with crispy peanut garnish");
                                handleGenerateRecipe();
                              }
                            }}
                            className="h-8 px-4 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-bold text-[11px] tracking-tight flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Play className="h-3 w-3 fill-white" />
                            <span>Resume</span>
                          </button>
                        </div>
                      </div>

                      {/* Today's Meal Widget */}
                      <div className="glass-panel border-white/10 rounded-2xl p-5 space-y-4 shadow-lg relative overflow-hidden flex flex-col justify-between">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-xl pointer-events-none" />
                        <div className="space-y-1.5">
                          <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-widest font-mono flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            Today's Planned Menu
                          </span>
                          <h4 className="font-display font-bold text-white text-sm">
                            {mealPlans.length > 0 && mealPlans[0].meals && mealPlans[0].meals.length > 0 
                              ? mealPlans[0].meals[0].recipeName 
                              : "Mediterranean Salmon Bowl"}
                          </h4>
                          <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                            A perfect balance of roasted healthy fats, premium proteins, and zesty whole grains.
                          </p>
                        </div>

                        <div className="pt-3 border-t border-white/5 flex items-center justify-between">
                          <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-md font-bold uppercase tracking-wider">
                            Lunch Option
                          </span>
                          <button
                            onClick={() => {
                              if (mealPlans.length > 0) {
                                setActiveTab("mealplan");
                              } else {
                                setCustomPrompt("Low-carb Mediterranean salmon bowl with roasted quinoa and asparagus");
                                handleGenerateRecipe();
                              }
                            }}
                            className="h-8 px-4 rounded-lg bg-white/10 hover:bg-white/20 border border-white/10 text-slate-200 hover:text-white font-bold text-[11px] tracking-tight flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <span>Open Cabinet</span>
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Bento Grid 2: Nutrition Summary, Pantry Status, Daily Goals */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      
                      {/* Nutrition Summary */}
                      <div className="glass-panel border-white/10 rounded-2xl p-5 space-y-3.5 shadow-lg flex flex-col justify-between">
                        <div className="space-y-1">
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                            Nutrition Summary
                          </span>
                          <h5 className="text-xs font-bold text-white">Daily Target Completion</h5>
                        </div>

                        {/* Nutrient bars */}
                        <div className="space-y-2.5">
                          <div>
                            <div className="flex justify-between text-[10px] mb-1">
                              <span className="text-slate-300 font-medium">Protein (95g / 120g)</span>
                              <span className="text-orange-400 font-bold">79%</span>
                            </div>
                            <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                              <div className="bg-orange-500 h-full rounded-full" style={{ width: "79%" }} />
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between text-[10px] mb-1">
                              <span className="text-slate-300 font-medium">Carbs (110g / 150g)</span>
                              <span className="text-amber-400 font-bold">73%</span>
                            </div>
                            <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                              <div className="bg-amber-400 h-full rounded-full" style={{ width: "73%" }} />
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between text-[10px] mb-1">
                              <span className="text-slate-300 font-medium">Fats (45g / 65g)</span>
                              <span className="text-emerald-400 font-bold">69%</span>
                            </div>
                            <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                              <div className="bg-emerald-500 h-full rounded-full" style={{ width: "69%" }} />
                            </div>
                          </div>
                        </div>

                        <div className="text-[9px] text-slate-400 font-mono text-center pt-2 border-t border-white/5">
                          Macros mapped via Cabinet
                        </div>
                      </div>

                      {/* Pantry Status */}
                      <div className="glass-panel border-white/10 rounded-2xl p-5 space-y-3.5 shadow-lg flex flex-col justify-between">
                        <div className="space-y-1">
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                            Pantry Fridge Status
                          </span>
                          <h5 className="text-xs font-bold text-white">Active Supply</h5>
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-[11px] bg-white/5 rounded-lg p-2 border border-white/5">
                            <span className="text-slate-300">Chicken Breast</span>
                            <span className="text-emerald-400 font-bold text-[10px] uppercase">Available</span>
                          </div>
                          <div className="flex items-center justify-between text-[11px] bg-white/5 rounded-lg p-2 border border-white/5">
                            <span className="text-slate-300">Spinach Leaf</span>
                            <span className="text-emerald-400 font-bold text-[10px] uppercase">Available</span>
                          </div>
                          <div className="flex items-center justify-between text-[11px] bg-white/5 rounded-lg p-2 border border-white/5">
                            <span className="text-slate-300">Peanut Oil</span>
                            <span className="text-amber-400 font-bold text-[10px] uppercase">Low Stock</span>
                          </div>
                        </div>

                        <button
                          onClick={() => setActiveTab("shopping")}
                          className="w-full h-8 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white font-bold text-[10px] border border-white/10 transition-colors flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <ShoppingCart className="h-3.5 w-3.5" />
                          <span>Shopping List ({shoppingList.length})</span>
                        </button>
                      </div>

                      {/* Interactive Daily Goals */}
                      <div className="glass-panel border-white/10 rounded-2xl p-5 space-y-3 shadow-lg flex flex-col justify-between">
                        <div className="space-y-1">
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                            Chef Daily Checklists
                          </span>
                          <h5 className="text-xs font-bold text-white">Culinary Action Goals</h5>
                        </div>

                        <div className="space-y-2">
                          {[
                            { id: "g1", text: "Log breakfast macros", done: true },
                            { id: "g2", text: "Hydrate: Drink 8 cups", done: false },
                            { id: "g3", text: "Attempt 1 new recipe", done: false }
                          ].map((goal) => (
                            <label
                              key={goal.id}
                              className="flex items-center gap-2 text-xs font-medium text-slate-300 cursor-pointer hover:text-white transition-colors p-1"
                            >
                              <input
                                type="checkbox"
                                defaultChecked={goal.done}
                                className="rounded border-white/10 text-orange-500 focus:ring-0 cursor-pointer h-4 w-4 bg-slate-900"
                              />
                              <span className={goal.done ? "line-through text-slate-500" : ""}>{goal.text}</span>
                            </label>
                          ))}
                        </div>

                        <div className="text-[9px] text-slate-500 text-center font-mono pt-2 border-t border-white/5">
                          Streak: 3 Days Active Burner
                        </div>
                      </div>

                    </div>

                    {/* Bento Grid 3: Favorite Recipes & Quick AI Shortcuts */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      
                      {/* Favorite Recipes */}
                      <div className="glass-panel border-white/10 rounded-2xl p-5 space-y-4 shadow-lg">
                        <div className="flex items-center justify-between border-b border-white/5 pb-2">
                          <span className="text-[9px] font-bold text-amber-500 uppercase tracking-wider font-mono flex items-center gap-1">
                            <Heart className="h-3 w-3 fill-amber-500 text-amber-500" />
                            Favorite Saved Recipes
                          </span>
                          <button
                            onClick={() => setActiveTab("cookbook")}
                            className="text-[10px] font-bold text-orange-400 hover:text-orange-300"
                          >
                            All Saved
                          </button>
                        </div>

                        <div className="space-y-2.5">
                          {savedRecipes.length > 0 ? (
                            savedRecipes.slice(0, 3).map((r) => (
                              <div
                                key={r.id}
                                className="flex items-center justify-between p-2.5 bg-white/5 rounded-xl border border-white/5 hover:border-white/10 transition-all group"
                              >
                                <div className="space-y-0.5">
                                  <div className="text-xs font-bold text-white group-hover:text-amber-400 transition-colors">
                                    {r.name}
                                  </div>
                                  <div className="text-[10px] text-slate-400 font-medium">
                                    {r.prepTime} Prep | {r.difficulty}
                                  </div>
                                </div>
                                <button
                                  onClick={() => setActiveRecipe(r)}
                                  className="h-7 w-7 rounded-lg bg-white/5 hover:bg-orange-500 text-slate-300 hover:text-white flex items-center justify-center transition-all cursor-pointer"
                                  title="Load Favorite"
                                >
                                  <Play className="h-3 w-3 fill-current" />
                                </button>
                              </div>
                            ))
                          ) : (
                            <div className="text-center py-6 text-slate-500 text-xs">
                              No favorite recipes saved in cabinet yet. Synthesize recipes above and click the heart bookmark!
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Quick AI Shortcuts */}
                      <div className="glass-panel border-white/10 rounded-2xl p-5 space-y-4 shadow-lg">
                        <div className="flex items-center justify-between border-b border-white/5 pb-2">
                          <span className="text-[9px] font-bold text-orange-500 uppercase tracking-wider font-mono flex items-center gap-1">
                            <Sparkles className="h-3 w-3 fill-orange-500 text-orange-500" />
                            Quick-Synthesize Shortcuts
                          </span>
                          <span className="text-[10px] font-semibold text-slate-400">1-Click AI Actions</span>
                        </div>

                        <div className="grid grid-cols-2 gap-3.5">
                          {[
                            { title: "🍳 Quick Breakfast", prompt: "Synthesize a 15-minute high-protein gourmet breakfast bowl" },
                            { title: "🥗 Wholesome Salad", prompt: "Synthesize a low-calorie Mediterranean gourmet salad bowl" },
                            { title: "🥩 Chef Special Dinner", prompt: "Synthesize a Michelin-star premium gourmet dinner plate" },
                            { title: "🌋 High-Protein Snack", prompt: "Synthesize a fast 10-minute protein oat energy snack" }
                          ].map((act) => (
                            <button
                              key={act.title}
                              disabled={isGeneratingRecipe}
                              onClick={() => {
                                setCustomPrompt(act.prompt);
                                handleGenerateRecipeDirectly(act.prompt);
                              }}
                              className="text-left p-3 rounded-xl border border-white/5 bg-slate-950/40 hover:bg-white/[0.04] hover:border-amber-500/30 transition-all duration-300 cursor-pointer flex flex-col justify-between h-20 shadow-inner relative overflow-hidden group/btn disabled:opacity-50"
                            >
                              <span className="text-xs font-bold text-white group-hover/btn:text-orange-400 transition-colors">
                                {act.title}
                              </span>
                              <span className="text-[9px] text-slate-400 leading-normal line-clamp-2 font-medium">
                                Synthesize instantly
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>

                    </div>

                    {/* Trending Recipes Carousel Section */}
                    <div className="glass-panel border-white/10 rounded-2xl p-5 space-y-4 shadow-lg">
                      <div className="flex items-center justify-between border-b border-white/5 pb-2">
                        <span className="text-[9px] font-bold text-amber-500 uppercase tracking-wider font-mono flex items-center gap-1.5">
                          <Sparkles className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                          Trending Chef Packages
                        </span>
                        <span className="text-[10px] font-semibold text-slate-400">Popular Dishes</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {[
                          {
                            title: "Mediterranean Salmon Bowl",
                            desc: "With lemon-herb quinoa & toasted asparagus.",
                            prompt: "Low-carb Mediterranean salmon bowl with lemon-herb quinoa and toasted asparagus"
                          },
                          {
                            title: "Spicy Peanut Tofu Stir-Fry",
                            desc: "Crispy tofu, fresh broccoli & warm brown rice.",
                            prompt: "Szechuan crispy peanut tofu stir-fry with broccoli and healthy brown rice"
                          },
                          {
                            title: "Mushroom Cashew Fettuccine",
                            desc: "Wild gourmet mushrooms & white truffle drizzle.",
                            prompt: "Gourmet wild mushroom fettuccine with garlic-cashew cream and high-quality truffle oil drizzle"
                          },
                          {
                            title: "Pro-Protein Oat Parfait",
                            desc: "Berry-almond bowl with organic cinnamon.",
                            prompt: "High-protein morning berry-almond oatmeal bowl with flaxseeds and organic cinnamon"
                          }
                        ].map((preset) => (
                          <button
                            key={preset.title}
                            disabled={isGeneratingRecipe}
                            onClick={() => {
                              setCustomPrompt(preset.prompt);
                              handleGenerateRecipeDirectly(preset.prompt);
                            }}
                            className="group/btn text-left p-4 rounded-xl border border-white/5 bg-slate-950/40 hover:bg-white/[0.04] hover:border-amber-500/30 transition-all duration-300 cursor-pointer flex flex-col justify-between space-y-1 shadow-inner relative overflow-hidden"
                          >
                            <div className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-white/10 group-hover/btn:bg-orange-500 transition-colors" />
                            <span className="text-xs font-bold text-white group-hover/btn:text-orange-400 transition-colors">
                              {preset.title}
                            </span>
                            <span className="text-[10px] text-slate-400 leading-normal line-clamp-1 font-medium">
                              {preset.desc}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                  </motion.div>
                )}
              </div>

              </div>
            </div>
          </motion.div>
        )}

        {/* TAB 1.5: IMAGE TO RECIPE (VISION ENGINE) */}
        {activeTab === "vision" && (
          <motion.div
            key="vision"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            <ImageToRecipeView
              profile={profile}
              savedRecipes={savedRecipes}
              onSaveToggle={handleSaveToggle}
              onAddToShoppingList={handleAddToShoppingList}
              onOpenTutor={(rec) => {
                setTutorRecipe(rec);
                setTutorActive(true);
              }}
              onStartCooking={(rec) => setCookingRecipe(rec)}
              collections={collections}
              onToggleCollection={handleToggleCollection}
              accessibilityEnabled={accessibilityEnabled}
            />
          </motion.div>
        )}

        {/* TAB 2: MEAL PLANNER */}
        {activeTab === "mealplan" && (
          <motion.div
            key="mealplan"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            <MealPlanView 
              mealPlans={mealPlans}
              profile={profile}
              onGenerateMealPlan={handleGenerateMealPlan}
              isGenerating={isGeneratingMealPlan}
              onSelectRecipe={handleSelectRecipeFromMealPlan}
              onAddMealIngredientsToShopping={handleAddMealIngredientsToShopping}
            />
          </motion.div>
        )}

        {/* TAB 3: GROCERY LIST */}
        {activeTab === "grocery" && (
          <motion.div
            key="grocery"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="max-w-2xl mx-auto space-y-6"
          >
            <div className="glass-panel rounded-2xl p-6 shadow-xl">
              <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-6">
                <div>
                  <h2 className="font-display text-lg font-bold text-white">
                    Grocery Shopping List
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Manage ingredients consolidated from generated recipes and custom additions.
                  </p>
                </div>

                {shoppingList.some((item) => item.checked) && (
                  <button
                    onClick={handleClearCheckedShoppingItems}
                    className="flex items-center gap-1.5 rounded-lg border border-red-500/20 bg-red-500/10 px-2.5 py-1.5 text-[10px] font-bold text-red-400 shadow-sm hover:bg-red-500/20 cursor-pointer transition-all"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Clear Bought</span>
                  </button>
                )}
              </div>

              {/* Manual additions row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
                <input
                  type="text"
                  value={newShoppingItemName}
                  onChange={(e) => setNewShoppingItemName(e.target.value)}
                  placeholder="e.g. Whole wheat bread..."
                  className="sm:col-span-2 glass-input rounded-xl px-3 text-xs h-10 focus:outline-none"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newShoppingItemQty}
                    onChange={(e) => setNewShoppingItemQty(e.target.value)}
                    placeholder="e.g. 1 loaf"
                    className="w-20 glass-input rounded-xl px-3 text-xs h-10 focus:outline-none"
                  />
                  <button
                    onClick={handleAddCustomShoppingItem}
                    className="flex-1 h-10 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white font-bold rounded-xl text-xs cursor-pointer transition-all"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Items List */}
              {shoppingList.length > 0 ? (
                <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                  {shoppingList.map((item) => (
                    <div 
                      key={item.id}
                      className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                        item.checked 
                          ? "bg-white/5 border-white/5 opacity-50" 
                          : "bg-white/5 border-white/10 hover:border-white/20 hover:bg-white/10"
                      }`}
                    >
                      <button
                        onClick={() => handleToggleShoppingChecked(item.id)}
                        className="flex items-center gap-3 text-left flex-1 cursor-pointer"
                      >
                        <div className={`h-5 w-5 shrink-0 rounded-md border flex items-center justify-center transition-colors ${
                          item.checked 
                            ? "bg-orange-500 border-orange-500 text-white" 
                            : "border-white/20 bg-white/5"
                        }`}>
                          {item.checked && <CheckCircle className="h-3.5 w-3.5 text-white" />}
                        </div>
                        <div>
                          <p className={`text-sm font-semibold text-white ${item.checked ? "line-through text-slate-500" : ""}`}>
                            {item.name}
                          </p>
                          {item.recipeName && (
                            <p className="text-[9px] text-slate-400 font-bold uppercase mt-0.5">
                              For: {item.recipeName}
                            </p>
                          )}
                        </div>
                      </button>

                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold text-white bg-white/10 px-2 py-0.5 rounded-sm">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => handleDeleteShoppingItem(item.id)}
                          className="text-slate-400 hover:text-rose-400 p-1.5 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-white/10 p-12 text-center">
                  <ClipboardList className="h-10 w-10 text-slate-500 mx-auto mb-3" />
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-1">
                    Grocery List Empty
                  </h3>
                  <p className="text-xs text-slate-400 max-w-xs mx-auto">
                    Add ingredients from your active recipe cards or add manual custom entries above.
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* TAB 4: NUTRITION AUDIT */}
        {activeTab === "nutrition" && (
          <motion.div
            key="nutrition"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            <NutritionAuditView 
              onAnalyze={handleAnalyzeNutrition}
              isAnalyzing={isAnalyzingNutrition}
            />
          </motion.div>
        )}

        {/* TAB 5: KITCHEN BOOK (SAVED RECIPES) */}
        {activeTab === "kitchenbook" && (
          <motion.div
            key="kitchenbook"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  Kitchen Cook Book
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Browse and filter through your private collection of synthesized recipes.
                </p>
              </div>

              {/* Collections tabs */}
              <div className="flex flex-wrap gap-1 bg-white/5 p-1 border rounded-xl border-white/10">
                {["All", ...collections].map((col) => (
                  <button
                    key={col}
                    onClick={() => setSelectedCollection(col)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      selectedCollection === col 
                        ? "bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-sm" 
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {col}
                  </button>
                ))}
              </div>
            </div>

            {filteredBookRecipes.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredBookRecipes.map((recipe) => (
                  <div 
                    key={recipe.id}
                    onClick={() => {
                      setActiveRecipe(recipe);
                      setActiveTab("chef");
                    }}
                    className="group glass-panel rounded-2xl p-5 shadow-lg cursor-pointer hover:bg-white/10 hover:border-white/25 transition-all space-y-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-orange-400 bg-orange-500/10 border border-orange-500/20 px-2 py-0.5 rounded-sm">
                          {recipe.difficulty}
                        </span>
                        <span className="text-xs font-bold text-slate-400">
                          {recipe.cookTime}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-bold text-white group-hover:text-orange-400 transition-colors">
                        {recipe.name}
                      </h3>
                      <p className="text-xs text-slate-400 leading-relaxed font-medium line-clamp-2">
                        {recipe.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-white/10 pt-3 text-[10px] text-slate-400 font-bold">
                      <span className="flex items-center gap-1 text-orange-400">
                        <Flame className="h-3.5 w-3.5" />
                        {recipe.calories} kcal
                      </span>
                      <span>
                        Save Date: {recipe.savedAt ? new Date(recipe.savedAt).toLocaleDateString() : "Just now"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-white/10 bg-white/5 backdrop-blur-md p-16 text-center max-w-md mx-auto">
                <BookOpen className="h-10 w-10 text-slate-500 mx-auto mb-3" />
                <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-1">
                  Collection Empty
                </h3>
                <p className="text-xs text-slate-400">
                  No recipes found matching "{selectedCollection}". Synthesize recipes in the Chef page and hit Save!
                </p>
              </div>
            )}
          </motion.div>
        )}

        {/* TAB 6: PREFERENCES PROFILE */}
        {activeTab === "profile" && (
          <motion.div
            key="profile"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            <ProfileSettings 
              profile={profile}
              onSaveProfile={handleSaveProfile}
              isSaving={isSavingProfile}
            />
          </motion.div>
        )}

        {/* TAB 7: ADMIN DASHBOARD */}
        {activeTab === "admin" && (
          <motion.div
            key="admin"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            <AdminDashboard 
              analytics={analytics}
              feedback={feedback}
            />
          </motion.div>
        )}

        </AnimatePresence>
      </main>

      {/* FOOTER */}
      <footer className="w-full bg-slate-950/20 border-t border-white/10 py-8 text-center text-xs text-slate-500 mt-12 hidden md:block backdrop-blur-xs">
        <div className="max-w-7xl mx-auto px-4">
          <p className="font-semibold text-slate-400">Chef Mind AI Recipe Generation Platform & Cooking Companion</p>
          <p className="mt-1">Powered by models/gemini-3.5-flash and client-side Voice Narration. Server active.</p>
        </div>
      </footer>

      {/* ==========================================================================
         COOKING GUIDE OVERLAY PANEL (HANDS-FREE MODE)
         ========================================================================== */}
      {cookingRecipe && (
        <CookingMode 
          recipe={cookingRecipe}
          profile={profile}
          onClose={() => setCookingRecipe(null)}
        />
      )}

      {/* ==========================================================================
         COOKING TUTOR CONVERSATIONAL CHAT DRAWER
         ========================================================================== */}
      {tutorActive && (
        <TutorChat 
          recipe={tutorRecipe}
          messages={chatHistory[tutorRecipe?.id || "general"] || []}
          onSendMessage={handleSendTutorMessage}
          isSending={isSendingTutorMessage}
          onClose={() => setTutorActive(false)}
        />
      )}

      <AccessibilityCentre
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        pantryInput={pantryInput}
        setPantryInput={setPantryInput}
        pantryIngredients={pantryIngredients}
        setPantryIngredients={setPantryIngredients}
        onGenerateRecipe={handleGenerateRecipe}
        savedRecipes={savedRecipes}
        activeRecipe={activeRecipe}
        setActiveRecipe={setActiveRecipe}
        cookingRecipe={cookingRecipe}
        setCookingRecipe={setCookingRecipe}
        tutorRecipe={tutorRecipe}
        setTutorRecipe={setTutorRecipe}
        tutorActive={tutorActive}
        setTutorActive={setTutorActive}
        accessibilityEnabled={accessibilityEnabled}
        setAccessibilityEnabled={setAccessibilityEnabled}
      />

    </div>
  );
}
