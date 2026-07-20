import React, { useState } from "react";
import { 
  Sparkles, Loader2, Clipboard, AlertCircle, ShieldAlert, Heart, Info, CheckCircle
} from "lucide-react";
import { NutritionAnalysis } from "../types";

interface NutritionAuditViewProps {
  onAnalyze: (recipeText: string) => Promise<NutritionAnalysis | null>;
  isAnalyzing: boolean;
}

export default function NutritionAuditView({ onAnalyze, isAnalyzing }: NutritionAuditViewProps) {
  const [recipeText, setRecipeText] = useState("");
  const [analysis, setAnalysis] = useState<NutritionAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipeText.trim() || isAnalyzing) return;
    setError(null);

    const res = await onAnalyze(recipeText.trim());
    if (res) {
      setAnalysis(res);
    } else {
      setError("Unable to audit recipe. Please make sure the input text is descriptive and try again.");
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
    if (score >= 50) return "text-amber-400 bg-amber-500/10 border-amber-500/20";
    return "text-rose-400 bg-rose-500/10 border-rose-500/20";
  };

  const getScoreBar = (score: number) => {
    if (score >= 80) return "bg-emerald-500";
    if (score >= 50) return "bg-amber-500";
    return "bg-rose-500";
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
      {/* Input panel - Left column */}
      <div className="lg:col-span-2 space-y-4">
        <div className="glass-panel rounded-2xl p-6 shadow-xl border-white/10">
          <h2 className="font-display text-xl font-bold text-white mb-2 flex items-center gap-1.5">
            <Sparkles className="h-5 w-5 text-orange-400" />
            AI Nutrition Audit
          </h2>
          <p className="text-xs text-slate-400 font-medium leading-relaxed mb-6">
            Paste any unstructured recipe text from blogs, ebooks, or restaurant descriptions to analyze calories, micronutrients, glycemic index, and suitability tags.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Paste Recipe Text
              </label>
              <textarea
                value={recipeText}
                onChange={(e) => setRecipeText(e.target.value)}
                rows={8}
                placeholder="Example:
2 cups quick oats
1 ripe banana, mashed
1/2 cup organic almond milk
1 tbsp maple syrup
Pinch of cinnamon..."
                className="w-full glass-input rounded-xl p-3 text-sm focus:outline-none"
                required
              ></textarea>
            </div>

            {error && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/20 p-3 text-xs text-rose-300 font-medium flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isAnalyzing || !recipeText.trim()}
              className="w-full h-11 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white font-bold tracking-tight shadow-lg shadow-orange-500/10 flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Auditing Nutrients...</span>
                </>
              ) : (
                <>
                  <Clipboard className="h-4 w-4" />
                  <span>Audit Nutrition Profile</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Audit results - Right columns */}
      <div className="lg:col-span-3">
        {analysis ? (
          <div className="glass-panel rounded-2xl p-6 shadow-xl border-white/10 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-orange-400">
                  Audit Report Completed
                </span>
                <h3 className="font-display text-lg font-bold text-white mt-0.5">
                  {analysis.recipeName}
                </h3>
              </div>

              {/* Health Score Gauge */}
              <div className={`rounded-xl border px-4 py-2.5 flex items-center gap-3 ${getScoreColor(analysis.healthScore)}`}>
                <div className="text-center">
                  <span className="text-[9px] font-bold uppercase tracking-wider opacity-80 block">Health Score</span>
                  <span className="text-2xl font-display font-bold tracking-tight">{analysis.healthScore}</span>
                  <span className="text-xs opacity-75">/100</span>
                </div>
              </div>
            </div>

            {/* Score Compliance Bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-slate-400">
                <span>Ingredient Cleanliness Index</span>
                <span className="font-bold text-slate-200">{analysis.healthScore}% Suitable</span>
              </div>
              <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
                <div 
                  className={`h-full rounded-full ${getScoreBar(analysis.healthScore)}`}
                  style={{ width: `${analysis.healthScore}%` }}
                ></div>
              </div>
            </div>

            {/* Core Nutrition Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Total Calories</span>
                <span className="text-base font-bold text-white mt-1">{analysis.calories} kcal</span>
              </div>
              <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Protein</span>
                <span className="text-base font-bold text-white mt-1">{analysis.protein}</span>
              </div>
              <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Carbohydrates</span>
                <span className="text-base font-bold text-white mt-1">{analysis.carbs}</span>
              </div>
              <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Fats</span>
                <span className="text-base font-bold text-white mt-1">{analysis.fat}</span>
              </div>
              <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Dietary Fiber</span>
                <span className="text-base font-bold text-white mt-1">{analysis.fiber}</span>
              </div>
              <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Sodium</span>
                <span className="text-base font-bold text-white mt-1">{analysis.sodium}</span>
              </div>
            </div>

            {/* Found suitability tags */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Detected Compliance Profiles
              </span>
              <div className="flex flex-wrap gap-1.5">
                {analysis.dietaryTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-lg bg-white/5 border border-white/10 px-2.5 py-1 text-xs font-semibold text-slate-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Clinical observations / insights */}
            <div className="rounded-xl border border-orange-500/20 p-4 bg-orange-500/10">
              <span className="text-[10px] font-bold uppercase tracking-wider text-orange-400 block mb-3 flex items-center gap-1">
                <ShieldAlert className="h-4 w-4 text-orange-400" />
                Dietitian Diagnostic Audit Observations
              </span>
              <ul className="space-y-2 text-xs text-slate-300 font-medium">
                {analysis.healthInsights.map((insight, i) => (
                  <li key={i} className="flex items-start gap-2 leading-relaxed">
                    <Info className="h-3.5 w-3.5 shrink-0 text-orange-400 mt-0.5" />
                    <span>{insight}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-white/10 p-12 text-center bg-white/5 backdrop-blur-md h-full flex flex-col justify-center items-center">
            <Heart className="h-10 w-10 text-slate-500 mb-3 animate-pulse-slow" />
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-1">
              Await Audit
            </h3>
            <p className="text-xs text-slate-400 max-w-xs mx-auto">
              Submit your recipe text on the left to review dynamic macro analysis and suitability scoring.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
