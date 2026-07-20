export interface RecipeIngredient {
  name: string;
  quantity: string;
  substitute: string;
}

export interface RecipeInstruction {
  step: number;
  text: string;
  durationSeconds?: number;
}

export interface YouTubeVideo {
  title: string;
  thumbnail: string;
  channel: string;
  duration: string;
  videoUrl: string;
  publishDate: string;
}

export interface Recipe {
  id: string; // added on client-side or during retrieval
  name: string;
  description: string;
  prepTime: string;
  cookTime: string;
  difficulty: "Easy" | "Medium" | "Hard" | string;
  estimatedCost: string;
  servings: number;
  calories: number;
  macros: {
    protein: string;
    carbs: string;
    fat: string;
  };
  healthInsights: string[];
  ingredients: RecipeIngredient[];
  instructions: RecipeInstruction[];
  chefTips: string[];
  beveragePairing: string;
  storageInstructions: string;
  platingSuggestions: string;
  savedAt?: string;
  collections?: string[];
  imageUrl?: string;
  cuisine?: string;

  // New Synced Fields
  imagePrompt?: string;
  youtubeSearch?: string;
  videos?: YouTubeVideo[];
  presentationStyle?: string;
  garnish?: string;
  dominantColors?: string[];
  reheating?: string;
  storage?: string;
  substitutions?: string[];
  nutrition?: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    sugar: number;
    sodium: number;
  };
}

export interface Meal {
  type: "Breakfast" | "Lunch" | "Dinner" | "Snack" | string;
  recipeName: string;
  description: string;
  calories: number;
  protein: string;
  carbs: string;
  fat: string;
  ingredients: string[];
}

export interface MealPlanDay {
  dayName: string;
  meals: Meal[];
}

export interface MealPlan {
  id: string;
  title: string;
  days: MealPlanDay[];
  createdAt: string;
}

export interface NutritionAnalysis {
  recipeName: string;
  calories: number;
  protein: string;
  carbs: string;
  fat: string;
  fiber: string;
  sodium: string;
  healthScore: number;
  healthInsights: string[];
  dietaryTags: string[];
}

export interface UserProfile {
  name: string;
  avatar: string;
  dietaryTags: string[];
  allergies: string[];
  skillLevel: "Beginner" | "Intermediate" | "Master Chef";
  servings: number;
  kitchenEquipment: string[];
  language?: "en" | "hi" | "kn" | "ta" | "te";
  speechSpeed?: number;
  speechVolume?: number;
  autoReadSteps?: boolean;
  autoDetectLang?: boolean;
  voiceGender?: "male" | "female";
}

export interface ShoppingItem {
  id: string;
  name: string;
  category: string;
  quantity: string;
  checked: boolean;
  recipeName?: string;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "chef";
  text: string;
  timestamp: string;
  suggestedQuestions?: string[];
  cookingTip?: string;
}

export interface AnalyticsData {
  totalRecipesGenerated: number;
  totalQuestionsAsked: number;
  apiCallsCount: number;
  usageHistory: Array<{
    date: string;
    recipe: number;
    chat: number;
    meal_plan: number;
    nutrition: number;
  }>;
}

export interface DBState {
  savedRecipes: Recipe[];
  collections: string[];
  mealPlans: MealPlan[];
  shoppingList: ShoppingItem[];
  profile: UserProfile;
  chatHistory: Record<string, ChatMessage[]>;
  analytics: AnalyticsData;
  feedback: Array<{ id: string; content: string; createdAt: string }>;
}
