import React, { useState, useEffect } from "react";
import { 
  Calendar, Clock, Dumbbell, Sparkles, Plus, CheckCircle, ChevronDown, 
  ChevronUp, ShoppingCart, Loader2, Apple, Soup, Salad, Carrot, ShieldAlert
} from "lucide-react";
import { MealPlan, UserProfile, Meal } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface MealPlanViewProps {
  mealPlans: MealPlan[];
  profile: UserProfile;
  onGenerateMealPlan: (goal: string, days: number) => void;
  isGenerating: boolean;
  onSelectRecipe: (recipeName: string) => void;
  onAddMealIngredientsToShopping: (meal: Meal) => void;
}

export default function MealPlanView({
  mealPlans,
  profile,
  onGenerateMealPlan,
  isGenerating,
  onSelectRecipe,
  onAddMealIngredientsToShopping
}: MealPlanViewProps) {
  const [goal, setGoal] = useState("Balanced Nutrition");
  const [daysCount, setDaysCount] = useState(3);
  const [expandedDay, setExpandedDay] = useState<string>("Monday");
  const [addedMeals, setAddedMeals] = useState<string[]>([]);

  const activePlan = mealPlans[mealPlans.length - 1]; // Use latest meal plan

  useEffect(() => {
    if (activePlan && activePlan.days && activePlan.days.length > 0) {
      const exists = activePlan.days.some(d => d.dayName === expandedDay);
      if (!exists) {
        setExpandedDay(activePlan.days[0].dayName);
      }
    }
  }, [activePlan]);

  const handleGenerate = () => {
    onGenerateMealPlan(goal, daysCount);
  };

  const handleAddMealToGroceries = (meal: Meal) => {
    onAddMealIngredientsToShopping(meal);
    setAddedMeals([...addedMeals, meal.recipeName]);
  };

  const getMealIcon = (type: string) => {
    const t = type.toLowerCase();
    if (t.includes("breakfast")) return <Apple className="h-4 w-4 text-emerald-500" />;
    if (t.includes("lunch")) return <Salad className="h-4 w-4 text-orange-500" />;
    if (t.includes("dinner")) return <Soup className="h-4 w-4 text-blue-500" />;
    return <Carrot className="h-4 w-4 text-amber-500" />;
  };

  return (
    <div className="space-y-6">
      {/* Plan setup panel */}
      <div className="glass-panel rounded-2xl shadow-xl border border-white/10 relative overflow-hidden">
        {/* Mahogany / Walnut cabinet top cap */}
        <div className="h-2 w-full bg-gradient-to-r from-amber-800 via-amber-700 to-amber-900 border-b border-amber-950" />
        
        <div className="p-6">
          <h2 className="font-display text-xl font-bold text-white mb-2 uppercase tracking-wide flex items-center gap-2">
            <Calendar className="h-5 w-5 text-amber-500 animate-pulse" />
            Meal Planning Cabinet
          </h2>
          <p className="text-sm text-slate-400 mb-6 font-medium">
            Generate an intelligent, cohesive nutritional calendar customized to your dietary tags ({profile.dietaryTags.join(", ") || "None"}) and allergies ({profile.allergies.join(", ") || "None"}).
          </p>

        {profile.allergies && profile.allergies.length > 0 && (
          <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-4 mb-6 flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-xs font-bold text-rose-400 uppercase tracking-wide flex items-center gap-1">
                <span>Active Allergen Shield Engaged</span>
              </h4>
              <p className="text-xs text-slate-300 font-medium leading-relaxed">
                Your profile indicates active avoidances: <span className="text-rose-300 font-semibold">{profile.allergies.join(", ")}</span>. 
                Our AI dietitian will completely exclude these ingredients and synthesize safe, custom culinary alternatives.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Dietary Goal
            </label>
            <select
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              className="w-full h-11 border border-white/10 rounded-xl px-3 bg-white/5 text-sm font-medium focus:bg-white/10 text-white focus:outline-none"
            >
              <option value="Balanced Nutrition" className="bg-slate-900 text-white">Balanced Nutrition</option>
              <option value="High Protein Muscle Gain" className="bg-slate-900 text-white">High Protein Muscle Gain</option>
              <option value="Low-Carb Weight Loss" className="bg-slate-900 text-white">Low-Carb Weight Loss</option>
              <option value="Heart-Healthy Mediterranean" className="bg-slate-900 text-white">Heart Healthy Mediterranean</option>
              <option value="Energy-Rich Clean Bulking" className="bg-slate-900 text-white">Energy-Rich Clean Bulking</option>
              <option value="Anti-Inflammatory Wellness" className="bg-slate-900 text-white">Anti-Inflammatory Wellness</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Plan Duration (1 to 14 Days)
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDaysCount(Math.max(1, daysCount - 1))}
                className="w-10 h-11 border border-white/10 rounded-xl flex items-center justify-center bg-white/5 text-lg font-bold text-slate-300 hover:bg-white/10 cursor-pointer"
              >
                -
              </button>
              
              <div className="flex-1 flex flex-col items-center justify-center h-11 border border-white/10 rounded-xl bg-white/5 px-3">
                <input 
                  type="range"
                  min="1"
                  max="14"
                  value={daysCount}
                  onChange={(e) => setDaysCount(parseInt(e.target.value, 10))}
                  className="w-full accent-orange-500 h-1 bg-white/10 rounded-lg cursor-pointer"
                />
                <span className="text-[11px] font-bold text-white mt-1">
                  {daysCount} {daysCount === 1 ? "Day" : "Days"} ({daysCount <= 3 ? "Short" : daysCount <= 7 ? "Week" : "Fortnight"})
                </span>
              </div>

              <button
                type="button"
                onClick={() => setDaysCount(Math.min(14, daysCount + 1))}
                className="w-10 h-11 border border-white/10 rounded-xl flex items-center justify-center bg-white/5 text-lg font-bold text-slate-300 hover:bg-white/10 cursor-pointer"
              >
                +
              </button>
            </div>
          </div>

          <div className="flex items-end">
            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="w-full h-11 rounded-xl kitchen-brass-accent text-slate-950 font-extrabold tracking-widest shadow-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 border-b-2 border-amber-950/40 text-xs uppercase"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Synthesizing Calendar...</span>
                </>
              ) : (
                <>
                  <Calendar className="h-4 w-4" />
                  <span>Generate Meal Plan</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>

      {/* Render Current Plan */}
      {activePlan ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-orange-400 animate-pulse" />
              <span>{activePlan.title}</span>
            </h3>
            <span className="text-xs font-semibold text-slate-400">
              Created on {new Date(activePlan.createdAt).toLocaleDateString()}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Days Column */}
            <div className="lg:col-span-1 space-y-2">
              {activePlan.days.map((day) => {
                const isExpanded = expandedDay === day.dayName;
                const dayCalories = day.meals.reduce((acc, m) => acc + m.calories, 0);
                return (
                  <button
                    key={day.dayName}
                    onClick={() => setExpandedDay(day.dayName)}
                    className={`w-full flex items-center justify-between p-4 rounded-xl border transition-all text-left cursor-pointer relative overflow-hidden ${
                      isExpanded 
                        ? "bg-white/15 border-amber-500/30 shadow-md" 
                        : "glass-panel hover:bg-white/5 border-white/5 hover:border-white/15"
                    }`}
                  >
                    {/* Drawer handle simulated visually on selected day */}
                    {isExpanded && (
                      <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-500" />
                    )}
                    <div className="flex items-center gap-2">
                      {/* Brass handle drawer knob */}
                      <div className={`h-2.5 w-2.5 rounded-full border border-amber-950 shrink-0 shadow-xs ${
                        isExpanded ? "kitchen-brass-accent" : "bg-slate-700"
                      }`} />
                      <div>
                        <h4 className={`text-sm font-bold ${isExpanded ? "text-amber-400" : "text-white"}`}>
                          {day.dayName}
                        </h4>
                        <p className="text-xs text-slate-400 font-medium mt-0.5">
                          {dayCalories} Total Calories
                        </p>
                      </div>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4 text-orange-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Meals Display Column */}
            <div className="lg:col-span-2 space-y-4">
              <AnimatePresence mode="wait">
                {activePlan.days
                  .filter((d) => d.dayName === expandedDay)
                  .map((day) => (
                    <motion.div 
                      key={day.dayName} 
                      className="space-y-4"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.2 }}
                    >
                    <div className="p-4 rounded-xl bg-gradient-to-r from-slate-900 to-slate-800 text-white flex items-center justify-between border border-white/10">
                      <span className="text-xs font-bold uppercase tracking-wider text-orange-400">
                        Active Day View: {day.dayName}
                      </span>
                      <span className="text-xs font-bold bg-white/10 px-2.5 py-1 rounded-full border border-white/10">
                        Daily Goal Compliance
                      </span>
                    </div>

                    {day.meals.map((meal, idx) => {
                      const isAdded = addedMeals.includes(meal.recipeName);
                      return (
                        <div 
                          key={idx}
                          className="glass-panel rounded-2xl p-5 shadow-lg space-y-4 border-white/10 hover:border-white/20 hover:bg-white/10 transition-all"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div className="space-y-1">
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 border border-white/10 px-2.5 py-1 text-xs font-semibold text-slate-300">
                                {getMealIcon(meal.type)}
                                {meal.type}
                              </span>
                              <h4 className="font-display text-base font-bold text-white">
                                {meal.recipeName}
                              </h4>
                              <p className="text-xs text-slate-400 leading-relaxed max-w-xl font-medium">
                                {meal.description}
                              </p>
                            </div>

                            <div className="flex flex-wrap sm:flex-col items-center sm:items-end gap-2 shrink-0">
                              <span className="text-sm font-bold text-orange-400">
                                {meal.calories} kcal
                              </span>
                              <button
                                onClick={() => onSelectRecipe(meal.recipeName)}
                                className="rounded-lg bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 border border-orange-500/20 text-xs font-bold px-3 py-1.5 transition-colors cursor-pointer"
                              >
                                Cook Full Recipe
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between border-t border-white/10 pt-3.5 gap-4">
                            {/* Small Macro Grid */}
                            <div className="flex gap-4">
                              <div className="flex items-center gap-1">
                                <Dumbbell className="h-3.5 w-3.5 text-emerald-400" />
                                <span className="text-[11px] text-slate-400 font-bold">
                                  Pro: <span className="text-white">{meal.protein}</span>
                                </span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Dumbbell className="h-3.5 w-3.5 text-amber-400" />
                                <span className="text-[11px] text-slate-400 font-bold">
                                  Carb: <span className="text-white">{meal.carbs}</span>
                                </span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Dumbbell className="h-3.5 w-3.5 text-blue-400" />
                                <span className="text-[11px] text-slate-400 font-bold">
                                  Fat: <span className="text-white">{meal.fat}</span>
                                </span>
                              </div>
                            </div>

                            {/* Consolidated shopping item check */}
                            <button
                              onClick={() => handleAddMealToGroceries(meal)}
                              disabled={isAdded}
                              className={`flex h-8 items-center gap-1 rounded-lg px-2.5 text-[10px] font-bold tracking-tight border transition-colors cursor-pointer ${
                                isAdded 
                                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400 cursor-default" 
                                  : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                              }`}
                            >
                              {isAdded ? <CheckCircle className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                              <span>{isAdded ? "Added to Shopping" : "Add to Shopping List"}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-white/10 p-12 text-center bg-white/5 backdrop-blur-md">
          <Calendar className="h-10 w-10 text-slate-500 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-1">
            No Active Meal Plan
          </h3>
          <p className="text-xs text-slate-400 max-w-xs mx-auto mb-4">
            Click the button above to generate a customized calorie-matched dietary plan.
          </p>
        </div>
      )}
    </div>
  );
}
