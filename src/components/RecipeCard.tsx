import React, { useState, useEffect } from "react";
import { 
  Clock, Flame, DollarSign, Dumbbell, Sparkles, CheckCircle, Save, 
  Trash2, ShoppingCart, MessageSquare, Play, HelpCircle, RefreshCw, AlertCircle, BookmarkCheck,
  Maximize2, Image, X, Loader2, Download, Share2
} from "lucide-react";
import { Recipe, RecipeIngredient } from "../types";
import { motion } from "motion/react";

interface RecipeCardProps {
  recipe: Recipe;
  isSaved: boolean;
  onSaveToggle: () => void;
  onAddToShoppingList: (ingredients: RecipeIngredient[], recipeName: string) => void;
  onOpenTutor: (recipe: Recipe) => void;
  onStartCooking: (recipe: Recipe) => void;
  onAlternativeVariation: (variationType: string) => void;
  isGeneratingAlternative: boolean;
  collections: string[];
  onToggleCollection: (recipeId: string, collectionName: string) => void;
  accessibilityEnabled?: boolean;
}

export default function RecipeCard({
  recipe,
  isSaved,
  onSaveToggle,
  onAddToShoppingList,
  onOpenTutor,
  onStartCooking,
  onAlternativeVariation,
  isGeneratingAlternative,
  collections,
  onToggleCollection,
  accessibilityEnabled = false
}: RecipeCardProps) {
  const [servings, setServings] = useState<number>(recipe.servings || 2);
  const [showCollectionsDropdown, setShowCollectionsDropdown] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const [currentImageUrl, setCurrentImageUrl] = useState<string>(recipe.imageUrl || "");
  const [activeStyle, setActiveStyle] = useState<string>("restaurant");
  const [isRegeneratingStyle, setIsRegeneratingStyle] = useState<string | null>(null);
  const [isImageLoading, setIsImageLoading] = useState<boolean>(false);
  const [shareSuccess, setShareSuccess] = useState<boolean>(false);
  const [imageFailed, setImageFailed] = useState<boolean>(false);
  const [imageError, setImageError] = useState<string>("");

  useEffect(() => {
    const url = recipe.imageUrl || "";
    if (url.startsWith("ERROR:")) {
      setCurrentImageUrl("");
      setImageFailed(true);
      setImageError(url.substring(6));
    } else {
      setCurrentImageUrl(url);
      setImageFailed(!url);
      setImageError("");
    }
    setActiveStyle("restaurant");
    setIsImageLoading(false);
  }, [recipe.id, recipe.imageUrl]);

  const handleRegenerateStyle = async (style: string) => {
    setIsRegeneratingStyle(style);
    setIsImageLoading(true);
    setImageFailed(false);
    setImageError("");
    try {
      const response = await fetch("/api/recipe/regenerate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipe: recipe,
          recipeName: recipe.name,
          description: recipe.description,
          style,
          imagePrompt: recipe.imagePrompt || ""
        })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      if (data.imageUrl) {
        if (data.imageUrl.startsWith("ERROR:")) {
          throw new Error(data.imageUrl.substring(6));
        }
        setCurrentImageUrl(data.imageUrl);
        setActiveStyle(style);
        recipe.imageUrl = data.imageUrl; // keep sync
      } else {
        throw new Error("No image URL returned from API");
      }
    } catch (err: any) {
      console.error("Failed to regenerate image style:", err);
      setImageFailed(true);
      setImageError(err.message || String(err));
      setCurrentImageUrl("");
    } finally {
      setIsRegeneratingStyle(null);
      setIsImageLoading(false);
    }
  };

  const handleDownloadImage = async () => {
    if (!currentImageUrl) return;
    try {
      if (currentImageUrl.startsWith("data:")) {
        // Direct download for base64 data
        const a = document.createElement("a");
        a.href = currentImageUrl;
        a.download = `${recipe.name.replace(/\s+/g, "_").toLowerCase()}_recipe.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } else {
        const response = await fetch(currentImageUrl);
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${recipe.name.replace(/\s+/g, "_").toLowerCase()}_recipe.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      }
    } catch (error) {
      window.open(currentImageUrl, "_blank");
    }
  };

  const handleShareImage = async () => {
    if (!currentImageUrl) return;
    try {
      if (navigator.share) {
        await navigator.share({
          title: recipe.name,
          text: `Check out this amazing recipe: ${recipe.name}!`,
          url: currentImageUrl.startsWith("data:") ? window.location.href : currentImageUrl
        });
      } else {
        await navigator.clipboard.writeText(currentImageUrl);
        setShareSuccess(true);
        setTimeout(() => setShareSuccess(false), 3000);
      }
    } catch (e) {
      await navigator.clipboard.writeText(currentImageUrl);
      setShareSuccess(true);
      setTimeout(() => setShareSuccess(false), 3000);
    }
  };

  const scaleRatio = servings / (recipe.servings || 2);

  // Helper to parse and scale numbers inside ingredient quantities
  const scaleQuantity = (qty: string) => {
    if (!qty) return "";
    
    // Regular expression to match decimals, integers, or fractions like "1/2", "1 1/2", "0.5", "2"
    const numberRegex = /(\d+\/\d+|\d+\.\d+|\d+)/g;
    
    return qty.replace(numberRegex, (match) => {
      let val = 0;
      if (match.includes("/")) {
        const [num, den] = match.split("/").map(Number);
        val = num / den;
      } else {
        val = parseFloat(match);
      }
      
      const scaledVal = val * scaleRatio;
      
      // Return formatted fraction for common decimals, else keep 1 decimal
      if (Math.abs(scaledVal - 0.5) < 0.05) return "1/2";
      if (Math.abs(scaledVal - 0.25) < 0.05) return "1/4";
      if (Math.abs(scaledVal - 0.75) < 0.05) return "3/4";
      if (scaledVal % 1 === 0) return scaledVal.toString();
      return scaledVal.toFixed(1);
    });
  };

  const currentCollections = recipe.collections || [];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 25 }}
      className="w-full glass-panel rounded-2xl shadow-xl overflow-hidden transition-all hover:shadow-2xl border-white/10 group/card premium-card"
    >
      {/* Header Splash Card */}
      <div className="relative bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 p-6 md:p-8 text-white border-b border-white/10 overflow-hidden">
        {/* Background ambient radial gradient instead of messy full-width overlay image to ensure flawless text legibility */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(249,115,22,0.1),transparent_45%)]" />
        
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          {/* Column 1: Massive Hero Presentation Photo (grows on hover, click to enlarge) or Placeholder */}
          <div className="lg:col-span-5 xl:col-span-4 relative group/hero">
            {imageFailed ? (
              <div className="relative aspect-[4/3] sm:aspect-video lg:aspect-square w-full rounded-2xl overflow-hidden border-2 border-dashed border-rose-500/30 bg-slate-950/80 flex flex-col items-center justify-center p-6 text-center shadow-2xl transition-all duration-350">
                <div className="p-3 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 mb-3 animate-pulse">
                  <AlertCircle className="h-6 w-6" />
                </div>
                <h3 className="text-sm font-bold text-slate-100 leading-tight">Image unavailable for this recipe</h3>
                <p className="text-[10px] text-slate-400 mt-1 max-w-[90%] leading-relaxed font-medium">
                  Pexels and Unsplash searches did not return any matches for this dish.
                </p>
                <button
                  onClick={() => handleRegenerateStyle(activeStyle)}
                  className="mt-4 flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-xs font-bold text-white cursor-pointer shadow-lg active:scale-95 transition-all"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Retry Search</span>
                </button>
              </div>
            ) : (
              <div 
                onClick={() => !isImageLoading && currentImageUrl && setIsZoomed(true)}
                className={`relative aspect-[4/3] sm:aspect-video lg:aspect-square w-full rounded-2xl overflow-hidden border-2 shadow-2xl transition-all duration-500 ease-out ${
                  isImageLoading ? "" : "hover:scale-[1.02] cursor-zoom-in"
                } ${
                  accessibilityEnabled 
                    ? "recipe-food-image border-teal-400" 
                    : "border-white/10 hover:border-orange-500/50"
                }`}
              >
                {/* Skeleton Loader / Shimmer */}
                {(isImageLoading || !currentImageUrl) && (
                  <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 flex flex-col items-center justify-center text-xs text-orange-400 font-bold z-10 animate-pulse">
                    <Loader2 className="h-6 w-6 animate-spin text-orange-500 mb-2" />
                    <span>Retrieving image...</span>
                  </div>
                )}

                {currentImageUrl && (
                  <img
                    src={currentImageUrl}
                    alt={recipe.name}
                    className={`w-full h-full object-cover transition-all duration-700 ease-out group-hover/hero:scale-105 ${
                      isImageLoading ? "opacity-0 blur-md" : "opacity-100 blur-0"
                    }`}
                    loading="lazy"
                    onLoad={() => setIsImageLoading(false)}
                    referrerPolicy="no-referrer"
                  />
                )}
                
                {currentImageUrl && (
                  <>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 opacity-60" />
                    
                    {/* Visual watermark/gourmet badge */}
                    <div className="absolute top-3 left-3 bg-slate-950/80 backdrop-blur-md px-2.5 py-1 rounded-lg border border-white/10 text-[9px] font-bold text-orange-400 uppercase tracking-widest">
                      {recipe.cuisine || "Gourmet Dish"}
                    </div>

                    {!isImageLoading && (
                      <div className="absolute bottom-3 right-3 bg-black/70 backdrop-blur-md p-2 rounded-lg text-white border border-white/10 opacity-0 group-hover/hero:opacity-100 transition-opacity">
                        <Maximize2 className="h-4 w-4 text-orange-400" />
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          {/* Column 2: Title, Description, and Badges */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-4">
            
            {/* Top Row Actions & Collections */}
            <div className="flex items-center justify-between gap-4 flex-wrap pb-2 border-b border-white/5 text-left">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-orange-500/10 border border-orange-500/20 px-3 py-1 text-xs font-black uppercase tracking-wider text-orange-400 flex items-center gap-1">
                  <Sparkles className="h-3 w-3" />
                  {recipe.difficulty}
                </span>
                <span className="rounded-full bg-white/5 border border-white/10 px-3 py-1 text-xs font-bold text-slate-200">
                  Est: {recipe.estimatedCost}
                </span>
                <span className="rounded-full bg-teal-500/10 border border-teal-500/20 px-3 py-1 text-xs font-bold text-teal-400">
                  🍳 {recipe.cuisine || "International"} Cuisine
                </span>
              </div>

              <div className="flex items-center gap-2">
                {/* Collection Selector */}
                {isSaved && (
                  <div className="relative">
                    <button
                      onClick={() => setShowCollectionsDropdown(!showCollectionsDropdown)}
                      className="flex h-9 items-center gap-1.5 rounded-lg bg-white/5 hover:bg-white/10 px-3 text-xs font-medium text-slate-200 hover:text-white cursor-pointer border border-white/10"
                    >
                      <BookmarkCheck className="h-4 w-4 text-orange-400" />
                      <span>Collections</span>
                    </button>
                    
                    {showCollectionsDropdown && (
                      <div className="absolute right-0 mt-2 z-50 w-56 rounded-xl bg-slate-950/95 p-2 shadow-2xl border border-white/15 text-slate-100 backdrop-blur-lg">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 py-1">
                          Add to Collection
                        </p>
                        {collections.map((col) => {
                          const exists = currentCollections.includes(col);
                          return (
                            <button
                              key={col}
                              onClick={() => {
                                onToggleCollection(recipe.id, col);
                              }}
                              className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-xs font-medium hover:bg-white/10 text-left cursor-pointer transition-colors"
                            >
                              <span>{col}</span>
                              {exists && <span className="h-2 w-2 rounded-full bg-orange-500" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                <button
                  onClick={onSaveToggle}
                  className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                    isSaved 
                      ? "bg-rose-500 text-white" 
                      : "bg-white/5 text-slate-200 hover:bg-white/10 border border-white/10"
                  }`}
                  title={isSaved ? "Remove from Cook Book" : "Save to Cook Book"}
                >
                  <Save className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Typography Heading & Description */}
            <div className="space-y-2 text-left">
              <h1 className="font-display text-2xl md:text-3.5xl lg:text-4xl font-black tracking-tight text-white leading-tight">
                {recipe.name}
              </h1>
              <p className="text-slate-300 text-sm md:text-base leading-relaxed max-w-3xl font-medium">
                {recipe.description}
              </p>
            </div>

          </div>

        </div>
      </div>

      {/* Grid Specs */}
      <div className="grid grid-cols-2 md:grid-cols-4 border-b border-white/10 bg-white/2 backdrop-blur-md">
        <div className="flex flex-col items-center justify-center p-4 border-r border-b md:border-b-0 border-white/10 text-center">
          <Clock className="h-5 w-5 text-orange-400 mb-1" />
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Prep Time</span>
          <span className="text-sm font-semibold text-white">{recipe.prepTime}</span>
        </div>
        <div className="flex flex-col items-center justify-center p-4 border-r border-b md:border-b-0 border-white/10 text-center">
          <Clock className="h-5 w-5 text-orange-400 mb-1" />
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-sans">Cook Time</span>
          <span className="text-sm font-semibold text-white">{recipe.cookTime}</span>
        </div>
        <div className="flex flex-col items-center justify-center p-4 border-r border-white/10 text-center">
          <Flame className="h-5 w-5 text-rose-400 mb-1" />
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Calories</span>
          <span className="text-sm font-semibold text-white">
            {Math.round(recipe.calories * scaleRatio)} kcal
          </span>
        </div>
        <div className="flex flex-col items-center justify-center p-4 text-center">
          <Clock className="h-5 w-5 text-blue-400 mb-1" />
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Portions</span>
          
          <div className="flex items-center gap-2 mt-0.5">
            <button 
              onClick={() => setServings(Math.max(1, servings - 1))}
              className="h-6 w-6 rounded-md border border-white/10 bg-white/5 flex items-center justify-center text-xs font-bold hover:bg-white/10 text-white cursor-pointer"
            >
              -
            </button>
            <span className="text-sm font-bold text-white min-w-[20px]">{servings}</span>
            <button 
              onClick={() => setServings(servings + 1)}
              className="h-6 w-6 rounded-md border border-white/10 bg-white/5 flex items-center justify-center text-xs font-bold hover:bg-white/10 text-white cursor-pointer"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* Primary Panels */}
      <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Ingredients Panel */}
        <div className="lg:col-span-1">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <span>Ingredients</span>
              <span className="text-xs font-normal text-slate-400">(scaled)</span>
            </h2>
            <button
              onClick={() => {
                const scaledList = recipe.ingredients.map(ing => ({
                  ...ing,
                  quantity: scaleQuantity(ing.quantity)
                }));
                onAddToShoppingList(scaledList, recipe.name);
              }}
              className="flex items-center gap-1 text-xs font-semibold text-orange-400 hover:text-orange-300 hover:underline cursor-pointer"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              <span>Add to Groceries</span>
            </button>
          </div>

          <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
            {recipe.ingredients.map((ing, idx) => (
              <div 
                key={idx} 
                className="group flex items-start gap-2.5 p-2 rounded-xl hover:bg-white/5 border border-transparent hover:border-white/10 transition-colors"
              >
                <div className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-md border border-white/20 text-white bg-white/5 group-hover:border-orange-500">
                  <CheckCircle className="h-3 w-3 text-transparent group-hover:text-orange-400 transition-colors" />
                </div>
                <div className="text-sm flex-1 leading-tight">
                  <span className="font-bold text-orange-400">{scaleQuantity(ing.quantity)}</span>{" "}
                  <span className="text-slate-300 font-medium">{ing.name}</span>
                  {ing.substitute && (
                    <div className="text-[10px] text-orange-400 font-medium mt-0.5 flex items-center gap-0.5">
                      <HelpCircle className="h-3 w-3 inline shrink-0" />
                      <span>Alt: {ing.substitute}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Beverage pairing & chef-tips */}
          <div className="mt-6 p-4 rounded-xl bg-orange-500/10 border border-orange-500/20">
            <h3 className="text-xs font-bold uppercase tracking-wider text-orange-400 mb-1.5 flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5" />
              Beverage Pairing
            </h3>
            <p className="text-xs text-slate-200 font-medium leading-relaxed">
              {recipe.beveragePairing}
            </p>
          </div>
        </div>
        {/* Steps/Instructions Panel */}
        <div className="lg:col-span-2 space-y-6">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <h2 className="font-display text-lg font-bold text-white">
                Culinary Instructions
              </h2>
              
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => onOpenTutor(recipe)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold tracking-tight transition-all hover:scale-[1.02] cursor-pointer shadow-md ${
                    accessibilityEnabled
                      ? "border-orange-500/30 bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 hover:text-white shadow-orange-500/5 group"
                      : "border-white/10 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white"
                  }`}
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>Ask Cooking Tutor</span>
                  {accessibilityEnabled && (
                    <span className="bg-orange-500 text-white font-sans text-[8px] px-1 py-0.5 rounded-sm uppercase tracking-widest leading-none font-bold animate-pulse">
                      Voice
                    </span>
                  )}
                </button>

                <button
                  onClick={() => onStartCooking(recipe)}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white px-4 py-2 text-xs font-bold tracking-tight shadow-lg shadow-orange-500/10 transition-all hover:scale-[1.02] cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 fill-white" />
                  <span>
                    {accessibilityEnabled 
                      ? "Launch Cooking Guide (Narrated + Voice)" 
                      : "Start Step-by-Step Cooking with Timer"}
                  </span>
                </button>
              </div>
            </div>

            {/* Universal Accessibility & Voice Control Helper - only show in inclusive mode */}
            {accessibilityEnabled && (
              <div className="bg-slate-900/60 border border-white/10 rounded-xl p-4 mb-5 space-y-2.5 text-xs">
                <span className="font-bold text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-rose-400 uppercase tracking-wider text-[10px] block">
                  ♿ Universal Accessibility & Voice Assistance
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 leading-relaxed text-slate-300">
                  <div className="space-y-1">
                    <p className="font-bold text-white flex items-center gap-1">
                      <span>🔊 Blind & Visually Impaired Assistance</span>
                    </p>
                    <p className="text-slate-400 font-medium">
                      Features **Auto-Read Narration** (Text-to-Speech) of every cooking step. Click <strong>Launch Cooking Guide</strong> to activate **Hands-Free Voice Control (STT)**. You can navigate solely with voice commands:
                    </p>
                    <ul className="list-disc list-inside text-[11px] text-orange-400 font-semibold space-y-0.5 pl-1">
                      <li>"Next" or "Forward" (Next step)</li>
                      <li>"Back" or "Previous" (Previous step)</li>
                      <li>"Read" or "Repeat" (Re-narrate step)</li>
                      <li>"Start" / "Stop" / "Reset" (Timer controls)</li>
                    </ul>
                  </div>
                  <div className="space-y-1">
                    <p className="font-bold text-white flex items-center gap-1">
                      <span>🔔 Deaf & Hard of Hearing Assistance</span>
                    </p>
                    <p className="text-slate-400 font-medium">
                      Features high-contrast scalable typography, visual circular countdown gauges, and a **Flash-Bell Alarm Overlay** (pulsing red warning card saying <span className="text-red-400 font-semibold">"[Visual Bell Alarm]"</span>) when step timers complete.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-4">
              {recipe.instructions.map((step) => (
                <div key={step.step} className="flex gap-4">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 border border-white/10 font-display text-xs font-bold text-orange-400">
                    {step.step}
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-slate-200 leading-relaxed font-medium">
                      {step.text}
                    </p>
                    {step.durationSeconds && (
                      <span className="inline-flex items-center gap-1 rounded bg-blue-500/10 border border-blue-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-blue-400">
                        <Clock className="h-2.5 w-2.5" />
                        Timer: {Math.floor(step.durationSeconds / 60)}m {step.durationSeconds % 60}s
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <hr className="border-white/10" />

          {/* Macros Gauge */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1">
              <Dumbbell className="h-3.5 w-3.5 text-slate-400" />
              Nutritional Profile (Macros per Serving)
            </h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="rounded-xl border border-white/10 p-3 bg-emerald-500/10">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">Protein</span>
                <p className="text-base font-bold text-white mt-0.5">{recipe.macros.protein}</p>
                <div className="h-1 w-full bg-emerald-500/20 rounded-full mt-2 overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: "70%" }}></div>
                </div>
              </div>
              <div className="rounded-xl border border-white/10 p-3 bg-amber-500/10">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Carbohydrates</span>
                <p className="text-base font-bold text-white mt-0.5">{recipe.macros.carbs}</p>
                <div className="h-1 w-full bg-amber-500/20 rounded-full mt-2 overflow-hidden">
                  <div className="h-full bg-amber-500 rounded-full" style={{ width: "55%" }}></div>
                </div>
              </div>
              <div className="rounded-xl border border-white/10 p-3 bg-blue-500/10">
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400">Healthy Fats</span>
                <p className="text-base font-bold text-white mt-0.5">{recipe.macros.fat}</p>
                <div className="h-1 w-full bg-blue-500/20 rounded-full mt-2 overflow-hidden">
                  <div className="h-full bg-blue-500 rounded-full" style={{ width: "40%" }}></div>
                </div>
              </div>
            </div>
          </div>

          {/* Chef Tips Bento */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-white/10 rounded-xl p-4 bg-white/5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-orange-400 block mb-2">
                Chef's Secret Tips
              </span>
              <ul className="space-y-1.5 list-disc pl-4 text-xs text-slate-300 leading-normal">
                {recipe.chefTips.map((tip, i) => (
                  <li key={i} className="font-medium">{tip}</li>
                ))}
              </ul>
            </div>
            <div className="border border-white/10 rounded-xl p-4 bg-white/5 space-y-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Plating & Garnish</span>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed font-medium">
                  {recipe.platingSuggestions}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Storage & Reheating</span>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed font-medium">
                  {recipe.storageInstructions}
                </p>
              </div>
            </div>
          </div>

          {/* AI Recipe Modifications / Variations Drawer */}
          <div className="border border-dashed border-white/10 rounded-2xl p-4 bg-white/5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
              <div className="space-y-0.5">
                <h4 className="text-xs font-bold text-white flex items-center gap-1">
                  <RefreshCw className="h-3.5 w-3.5 text-orange-400 animate-spin-slow" />
                  AI Recipe Variations
                </h4>
                <p className="text-[11px] text-slate-400 font-medium">
                  Let the AI Chef dynamically adapt this recipe for custom needs.
                </p>
              </div>
              <button
                onClick={() => onOpenTutor(recipe)}
                className="flex items-center gap-1.5 rounded-lg border border-orange-400/30 bg-gradient-to-r from-orange-500/15 to-rose-500/15 px-3 py-1.5 text-xs font-bold text-white shadow-md hover:from-orange-500/25 hover:to-rose-500/25 cursor-pointer relative overflow-hidden group/btn animate-pulse-slow"
              >
                <MessageSquare className="h-3.5 w-3.5 text-orange-400 group-hover/btn:animate-bounce" />
                <span className="relative z-10 flex items-center gap-1">
                  Ask Cooking Tutor 
                  <span className="text-[9px] text-orange-400 font-extrabold uppercase bg-orange-500/20 px-1 py-0.2 rounded">Voice AI</span>
                </span>
                <div className="absolute inset-0 -translate-x-full group-hover/btn:translate-x-full bg-gradient-to-r from-transparent via-white/10 to-transparent transition-transform duration-1000" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { id: "healthier", label: "Healthier Version" },
                { id: "chef-pro", label: "Gourmet Chef Style" },
                { id: "budget", label: "Budget-Friendly" },
                { id: "quick", label: "Lightning Quick" },
                { id: "fusion", label: "Fusion Twist" }
              ].map((v) => (
                <button
                  key={v.id}
                  disabled={isGeneratingAlternative}
                  onClick={() => onAlternativeVariation(v.id)}
                  className="rounded-lg bg-white/5 border border-white/10 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10 hover:border-white/20 disabled:opacity-50 cursor-pointer transition-all"
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>

        </div>
      </div>

      {/* Watch How To Cook: video recommendations section (Step 7) */}
      {recipe.videos && recipe.videos.length > 0 && (
        <div className="mx-6 mb-8 p-6 rounded-2xl bg-slate-950/40 border border-white/10 shadow-lg">
          <div className="flex items-center gap-2 mb-5">
            <div className="p-2 rounded-lg bg-red-500/10 text-red-500 border border-red-500/20">
              <Play className="h-5 w-5 fill-red-500" />
            </div>
            <div className="text-left">
              <h3 className="font-display font-black text-white text-lg">Watch How To Cook</h3>
              <p className="text-xs text-slate-400 font-medium">Top synchronized culinary video tutorials matching this recipe</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {recipe.videos.map((vid, idx) => (
              <div 
                key={idx}
                className="group/vid flex flex-col rounded-xl overflow-hidden bg-slate-900/60 border border-white/5 hover:border-white/15 transition-all shadow-md hover:shadow-xl"
              >
                {/* Video Thumbnail with hover play icon overlay */}
                <div className="relative aspect-video w-full bg-slate-950 overflow-hidden">
                  <img 
                    src={vid.thumbnail} 
                    alt={vid.title} 
                    className="w-full h-full object-cover transition-transform duration-500 group-hover/vid:scale-105"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                  />
                  {/* Duration Badge */}
                  <span className="absolute bottom-1.5 right-1.5 bg-black/85 backdrop-blur-md text-[10px] font-bold px-1.5 py-0.5 rounded text-white border border-white/5">
                    {vid.duration}
                  </span>
                  
                  {/* Hover play icon overlay */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/vid:opacity-100 flex items-center justify-center transition-opacity">
                    <div className="h-10 w-10 rounded-full bg-red-600 flex items-center justify-center text-white shadow-lg transform scale-90 group-hover/vid:scale-100 transition-transform">
                      <Play className="h-4 w-4 fill-white ml-0.5" />
                    </div>
                  </div>
                </div>

                {/* Video Details */}
                <div className="p-3.5 flex-1 flex flex-col justify-between space-y-2.5 text-left">
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-slate-100 line-clamp-2 leading-snug group-hover/vid:text-orange-400 transition-colors">
                      {vid.title}
                    </h4>
                    <p className="text-[10px] text-slate-400 font-semibold flex items-center gap-1">
                      <span>👤 {vid.channel}</span>
                      <span>•</span>
                      <span>{vid.publishDate}</span>
                    </p>
                  </div>

                  <a 
                    href={vid.videoUrl} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="w-full py-2 rounded-lg bg-white/5 hover:bg-red-600 hover:text-white border border-white/10 text-slate-200 text-center text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    <span>Watch Video</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {(currentImageUrl || imageFailed) && (
        <div className={`mx-6 mb-8 mt-4 p-4 md:p-5 rounded-xl bg-slate-950/60 border border-white/10 flex flex-col md:flex-row items-start gap-5 shadow-lg relative group overflow-hidden max-w-4xl lg:mx-auto ${
          accessibilityEnabled ? "border-teal-500/20" : "border-white/10"
        }`}>
          {/* Compact 16:9 Hero Image Container */}
          <div className="w-full md:w-2/5 shrink-0 flex flex-col gap-3">
            <div className={`relative aspect-[16/9] w-full rounded-lg overflow-hidden shadow-md border flex items-center justify-center bg-slate-900 ${
              accessibilityEnabled ? "recipe-food-image border-teal-500/30" : "border-white/10"
            }`}>
              {imageFailed ? (
                <div className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center p-4 text-center z-10 border border-dashed border-rose-500/30 rounded-lg">
                  <AlertCircle className="h-6 w-6 text-rose-500 mb-1.5 animate-pulse" />
                  <span className="text-xs font-bold text-slate-100">Image unavailable for this recipe</span>
                  {imageError && (
                    <span className="text-[9px] text-slate-400 mt-1 line-clamp-2 max-w-[90%] font-mono">
                      {imageError}
                    </span>
                  )}
                  <button
                    onClick={() => handleRegenerateStyle(activeStyle)}
                    className="mt-3 flex items-center gap-1 px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-[10px] font-bold text-slate-950 cursor-pointer shadow-md transition-all active:scale-95"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Retry Search</span>
                  </button>
                </div>
              ) : (
                <>
                  {/* Shimmer / Loading State Placeholder */}
                  {(isImageLoading || !currentImageUrl) && (
                    <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 flex flex-col items-center justify-center text-[10px] text-orange-400 font-bold z-10 animate-pulse">
                      <Loader2 className="h-4 w-4 animate-spin text-orange-400 mb-1.5" />
                      <span>Retrieving showpiece...</span>
                    </div>
                  )}
                  
                  {currentImageUrl && (
                    <img 
                      src={currentImageUrl} 
                      alt={`Gourmet culinary photograph of ${recipe.name}`} 
                      className={`w-full h-full object-cover transition-all duration-700 ease-out ${
                        isImageLoading ? "opacity-0 blur-md" : "opacity-100 blur-0"
                      }`}
                      loading="lazy"
                      onLoad={() => setIsImageLoading(false)}
                      referrerPolicy="no-referrer"
                    />
                  )}

                  {/* Magnifier click trigger */}
                  {accessibilityEnabled && currentImageUrl && !isImageLoading && (
                    <button
                      onClick={() => setIsZoomed(true)}
                      className="absolute bottom-2 right-2 bg-black/80 hover:bg-black/90 p-1.5 rounded-lg text-white transition-all border border-white/10 cursor-pointer z-20"
                      title="Enlarge food photograph"
                    >
                      <Maximize2 className="h-3.5 w-3.5 text-teal-400" />
                    </button>
                  )}
                </>
              )}
            </div>

            {/* Showcase Action Buttons: Download, Share, and Instant Manual Regeneration */}
            <div className="flex items-center justify-between gap-2 bg-white/3 p-2 rounded-lg border border-white/5">
              <div className="flex items-center gap-1.5">
                <button
                  disabled={imageFailed || !currentImageUrl}
                  onClick={handleDownloadImage}
                  className="flex items-center gap-1 px-2 py-1 rounded-md bg-white/5 hover:bg-white/10 text-[10px] font-bold text-slate-300 hover:text-white border border-white/10 cursor-pointer transition-all active:scale-95 disabled:opacity-45 disabled:pointer-events-none"
                  title="Download presentation image"
                >
                  <Download className="h-3 w-3 text-orange-400" />
                  <span>Download</span>
                </button>
                <button
                  disabled={imageFailed || !currentImageUrl}
                  onClick={handleShareImage}
                  className="flex items-center gap-1 px-2 py-1 rounded-md bg-white/5 hover:bg-white/10 text-[10px] font-bold text-slate-300 hover:text-white border border-white/10 cursor-pointer transition-all active:scale-95 relative disabled:opacity-45 disabled:pointer-events-none"
                  title="Share presentation image link"
                >
                  <Share2 className="h-3 w-3 text-orange-400" />
                  <span>{shareSuccess ? "Copied!" : "Share"}</span>
                </button>
              </div>

              <button
                disabled={isRegeneratingStyle !== null}
                onClick={() => handleRegenerateStyle(activeStyle)}
                className="flex items-center gap-1 px-2 py-1 rounded-md bg-orange-500/10 hover:bg-orange-500/20 text-[10px] font-bold text-orange-400 border border-orange-500/20 hover:border-orange-500/40 cursor-pointer transition-all"
              >
                <RefreshCw className={`h-2.5 w-2.5 ${isRegeneratingStyle ? "animate-spin" : ""}`} />
                <span>Regen</span>
              </button>
            </div>
          </div>

          <div className="space-y-3 flex-1 text-left flex flex-col justify-between">
            <div className="space-y-2">
              <h3 className="font-display font-bold text-white text-sm flex items-center gap-1.5">
                <Image className={`h-4 w-4 ${accessibilityEnabled ? "text-teal-400" : "text-orange-400"}`} />
                <span>Gourmet Presentation Showcase</span>
                <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded ${
                  accessibilityEnabled ? "bg-teal-500/20 text-teal-400" : "bg-orange-500/10 text-orange-400"
                }`}>
                  Model Synthesized
                </span>
              </h3>
              <p className="text-[11px] text-slate-300 leading-relaxed font-medium">
                {recipe.platingSuggestions || `A spectacular photographic visualization of ${recipe.name}.`}
              </p>
              <div className="flex flex-wrap gap-1.5 text-[9px] font-bold text-slate-500 font-mono">
                <span>• Studio macro</span>
                <span>• 45° overhead</span>
                <span>• Warm glow</span>
              </div>
            </div>

            {/* AI Photo Backstage Style Selector */}
            <div className="space-y-1.5 pt-2 border-t border-white/10">
              <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-amber-500/90 block">
                Adjust Photography Backstage Style:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "restaurant", label: "Restaurant", icon: "🍽️" },
                  { id: "minimal", label: "Minimal", icon: "✨" },
                  { id: "healthy", label: "Healthy", icon: "🥗" },
                  { id: "rustic", label: "Rustic", icon: "🪵" },
                  { id: "street food", label: "Street", icon: "🍢" },
                  { id: "traditional", label: "Traditional", icon: "🏺" },
                  { id: "fine dining", label: "Fine Dining", icon: "⭐" }
                ].map((styleOpt) => (
                  <button
                    key={styleOpt.id}
                    disabled={isRegeneratingStyle !== null}
                    onClick={() => handleRegenerateStyle(styleOpt.id)}
                    className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-[9px] font-bold transition-all cursor-pointer ${
                      activeStyle === styleOpt.id
                        ? "bg-amber-500 text-slate-950 border-amber-400 shadow-sm font-extrabold"
                        : "bg-slate-950/40 border-white/10 hover:border-white/20 text-slate-300"
                    } disabled:opacity-50`}
                  >
                    <span>{styleOpt.icon}</span>
                    <span>{styleOpt.label}</span>
                    {isRegeneratingStyle === styleOpt.id && (
                      <Loader2 className="h-2.5 w-2.5 animate-spin ml-0.5 text-slate-950" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* High-Contrast Zoom Magnifier Modal */}
      {isZoomed && (
        <div 
          className="fixed inset-0 bg-black/95 z-50 flex flex-col items-center justify-center p-4 backdrop-blur-lg cursor-zoom-out"
          onClick={() => setIsZoomed(false)}
          role="dialog"
          aria-labelledby="zoom-modal-title"
        >
          <div className="absolute top-4 right-4 flex items-center gap-2">
            <span className="text-xs font-bold text-slate-300 bg-white/10 px-3 py-1.5 rounded-lg border border-white/10">
              Press anywhere or ESC to exit
            </span>
            <button
              onClick={() => setIsZoomed(false)}
              className="p-3 bg-white/10 hover:bg-white/20 text-white rounded-xl border border-white/10 cursor-pointer"
              aria-label="Close Magnifier Modal"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <div className="max-w-4xl w-full flex flex-col items-center gap-6" onClick={(e) => e.stopPropagation()}>
            <div className="relative rounded-3xl overflow-hidden border-4 border-teal-500 shadow-2xl max-h-[70vh] bg-slate-900 flex items-center justify-center">
              <img 
                src={currentImageUrl} 
                alt={`Magnified high contrast layout for ${recipe.name}`} 
                className="max-h-[65vh] object-contain max-w-full"
                referrerPolicy="no-referrer"
              />
            </div>
            
            <div className="text-center space-y-2 bg-slate-900/80 p-5 rounded-2xl border border-white/10 max-w-xl">
              <h2 id="zoom-modal-title" className="font-display font-black text-white text-xl">
                {recipe.name}
              </h2>
              <p className="text-xs font-medium text-slate-300 leading-relaxed">
                {recipe.description}
              </p>
              <div className="text-[10px] font-bold text-teal-400">
                Alt Description: Beautifully plated close-up of {recipe.name} food presentation.
              </div>
            </div>
          </div>
        </div>
      )}

    </motion.div>
  );
}
