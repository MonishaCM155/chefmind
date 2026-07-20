import React, { useState, useRef, useEffect } from "react";
import { ChefHat, Camera, Calendar, ClipboardList, BookOpen, User, ShieldAlert, Sparkles, MessageSquareHeart, Accessibility, ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { LANGUAGES, LanguageCode, getTranslation } from "../services/i18n";

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  profileName: string;
  onOpenFeedback: () => void;
  accessibilityEnabled: boolean;
  setAccessibilityEnabled: (val: boolean) => void;
  language: LanguageCode;
  onLanguageChange: (code: LanguageCode) => void;
}

export default function Navbar({ 
  activeTab, 
  setActiveTab, 
  profileName, 
  onOpenFeedback,
  accessibilityEnabled,
  setAccessibilityEnabled,
  language,
  onLanguageChange
}: NavbarProps) {
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setLangDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const navItems = [
    { id: "chef", labelKey: "chef", icon: ChefHat },
    { id: "vision", labelKey: "vision", icon: Camera },
    { id: "mealplan", labelKey: "mealplan", icon: Calendar },
    { id: "grocery", labelKey: "grocery", icon: ClipboardList },
    { id: "nutrition", labelKey: "nutrition", icon: Sparkles },
    { id: "kitchenbook", labelKey: "kitchenbook", icon: BookOpen },
    { id: "profile", labelKey: "profile", icon: User },
    { id: "admin", labelKey: "admin", icon: ShieldAlert },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-orange-500/10 bg-slate-950/70 backdrop-blur-xl relative">
      {/* Polished copper trim bar on top of the hood */}
      <div className="absolute top-0 left-0 w-full h-[2.5px] bg-gradient-to-r from-orange-500/80 via-amber-500 to-rose-600" />
      
      <div className="mx-auto flex max-w-7xl min-h-[5rem] lg:min-h-[5.5rem] py-4 items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <motion.button 
          onClick={() => setActiveTab("chef")}
          className="flex items-center gap-1.5 sm:gap-3 font-display text-lg sm:text-xl font-bold tracking-tight text-white cursor-pointer shrink-0"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <motion.div 
            className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-500 to-orange-600 text-slate-950 shadow-lg shadow-orange-500/20 relative overflow-hidden group"
            whileHover={{ rotate: 15 }}
            transition={{ type: "spring", stiffness: 300, damping: 15 }}
          >
            {/* Stove burner glow under logo */}
            <div className="absolute inset-0 bg-radial-gradient from-white/20 to-transparent animate-pulse" />
            <ChefHat className="h-5 w-5 sm:h-5.5 sm:w-5.5 text-slate-950 font-extrabold relative z-10" />
          </motion.div>
          <div className="flex flex-col text-left">
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-100 to-slate-300 font-extrabold tracking-wide uppercase text-xs sm:text-sm leading-none">
              Chef Mind
            </span>
            <span className="text-[8px] sm:text-[9px] font-bold text-amber-500 tracking-widest uppercase mt-0.5 sm:mt-1 font-mono hidden md:block lg:hidden xl:block">
              {getTranslation(language, "smartKitchenSuite")}
            </span>
          </div>
        </motion.button>

        {/* Navigation Items - Desktop (Styled as metallic counter drawers) */}
        <nav className="hidden md:flex items-center gap-0.5 lg:gap-1 bg-[#141824]/85 border border-white/5 rounded-2xl p-1 shadow-inner relative overflow-hidden shrink-0">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const localizedLabel = getTranslation(language, item.labelKey);
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center justify-center rounded-xl p-2.5 transition-all cursor-pointer relative overflow-visible ${
                  isActive
                    ? "text-white font-bold"
                    : "text-slate-400 hover:text-white hover:bg-white/[0.02]"
                }`}
                title={localizedLabel}
              >
                {isActive && (
                  <motion.div 
                    layoutId="activeTab"
                    className="absolute inset-0 bg-gradient-to-b from-white/[0.08] to-white/[0.01] border-t border-white/10 rounded-xl shadow-md"
                    transition={{ type: "spring", stiffness: 350, damping: 30 }}
                  />
                )}
                <span className="relative z-10 flex items-center justify-center">
                  <Icon className={`h-4.5 w-4.5 transition-colors duration-300 ${isActive ? "text-orange-400" : "text-slate-400"}`} />
                </span>
              </button>
            );
          })}
        </nav>

        {/* Right Corner Buttons */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Prominent switch for users with disabilities */}
          <motion.button
            onClick={() => {
              const nextVal = !accessibilityEnabled;
              setAccessibilityEnabled(nextVal);
              if ("speechSynthesis" in window) {
                window.speechSynthesis.cancel();
                const announce = nextVal 
                  ? "Inclusive Mode activated. Assistive visual contrast, text scaling, voice commands and screen readers are now active." 
                  : "Inclusive Mode deactivated. Resetting to standard application view.";
                const utterance = new SpeechSynthesisUtterance(announce);
                window.speechSynthesis.speak(utterance);
              }
            }}
            id="navbar-inclusive-mode-btn"
            title="Toggle Accessibility Assistant for Users with Disabilities (Alt+A)"
            className={`flex h-10 items-center gap-1.5 sm:gap-2 rounded-xl border px-2 sm:px-3 text-xs font-bold transition-all cursor-pointer ${
              accessibilityEnabled
                ? "bg-teal-500 border-teal-400 text-slate-950 shadow-lg shadow-teal-500/20 hover:bg-teal-400 animate-pulse"
                : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
            }`}
            aria-pressed={accessibilityEnabled}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
          >
            <Accessibility className={`h-4.5 w-4.5 ${accessibilityEnabled ? "text-slate-950 font-black" : "text-slate-400"}`} />
            <span className="flex items-center gap-1">
              <span className="hidden xl:inline">Inclusive Mode:</span>
              <span className="hidden lg:inline xl:hidden">Inclusive:</span>
              <span>{accessibilityEnabled ? "ON" : "OFF"}</span>
            </span>
          </motion.button>

          {/* Dynamic Language Selector Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setLangDropdownOpen(!langDropdownOpen)}
              className="flex h-10 items-center gap-1.5 sm:gap-2 rounded-xl border border-white/10 bg-white/5 px-2.5 sm:px-3.5 text-xs font-bold text-slate-300 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
              title="Select Application Language"
            >
              <span className="text-sm">{LANGUAGES.find(l => l.code === language)?.flag}</span>
              <span className="hidden sm:inline font-bold">{LANGUAGES.find(l => l.code === language)?.nativeName}</span>
              <span className="sm:hidden uppercase font-bold">{language}</span>
              <ChevronDown className={`h-3 w-3 text-slate-400 transition-transform duration-300 ${langDropdownOpen ? "rotate-180" : ""}`} />
            </button>

            <AnimatePresence>
              {langDropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 5 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 mt-1.5 w-44 bg-slate-950/95 border border-white/10 rounded-xl shadow-2xl z-50 p-1 text-left backdrop-blur-xl"
                >
                  <div className="px-2 py-1 text-[9px] font-bold text-slate-400 uppercase tracking-wider border-b border-white/5 mb-1">
                    Select Language
                  </div>
                  {LANGUAGES.map((langOpt) => {
                    const isSelected = langOpt.code === language;
                    return (
                      <button
                        key={langOpt.code}
                        onClick={() => {
                          onLanguageChange(langOpt.code as LanguageCode);
                          setLangDropdownOpen(false);
                        }}
                        className={`w-full text-left px-2 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? "bg-amber-500/10 text-amber-400 font-bold"
                            : "text-slate-300 hover:text-white hover:bg-white/5"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span className="text-sm">{langOpt.flag}</span>
                          <span>{langOpt.nativeName}</span>
                        </span>
                        {isSelected && (
                          <div className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                        )}
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          
          <div className="flex items-center gap-1.5 sm:gap-2 rounded-xl bg-white/5 py-2 px-2.5 sm:px-3 border border-white/10">
            <div className="h-6 w-6 rounded-full bg-slate-800 flex items-center justify-center text-xs font-bold text-orange-400 border border-white/15">
              {profileName.charAt(0).toUpperCase()}
            </div>
            <span className="hidden lg:inline text-xs font-semibold text-slate-300 max-w-[100px] truncate">
              {profileName}
            </span>
          </div>
        </div>
      </div>

      {/* Navigation Bar for Mobile (Bottom persistent navigation tabs for accessibility) */}
      <div className="md:hidden border-t border-white/10 bg-slate-950/80 backdrop-blur-md px-2 py-1.5 flex justify-around items-center">
        {navItems.slice(0, 6).map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const localizedLabel = getTranslation(language, item.labelKey);
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className="flex flex-col items-center gap-1 rounded-sm px-2 py-1 text-[10px] font-medium transition-colors cursor-pointer"
            >
              <Icon className={`h-4 w-4 ${isActive ? "text-orange-400" : "text-slate-400"}`} />
              <span className={isActive ? "text-white font-bold" : "text-slate-400"}>
                {localizedLabel.split(" ")[0]}
              </span>
            </button>
          );
        })}
      </div>
    </header>
  );
}
