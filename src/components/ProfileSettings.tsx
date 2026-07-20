import React, { useState } from "react";
import { 
  User, CheckCircle, Save, Loader2, Award, Heart, ShieldAlert, Sparkles, ChefHat, Plus, X, Globe, Volume2, Mic
} from "lucide-react";
import { UserProfile } from "../types";
import { LANGUAGES, LanguageCode, getTranslation } from "../services/i18n";

interface ProfileSettingsProps {
  profile: UserProfile;
  onSaveProfile: (profile: UserProfile) => void;
  isSaving: boolean;
}

export default function ProfileSettings({ profile, onSaveProfile, isSaving }: ProfileSettingsProps) {
  const [name, setName] = useState(profile.name);
  const [skillLevel, setSkillLevel] = useState<"Beginner" | "Intermediate" | "Master Chef">(profile.skillLevel);
  const [servings, setServings] = useState(profile.servings);
  const [dietaryTags, setDietaryTags] = useState<string[]>(profile.dietaryTags || []);
  const [allergies, setAllergies] = useState<string[]>(profile.allergies || []);
  const [kitchenEquipment, setKitchenEquipment] = useState<string[]>(profile.kitchenEquipment || []);

  const [language, setLanguage] = useState<LanguageCode>(profile.language || "en");
  const [speechSpeed, setSpeechSpeed] = useState(profile.speechSpeed ?? 1.0);
  const [speechVolume, setSpeechVolume] = useState(profile.speechVolume ?? 1.0);
  const [autoReadSteps, setAutoReadSteps] = useState(profile.autoReadSteps ?? true);
  const [autoDetectLang, setAutoDetectLang] = useState(profile.autoDetectLang ?? true);
  const [voiceGender, setVoiceGender] = useState<"male" | "female">(profile.voiceGender || "female");

  const [customAllergyInput, setCustomAllergyInput] = useState("");
  const [toast, setToast] = useState(false);

  // Helper translate
  const t = (key: string, fallbacks?: any) => getTranslation(language, key, fallbacks);

  const diets = [
    "Vegetarian", "Vegan", "Keto", "Paleo", "Mediterranean", "High Protein", 
    "Low Carb", "Gluten-Free", "Dairy-Free", "Nut-Free", "Jain", "Halal", "Kosher",
    "Diabetic-Friendly", "Heart-Healthy", "Kids-Friendly"
  ];

  const commonAllergies = [
    "Peanut", "Tree Nut", "Dairy", "Egg", "Soy", "Wheat/Gluten", "Fish", "Shellfish", 
    "Sesame", "Mustard", "Sulfites"
  ];

  const commonEquipment = [
    "Stove", "Oven", "Blender", "Microwave", "Air Fryer", "Slow Cooker", "Instant Pot",
    "Food Processor", "Toaster", "Whisk", "Chef Knife", "Cast Iron Skillet"
  ];

  const handleToggleDiet = (tag: string) => {
    if (dietaryTags.includes(tag)) {
      setDietaryTags(dietaryTags.filter((t) => t !== tag));
    } else {
      setDietaryTags([...dietaryTags, tag]);
    }
  };

  const handleToggleAllergy = (allergy: string) => {
    if (allergies.includes(allergy)) {
      setAllergies(allergies.filter((a) => a !== allergy));
    } else {
      setAllergies([...allergies, allergy]);
    }
  };

  const handleAddCustomAllergy = () => {
    const trimmed = customAllergyInput.trim();
    if (trimmed && !allergies.some(a => a.toLowerCase() === trimmed.toLowerCase())) {
      const formatted = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
      setAllergies([...allergies, formatted]);
      setCustomAllergyInput("");
    }
  };

  const handleToggleEquipment = (eq: string) => {
    if (kitchenEquipment.includes(eq)) {
      setKitchenEquipment(kitchenEquipment.filter((e) => e !== eq));
    } else {
      setKitchenEquipment([...kitchenEquipment, eq]);
    }
  };

  const handleSave = () => {
    onSaveProfile({
      name,
      avatar: profile.avatar,
      dietaryTags,
      allergies,
      skillLevel,
      servings,
      kitchenEquipment,
      language,
      speechSpeed,
      speechVolume,
      autoReadSteps,
      autoDetectLang,
      voiceGender
    });
    setToast(true);
    setTimeout(() => setToast(false), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      
      {/* Toast */}
      {toast && (
        <div className="fixed bottom-4 right-4 z-50 rounded-xl bg-emerald-500/95 text-white px-4 py-3 shadow-2xl backdrop-blur-md flex items-center gap-2 font-semibold text-xs border border-emerald-500/25 animate-bounce">
          <CheckCircle className="h-4 w-4" />
          <span>{t("profileSavedToast")}</span>
        </div>
      )}

      <div className="glass-panel rounded-2xl p-6 shadow-xl border-white/10">
        <h2 className="font-display text-xl font-bold text-white mb-2 flex items-center gap-2">
          <ChefHat className="h-5 w-5 text-orange-400" />
          {t("cookingProfileSettings")}
        </h2>
        <p className="text-sm text-slate-400 mb-6 font-medium">
          {t("settingsSub")}
        </p>

        {/* Display Language Section */}
        <div className="bg-[#141824]/60 border border-white/5 rounded-xl p-5 mb-8 space-y-4">
          <div className="flex items-center gap-2 border-b border-white/5 pb-2.5">
            <Globe className="h-4.5 w-4.5 text-amber-400" />
            <h3 className="text-sm font-bold text-white tracking-wide uppercase">
              {t("displayLanguage")}
            </h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {LANGUAGES.map((langOpt) => {
              const isSel = language === langOpt.code;
              return (
                <button
                  key={langOpt.code}
                  onClick={() => setLanguage(langOpt.code as LanguageCode)}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all cursor-pointer ${
                    isSel 
                      ? "bg-gradient-to-b from-amber-500/15 to-orange-500/5 border-amber-500 text-white shadow-md shadow-amber-500/10"
                      : "bg-white/5 border-white/10 text-slate-400 hover:text-white hover:bg-white/10"
                  }`}
                >
                  <span className="text-2xl mb-1.5">{langOpt.flag}</span>
                  <span className="text-xs font-bold leading-tight">{langOpt.nativeName}</span>
                  <span className="text-[10px] text-slate-400 mt-0.5">({langOpt.name})</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8 items-start">
          {/* Left Column: Name & Portion Size (stacked) */}
          <div className="space-y-6">
            {/* Chef Name */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                {t("welcome") === "Welcome" ? "Cook Display Name" : t("enterPantry") === "पेंट्री सामग्री दर्ज करें" ? "रसोइया नाम" : "ಹೆಸರು"}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-11 border border-white/10 rounded-xl px-4 bg-white/5 text-sm font-semibold text-white focus:outline-none focus:ring-1 focus:ring-white/20"
              />
            </div>

            {/* Portions */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                {t("portionSize")} ({t("servings")})
              </label>
              <div className="flex h-11 border border-white/10 rounded-xl overflow-hidden bg-white/5">
                <button 
                  type="button"
                  onClick={() => setServings(Math.max(1, servings - 1))}
                  className="w-11 flex items-center justify-center font-bold text-slate-300 hover:bg-white/10 cursor-pointer text-lg"
                >
                  -
                </button>
                <div className="flex-1 flex items-center justify-center font-bold text-sm text-white">
                  {servings} {t("servings")}
                </div>
                <button 
                  type="button"
                  onClick={() => setServings(servings + 1)}
                  className="w-11 flex items-center justify-center font-bold text-slate-300 hover:bg-white/10 cursor-pointer text-lg"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Right Columns: Segmented controls for skill level */}
          <div className="lg:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              {t("skillLevel")}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { value: "Beginner", key: "beginner", desc: "Simple steps & basic tools", icon: "🍳" },
                { value: "Intermediate", key: "intermediate", desc: "Moderate skill & preps", icon: "🔥" },
                { value: "Master Chef", key: "masterChef", desc: "Professional techniques", icon: "👨‍🍳" },
              ].map((item) => {
                const isActive = skillLevel === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setSkillLevel(item.value as any)}
                    className={`p-3.5 h-24 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between relative overflow-hidden ${
                      isActive 
                        ? "bg-gradient-to-tr from-orange-500/10 to-amber-500/5 border-orange-500/50 text-white shadow-[0_0_15px_rgba(249,115,22,0.15)]" 
                        : "bg-white/5 border-white/10 text-slate-300 hover:border-white/15"
                    }`}
                  >
                    {isActive && (
                      <div className="absolute top-2 right-2 h-2 w-2 rounded-full bg-orange-500 animate-ping shadow-[0_0_8px_rgba(249,115,22,0.8)]" />
                    )}
                    <span className="text-xl shrink-0">{item.icon}</span>
                    <div>
                      <span className="font-extrabold text-[11px] tracking-wider uppercase block">{t(item.key)}</span>
                      <span className="text-[9px] text-slate-400 leading-none block font-medium mt-0.5">{item.desc}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Voice and speech parameters section */}
        <div className="bg-slate-900/40 border border-white/5 rounded-xl p-5 mb-8 space-y-6">
          <div className="flex items-center gap-2 border-b border-white/5 pb-2.5">
            <Volume2 className="h-4.5 w-4.5 text-orange-400" />
            <h3 className="text-sm font-bold text-white tracking-wide uppercase">
              {t("voiceSettingsHeader")}
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Speed Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-bold text-slate-300">
                <span>{t("speechSpeed")}</span>
                <span className="text-amber-400">{speechSpeed.toFixed(1)}x</span>
              </div>
              <input 
                type="range" 
                min="0.5" 
                max="2.0" 
                step="0.1"
                value={speechSpeed} 
                onChange={(e) => setSpeechSpeed(parseFloat(e.target.value))}
                className="w-full accent-orange-500"
              />
            </div>

            {/* Volume Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-bold text-slate-300">
                <span>{t("speechVolume")}</span>
                <span className="text-amber-400">{Math.round(speechVolume * 100)}%</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="1" 
                step="0.1"
                value={speechVolume} 
                onChange={(e) => setSpeechVolume(parseFloat(e.target.value))}
                className="w-full accent-orange-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            {/* Toggle Auto Read */}
            <label className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl p-3 cursor-pointer hover:bg-white/10 transition-colors">
              <input 
                type="checkbox" 
                checked={autoReadSteps}
                onChange={(e) => setAutoReadSteps(e.target.checked)}
                className="rounded border-white/10 text-orange-500 focus:ring-0 cursor-pointer h-4 w-4 bg-slate-900"
              />
              <div className="flex flex-col">
                <span className="text-xs font-bold text-white">{t("autoReadSteps")}</span>
              </div>
            </label>

            {/* Toggle Auto Detect Language */}
            <label className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl p-3 cursor-pointer hover:bg-white/10 transition-colors">
              <input 
                type="checkbox" 
                checked={autoDetectLang}
                onChange={(e) => setAutoDetectLang(e.target.checked)}
                className="rounded border-white/10 text-orange-500 focus:ring-0 cursor-pointer h-4 w-4 bg-slate-900"
              />
              <div className="flex flex-col">
                <span className="text-xs font-bold text-white">{t("autoDetectLang")}</span>
              </div>
            </label>

            {/* Voice Gender Preference */}
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t("voiceGender")}</span>
              <div className="flex rounded-lg overflow-hidden border border-white/10 bg-white/5 h-10 p-0.5">
                <button
                  type="button"
                  onClick={() => setVoiceGender("female")}
                  className={`flex-1 flex items-center justify-center text-xs font-bold rounded-md cursor-pointer transition-all ${
                    voiceGender === "female" ? "bg-orange-500 text-white font-extrabold" : "text-slate-400 hover:text-white"
                  }`}
                >
                  {t("female").split(" ")[0]}
                </button>
                <button
                  type="button"
                  onClick={() => setVoiceGender("male")}
                  className={`flex-1 flex items-center justify-center text-xs font-bold rounded-md cursor-pointer transition-all ${
                    voiceGender === "male" ? "bg-orange-500 text-white font-extrabold" : "text-slate-400 hover:text-white"
                  }`}
                >
                  {t("male").split(" ")[0]}
                </button>
              </div>
            </div>
          </div>
        </div>

        <hr className="border-white/10 mb-8" />

        <div className="space-y-8">
          {/* Dietary Lifestyles */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <Heart className="h-4 w-4 text-emerald-400" />
              {t("dietaryTags") || "Dietary Lifestyles & Preferences"}
            </h3>
            <div className="flex flex-wrap gap-2">
              {diets.map((tag) => {
                const isActive = dietaryTags.includes(tag);
                return (
                  <button
                    key={tag}
                    onClick={() => handleToggleDiet(tag)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      isActive 
                        ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400 shadow-sm font-bold" 
                        : "bg-white/5 border-white/10 text-slate-300 hover:border-white/10"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Strict Allergies */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 text-rose-400" />
                {language === "hi" ? "कठोर एलर्जी" : language === "kn" ? "ಅಲರ್ಜಿಗಳು" : language === "ta" ? "ஒவ்வாமை" : language === "te" ? "తీవ్రమైన అలెర్జీలు" : "Strict Allergies & Avoidances"}
              </h3>
            </div>

            {/* Quick Select Common */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Quick Toggle Common Allergens
              </span>
              <div className="flex flex-wrap gap-2">
                {commonAllergies.map((allergy) => {
                  const isActive = allergies.includes(allergy);
                  return (
                    <button
                      key={allergy}
                      onClick={() => handleToggleAllergy(allergy)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                        isActive 
                          ? "bg-rose-500/15 border-rose-500/30 text-rose-400 shadow-sm font-bold animate-pulse-slow" 
                          : "bg-white/5 border-white/10 text-slate-300 hover:border-white/10"
                      }`}
                    >
                      {allergy}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Allergy Input */}
            <div className="space-y-1.5 pt-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Add Custom Food Allergies or Avoidances
              </span>
              <div className="flex gap-2 max-w-md">
                <input
                  type="text"
                  value={customAllergyInput}
                  onChange={(e) => setCustomAllergyInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddCustomAllergy();
                    }
                  }}
                  placeholder="Type allergen and press Enter..."
                  className="flex-1 h-10 border border-white/10 rounded-xl px-4 bg-white/5 text-xs font-medium text-white focus:outline-none focus:ring-1 focus:ring-white/20"
                />
                <button
                  type="button"
                  onClick={handleAddCustomAllergy}
                  className="h-10 px-4 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 font-bold rounded-xl text-xs cursor-pointer transition-all flex items-center gap-1 shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </div>

            {/* Currently Avoiding Badges */}
            {allergies.length > 0 && (
              <div className="bg-slate-950/20 border border-white/5 rounded-xl p-3 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-400 block">
                  🛡️ Active Allergy Shield — These items will be completely excluded:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {allergies.map((allergy) => (
                    <span
                      key={allergy}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-500/10 border border-rose-500/25 px-2.5 py-1 text-xs font-bold text-rose-400"
                    >
                      <span>{allergy}</span>
                      <button 
                        type="button"
                        onClick={() => handleToggleAllergy(allergy)}
                        className="p-0.5 rounded-full hover:bg-rose-500/20 transition-colors cursor-pointer"
                        title={`Remove ${allergy}`}
                      >
                        <X className="h-3 w-3 text-rose-400 shrink-0" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Available Kitchen Tools */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-amber-400" />
              {t("availableEquipment")}
            </h3>
            <div className="flex flex-wrap gap-2">
              {commonEquipment.map((eq) => {
                const isActive = kitchenEquipment.includes(eq);
                return (
                  <button
                    key={eq}
                    onClick={() => handleToggleEquipment(eq)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      isActive 
                        ? "bg-amber-500/15 border-amber-500/30 text-amber-400 shadow-sm font-bold" 
                        : "bg-white/5 border-white/10 text-slate-300 hover:border-white/10"
                    }`}
                  >
                    {eq}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-white/10 flex justify-end">
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="h-11 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white px-6 font-bold tracking-tight shadow-lg shadow-orange-500/10 flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{t("savingProfile")}</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>{t("saveProfileBtn")}</span>
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
}

