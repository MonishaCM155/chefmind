import React, { useState, useEffect, useRef } from "react";
import { 
  Accessibility, Mic, MicOff, Volume2, VolumeX, Eye, Type, Keyboard, 
  X, Info, CheckCircle, AlertCircle, Sparkles, Image, Maximize2 
} from "lucide-react";
import { Recipe } from "../types";

interface AccessibilityCentreProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  pantryInput: string;
  setPantryInput: (val: string) => void;
  pantryIngredients: string[];
  setPantryIngredients: React.Dispatch<React.SetStateAction<string[]>>;
  onGenerateRecipe: () => void;
  savedRecipes: Recipe[];
  activeRecipe: Recipe | null;
  setActiveRecipe: (r: Recipe | null) => void;
  cookingRecipe: Recipe | null;
  setCookingRecipe: (r: Recipe | null) => void;
  tutorRecipe: Recipe | null;
  setTutorRecipe: (r: Recipe | null) => void;
  tutorActive: boolean;
  setTutorActive: (act: boolean) => void;
  onAddShoppingIngredients?: (recipe: Recipe) => void;
  accessibilityEnabled: boolean;
  setAccessibilityEnabled: (val: boolean) => void;
}

export default function AccessibilityCentre({
  activeTab,
  setActiveTab,
  pantryInput,
  setPantryInput,
  pantryIngredients,
  setPantryIngredients,
  onGenerateRecipe,
  savedRecipes,
  activeRecipe,
  setActiveRecipe,
  cookingRecipe,
  setCookingRecipe,
  tutorRecipe,
  setTutorRecipe,
  tutorActive,
  setTutorActive,
  onAddShoppingIngredients,
  accessibilityEnabled,
  setAccessibilityEnabled
}: AccessibilityCentreProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceCommandText, setVoiceCommandText] = useState("");
  const [executedCommand, setExecutedCommand] = useState<string | null>(null);
  const [textScale, setTextScale] = useState<"normal" | "large" | "xlarge">("normal");
  const [highContrast, setHighContrast] = useState(false);
  const [autoNarrate, setAutoNarrate] = useState(false);
  const [highlightImages, setHighlightImages] = useState(true);
  const [subtitleText, setSubtitleText] = useState<string | null>(null);
  const [subtitleTimer, setSubtitleTimer] = useState<any>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Expanded flagship accessibility controls state
  const [colorblindFilter, setColorblindFilter] = useState<"none" | "protanopia" | "deuteranopia" | "tritanopia" | "grayscale">("none");
  const [dyslexicFont, setDyslexicFont] = useState(false);
  const [visualFlashEnabled, setVisualFlashEnabled] = useState(true);
  const [triggerFlash, setTriggerFlash] = useState(false);
  const [simplificationMode, setSimplificationMode] = useState(false);
  const [focusHighlight, setFocusHighlight] = useState(false);
  const [motorAssistActive, setMotorAssistActive] = useState(false);

  const recognitionRef = useRef<any>(null);
  const speechTimeoutRef = useRef<any>(null);

  // Keyboard Shortcuts: Alt + V (Voice Input), Alt + A (Accessibility Panel), Alt + S (Stop Speech), Alt + H (Toggle Contrast)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === "a") {
        e.preventDefault();
        const nextVal = !accessibilityEnabled;
        setAccessibilityEnabled(nextVal);
        setIsOpen(nextVal);
        if ("speechSynthesis" in window) {
          window.speechSynthesis.cancel();
          const msg = nextVal 
            ? "Inclusive accessibility mode activated. Accessibility Panel opened." 
            : "Inclusive accessibility mode deactivated.";
          const utterance = new SpeechSynthesisUtterance(msg);
          window.speechSynthesis.speak(utterance);
        }
        return;
      }

      if (!accessibilityEnabled) return;

      if (e.altKey && e.key.toLowerCase() === "v") {
        e.preventDefault();
        toggleVoiceListening();
      } else if (e.altKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        stopSpeech();
        speak("Speech narration stopped");
      } else if (e.altKey && e.key.toLowerCase() === "h") {
        e.preventDefault();
        setHighContrast(prev => !prev);
        speak(`High Contrast ${!highContrast ? "activated" : "deactivated"}`);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [highContrast, accessibilityEnabled]);

  // Handle Text Sizing global variables
  useEffect(() => {
    const root = document.documentElement;
    if (!accessibilityEnabled) {
      root.style.setProperty("--global-text-scale", "100%");
      root.classList.remove("text-large", "text-xlarge");
      return;
    }
    if (textScale === "normal") {
      root.style.setProperty("--global-text-scale", "100%");
      root.classList.remove("text-large", "text-xlarge");
    } else if (textScale === "large") {
      root.style.setProperty("--global-text-scale", "115%");
      root.classList.add("text-large");
      root.classList.remove("text-xlarge");
    } else if (textScale === "xlarge") {
      root.style.setProperty("--global-text-scale", "130%");
      root.classList.add("text-xlarge");
      root.classList.remove("text-large");
    }
  }, [textScale, accessibilityEnabled]);

  // Handle High Contrast mode toggling
  useEffect(() => {
    const body = document.body;
    if (accessibilityEnabled && highContrast) {
      body.classList.add("high-contrast-mode");
    } else {
      body.classList.remove("high-contrast-mode");
    }
  }, [highContrast, accessibilityEnabled]);

  // Handle Colorblind Filters
  useEffect(() => {
    const body = document.body;
    body.classList.remove("filter-protanopia", "filter-deuteranopia", "filter-tritanopia", "filter-grayscale");
    if (accessibilityEnabled && colorblindFilter !== "none") {
      body.classList.add(`filter-${colorblindFilter}`);
    }
  }, [colorblindFilter, accessibilityEnabled]);

  // Handle Dyslexic Friendly Font
  useEffect(() => {
    const body = document.body;
    if (accessibilityEnabled && dyslexicFont) {
      body.classList.add("dyslexic-font");
    } else {
      body.classList.remove("dyslexic-font");
    }
  }, [dyslexicFont, accessibilityEnabled]);

  // Handle Cognitive Simplification Mode
  useEffect(() => {
    const body = document.body;
    if (accessibilityEnabled && simplificationMode) {
      body.classList.add("cognitive-simplified");
    } else {
      body.classList.remove("cognitive-simplified");
    }
  }, [simplificationMode, accessibilityEnabled]);

  // Handle Focus Highlight Mode
  useEffect(() => {
    const body = document.body;
    if (accessibilityEnabled && focusHighlight) {
      body.classList.add("focus-highlight-active");
    } else {
      body.classList.remove("focus-highlight-active");
    }
  }, [focusHighlight, accessibilityEnabled]);

  // Handle Visual Haptic Flash Trigger
  useEffect(() => {
    if (executedCommand && visualFlashEnabled) {
      setTriggerFlash(true);
      const timer = setTimeout(() => {
        setTriggerFlash(false);
      }, 750);
      return () => clearTimeout(timer);
    }
  }, [executedCommand, visualFlashEnabled]);

  // Screen Reader Speech Synthesis wrapper
  const speak = (text: string) => {
    if (!accessibilityEnabled) return;
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const cleanText = text.replace(/[*#_~`\-+]/g, " ").trim();
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.rate = 1.05;
      utterance.pitch = 1.0;
      
      // Update subtitles visually for Deaf and Hard of Hearing users
      setSubtitleText(cleanText);
      if (subtitleTimer) clearTimeout(subtitleTimer);
      const timer = setTimeout(() => {
        setSubtitleText(null);
      }, Math.max(3000, cleanText.length * 75));
      setSubtitleTimer(timer);

      window.speechSynthesis.speak(utterance);
    }
  };

  const stopSpeech = () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSubtitleText(null);
  };

  // Speak on screen changes
  useEffect(() => {
    if (autoNarrate) {
      const tabNames: Record<string, string> = {
        chef: "AI Chef Generator view",
        cookbook: "Your saved recipes cookbook view",
        mealplan: "Your dynamic weekly meal plans view",
        nutrition: "Intelligent nutrition audit report view",
        profile: "Your personalized culinary settings profile view",
        admin: "Administrator usage metrics dashboard"
      };
      speak(`Now displaying ${tabNames[activeTab] || activeTab}`);
    }
  }, [activeTab]);

  // Speak when recipe is loaded/opened
  useEffect(() => {
    if (activeRecipe) {
      const msg = `Recipe loaded: ${activeRecipe.name}. ${activeRecipe.description}. Ready for hands-free cooking narration.`;
      speak(msg);
    }
  }, [activeRecipe]);

  // Speech Recognition Command engine
  useEffect(() => {
    if (!accessibilityEnabled) {
      setIsListening(false);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {}
        recognitionRef.current = null;
      }
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const rec = new SpeechRecognition();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = "en-US";

    rec.onstart = () => {
      setIsListening(true);
      setExecutedCommand(null);
      setErrorMessage(null);
      speak("Listening for culinary voice commands");
    };

    rec.onend = () => {
      setIsListening(false);
    };

    rec.onerror = (e: any) => {
      console.warn("Speech Recognition Error:", e);
      if (e.error === "no-speech") {
        setErrorMessage("No voice detected. Please speak clearly.");
      } else if (e.error === "not-allowed") {
        setErrorMessage("Microphone permissions denied.");
      } else {
        setErrorMessage("Voice commands could not be processed.");
      }
      setIsListening(false);
    };

    rec.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript.toLowerCase().trim();
      setVoiceCommandText(transcript);

      if (event.results[0].isFinal) {
        processVoiceCommand(transcript);
      }
    };

    recognitionRef.current = rec;

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (err) {}
      }
    };
  }, [accessibilityEnabled]);

  const toggleVoiceListening = () => {
    if (!recognitionRef.current) {
      speak("Voice commands are not supported in your browser. Please try Chrome.");
      return;
    }

    if (isListening) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    } else {
      try {
        setVoiceCommandText("");
        recognitionRef.current.start();
      } catch (e) {
        console.error("Could not start speech recognition", e);
      }
    }
  };

  // High quality Command parser
  const processVoiceCommand = (command: string) => {
    // Navigation command check
    if (command.includes("show chef") || command.includes("go to chef") || command.includes("open chef")) {
      setActiveTab("chef");
      setExecutedCommand("Switched to Chef tab");
      speak("Showing Chef Generator");
    } else if (command.includes("cookbook") || command.includes("saved") || command.includes("show cookbook")) {
      setActiveTab("cookbook");
      setExecutedCommand("Switched to Cookbook");
      speak("Showing Cook Book with saved recipes");
    } else if (command.includes("meal plan") || command.includes("show meal plan") || command.includes("open weekly")) {
      setActiveTab("mealplan");
      setExecutedCommand("Switched to Weekly Meal Plan");
      speak("Showing weekly nutritional meal plans");
    } else if (command.includes("nutrition") || command.includes("show nutrition") || command.includes("open audit")) {
      setActiveTab("nutrition");
      setExecutedCommand("Switched to Nutrition");
      speak("Showing Nutrition Audit analysis");
    } else if (command.includes("profile") || command.includes("settings") || command.includes("open profile")) {
      setActiveTab("profile");
      setExecutedCommand("Switched to Profile");
      speak("Showing User Profile Settings");
    } else if (command.includes("admin") || command.includes("metrics") || command.includes("show metrics")) {
      setActiveTab("admin");
      setExecutedCommand("Switched to Admin Dashboard");
      speak("Showing Admin Metrics Dashboard");
    }
    
    // Pantry command checks
    else if (command.startsWith("add pantry") || command.startsWith("add ingredient")) {
      const ing = command.replace("add pantry", "").replace("add ingredient", "").trim();
      if (ing) {
        setPantryIngredients(prev => {
          if (!prev.includes(ing)) {
            const updated = [...prev, ing];
            speak(`Added ${ing} to pantry list`);
            return updated;
          }
          speak(`${ing} is already in the list`);
          return prev;
        });
        setExecutedCommand(`Added pantry: ${ing}`);
      }
    } else if (command.includes("clear pantry") || command.includes("reset pantry")) {
      setPantryIngredients([]);
      speak("Pantry list cleared");
      setExecutedCommand("Pantry Cleared");
    }
    
    // Generation trigger
    else if (command.includes("generate recipe") || command.includes("create recipe") || command.includes("make recipe") || command.includes("find recipe")) {
      setExecutedCommand("Triggering Recipe Generator");
      speak("Synthesizing recipe using AI Chef Minds");
      onGenerateRecipe();
    }

    // Tutor chat trigger
    else if (command.includes("open tutor") || command.includes("open chat") || command.includes("open tutor chat")) {
      setTutorActive(true);
      setExecutedCommand("Opened Tutor Chat");
      speak("Opened Culinary Tutor chatbot");
    } else if (command.includes("close tutor") || command.includes("close chat")) {
      setTutorActive(false);
      setExecutedCommand("Closed Tutor Chat");
      speak("Closed Culinary Tutor chatbot");
    }

    // Cooking Guides
    else if (command.includes("start cooking") || command.includes("launch guide") || command.includes("play guide")) {
      if (activeRecipe) {
        setCookingRecipe(activeRecipe);
        setExecutedCommand(`Started cooking guide for ${activeRecipe.name}`);
        speak(`Launching narrated hands-free cooking guide for ${activeRecipe.name}`);
      } else {
        speak("Please generate or open a recipe first before starting the guide.");
      }
    } else if (command.includes("stop cooking") || command.includes("close guide")) {
      setCookingRecipe(null);
      setExecutedCommand("Closed cooking guide");
      speak("Closed narrated cooking guide");
    }

    // Visual contrast settings
    else if (command.includes("high contrast") || command.includes("toggle contrast")) {
      setHighContrast(prev => !prev);
      setExecutedCommand("Contrast Toggled");
      speak(`High Contrast Mode ${!highContrast ? "enabled" : "disabled"}`);
    } else if (command.includes("highlight images") || command.includes("pulse images")) {
      setHighlightImages(prev => !prev);
      setExecutedCommand("Image highlight toggled");
      speak(`Image pulsing highlights ${!highlightImages ? "enabled" : "disabled"}`);
    }

    // General narration and help
    else if (command.includes("read screen") || command.includes("where am i")) {
      const tabNames: Record<string, string> = {
        chef: "AI Chef Generator view where you input ingredients to synthesize recipes",
        cookbook: "Cook Book displaying saved gourmet items",
        mealplan: "Weekly interactive nutritious plan",
        nutrition: "Full scale calorie audit charts",
        profile: "Dietary restrictions, allergies and preferences",
        admin: "Interactive developer monitoring tools"
      };
      const activeText = tabNames[activeTab] || activeTab;
      speak(`You are currently on the ${activeText}. ${activeRecipe ? "Active recipe is " + activeRecipe.name : "No active recipe is open."}`);
      setExecutedCommand("Audited active window");
    } else if (command.includes("help") || command.includes("voice helper") || command.includes("how to use")) {
      speak("Available commands: Open Cookbook, Open Chef, Clear Pantry, Add Ingredient, Generate Recipe, Open Tutor, Start Cooking, High Contrast, and Read Screen.");
      setExecutedCommand("Voiced command directories");
    } else {
      setErrorMessage(`Command "${command}" unrecognized. Say "Help" for options.`);
      speak("Voice query not recognized as standard command.");
    }
  };

  if (!accessibilityEnabled) return null;

  return (
    <>
      {/* Dynamic Subtitle overlay for visual sign assistance (Deaf and Hard of Hearing) */}
      {subtitleText && (
        <div 
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[90%] md:max-w-2xl bg-black/95 text-yellow-300 font-sans text-lg md:text-xl px-6 py-4.5 rounded-2xl border-2 border-yellow-400 shadow-2xl text-center font-bold tracking-wide transition-all scale-105 backdrop-blur-md flex items-center gap-3.5"
          id="visual-subtitles-bar"
        >
          <Volume2 className="h-6 w-6 text-yellow-400 animate-bounce shrink-0" />
          <span>{subtitleText}</span>
        </div>
      )}

      {/* Pulsing Visual Signaling for Deaf users when timer or status changes */}
      {triggerFlash && (
        <div className="fixed inset-0 border-[8px] border-emerald-500 pointer-events-none z-50 animate-pulse" />
      )}

      {executedCommand && (
        <div className="fixed top-20 right-6 z-50 bg-green-500 text-white font-display font-black text-xs uppercase px-4 py-2.5 rounded-xl border border-green-400 shadow-xl flex items-center gap-2 animate-bounce">
          <CheckCircle className="h-4 w-4" />
          <span>Voice Success: {executedCommand}</span>
        </div>
      )}

      {/* Floating Interactive Accessibility Widget launcher */}
      <button
        onClick={() => {
          setIsOpen(true);
          speak("Opened Inclusive Accessibility Center. Press Escape or click cross to close.");
        }}
        className="fixed bottom-6 right-6 z-40 bg-gradient-to-r from-teal-500 via-emerald-500 to-cyan-500 text-white font-extrabold h-14 w-14 md:h-16 md:w-16 rounded-full shadow-2xl flex items-center justify-center cursor-pointer hover:scale-105 transition-all border-4 border-white/20 group hover:rotate-12"
        id="btn-accessibility-launcher"
        title="Open Voice Assistance & Accessibility Settings (Alt+A)"
        aria-label="Inclusive Accessibility Centre"
      >
        <Accessibility className="h-7 w-7 md:h-8 md:w-8 group-hover:animate-pulse" />
      </button>

      {/* Accessibility Suite Control Drawer */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4"
          id="accessibility-drawer"
          role="dialog"
          aria-labelledby="accessibility-title"
        >
          <div className="bg-slate-900 border-2 border-teal-500/50 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden relative animate-fade-in-up">
            
            {/* Header */}
            <div className="bg-gradient-to-r from-slate-900 to-slate-950 px-6 py-5 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center border border-teal-500/30">
                  <Accessibility className="h-5 w-5" />
                </div>
                <div>
                  <h2 id="accessibility-title" className="font-display font-bold text-white leading-tight text-lg">
                    Inclusive Voice & Accessibility Center
                  </h2>
                  <p className="text-[11px] font-semibold text-slate-400">
                    Empowering Deaf, Blind, and Motor Disability users
                  </p>
                </div>
              </div>
              <button 
                onClick={() => {
                  setIsOpen(false);
                  stopSpeech();
                }}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer"
                aria-label="Close Accessibility Panel"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Inner controls */}
            <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
              
              {/* Hands-Free Voice Assistant Microphone */}
              <div className="p-5.5 rounded-2xl bg-teal-500/5 border border-teal-500/20 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-white flex items-center gap-1.5">
                    <Mic className="h-4 w-4 text-teal-400" />
                    Hands-Free Voice Command Mode
                  </span>
                  <span className="text-[10px] bg-teal-500/20 text-teal-300 px-2 py-0.5 rounded-full font-black uppercase tracking-wider">
                    Chrome STT
                  </span>
                </div>

                <div className="flex items-center gap-4">
                  <button
                    onClick={toggleVoiceListening}
                    className={`h-16 w-16 rounded-2xl flex items-center justify-center shadow-xl transition-all border cursor-pointer shrink-0 ${
                      isListening 
                        ? "bg-red-500 text-white border-red-400 animate-pulse scale-105" 
                        : "bg-teal-500 text-slate-950 hover:bg-teal-400 border-teal-300"
                    }`}
                    title={isListening ? "Listening... Speak now" : "Activate mic listener"}
                  >
                    {isListening ? (
                      <Mic className="h-7 w-7 text-white animate-bounce" />
                    ) : (
                      <MicOff className="h-7 w-7" />
                    )}
                  </button>

                  <div className="flex-1 space-y-1">
                    <p className="text-xs font-bold text-slate-300">
                      {isListening ? "Listening to query..." : "Voice listener inactive"}
                    </p>
                    <p className="text-[11px] font-medium text-slate-400 leading-relaxed italic">
                      {voiceCommandText ? `"${voiceCommandText}"` : "Try saying: 'Open cookbook', 'Generate recipe', 'Toggle high contrast'"}
                    </p>
                  </div>
                </div>

                {errorMessage && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400 flex items-center gap-2 font-semibold">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}
              </div>

              {/* FLAGSHIP SUITE CATEGORIES */}

              {/* SECTION 1: VISION SUPPORT */}
              <div className="space-y-4 pt-4 border-t border-white/5">
                <h3 className="text-xs font-black tracking-wider uppercase text-teal-400 flex items-center gap-1.5">
                  <Eye className="h-4 w-4" />
                  1. Vision Support (Low Vision & Colorblind)
                </h3>
                
                <div className="space-y-3">
                  {/* Text scale magnification */}
                  <div className="flex items-center justify-between p-3.5 bg-slate-950/40 border border-white/5 rounded-xl">
                    <div>
                      <p className="text-xs font-bold text-white">Magnify Text Sizing</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Scale body font size dynamically</p>
                    </div>
                    <div className="flex gap-1.5">
                      {(["normal", "large", "xlarge"] as const).map((scale) => (
                        <button
                          key={scale}
                          onClick={() => {
                            setTextScale(scale);
                            speak(`Text scale configured to ${scale}`);
                          }}
                          className={`px-3 py-1.5 text-[10px] font-black uppercase rounded-lg cursor-pointer transition-all ${
                            textScale === scale 
                              ? "bg-teal-500 text-slate-950 font-extrabold" 
                              : "bg-white/5 hover:bg-white/10 text-slate-300"
                          }`}
                        >
                          {scale === "normal" ? "Standard" : scale === "large" ? "115%" : "130%"}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Dyslexic Friendly Font */}
                  <div className="flex items-center justify-between p-3.5 bg-slate-950/40 border border-white/5 rounded-xl">
                    <div>
                      <p className="text-xs font-bold text-white">High Legibility Font</p>
                      <p className="text-[10px] text-slate-400 mt-0.5 font-medium">Applies Dyslexia-friendly spacing and letter shapes</p>
                    </div>
                    <button
                      onClick={() => {
                        const val = !dyslexicFont;
                        setDyslexicFont(val);
                        speak(`Dyslexia friendly font family ${val ? "enabled" : "disabled"}`);
                      }}
                      className={`h-8 px-4 text-[10px] font-black uppercase rounded-lg cursor-pointer transition-all ${
                        dyslexicFont 
                          ? "bg-teal-500 text-slate-950 font-extrabold" 
                          : "bg-white/5 hover:bg-white/10 text-slate-300"
                      }`}
                    >
                      {dyslexicFont ? "Active" : "Disabled"}
                    </button>
                  </div>

                  {/* Colorblind Filters matrix */}
                  <div className="flex items-center justify-between p-3.5 bg-slate-950/40 border border-white/5 rounded-xl">
                    <div>
                      <p className="text-xs font-bold text-white">Colorblind Display Filter</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Injects custom color correction matrix filters</p>
                    </div>
                    <select
                      value={colorblindFilter}
                      onChange={(e) => {
                        const val = e.target.value as any;
                        setColorblindFilter(val);
                        speak(`Color filter set to ${val === "none" ? "standard colors" : val}`);
                      }}
                      className="h-8 rounded-lg bg-slate-900 border border-white/10 text-[10px] font-bold text-teal-400 px-2.5 focus:outline-none"
                    >
                      <option value="none">Standard Colors</option>
                      <option value="protanopia">Protanopia (Red-blind)</option>
                      <option value="deuteranopia">Deuteranopia (Green-blind)</option>
                      <option value="tritanopia">Tritanopia (Blue-blind)</option>
                      <option value="grayscale">Grayscale / Monochrome</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {/* Contrast mode */}
                    <button
                      onClick={() => {
                        const newHC = !highContrast;
                        setHighContrast(newHC);
                        speak(`High contrast mode ${newHC ? "activated" : "deactivated"}`);
                      }}
                      className={`p-3 rounded-xl border flex items-center gap-3 transition-all cursor-pointer ${
                        highContrast 
                          ? "bg-yellow-500/15 border-yellow-500 text-yellow-400 font-bold" 
                          : "bg-white/5 border-white/5 hover:border-white/10 text-slate-300"
                      }`}
                    >
                      <Eye className="h-4 w-4 shrink-0 text-yellow-400" />
                      <div className="text-left">
                        <p className="text-xs font-bold">Contrast Mode</p>
                        <p className="text-[9px] text-slate-400 leading-none mt-0.5">High legibility frames</p>
                      </div>
                    </button>

                    {/* Image pulsing glows */}
                    <button
                      onClick={() => {
                        const pulse = !highlightImages;
                        setHighlightImages(pulse);
                        speak(`Food photograph highlighting ${pulse ? "activated" : "deactivated"}`);
                      }}
                      className={`p-3 rounded-xl border flex items-center gap-3 transition-all cursor-pointer ${
                        highlightImages 
                          ? "bg-emerald-500/15 border-emerald-500 text-emerald-400 font-bold" 
                          : "bg-white/5 border-white/5 hover:border-white/10 text-slate-300"
                      }`}
                    >
                      <Image className="h-4 w-4 shrink-0 text-emerald-400" />
                      <div className="text-left">
                        <p className="text-xs font-bold">Pulse Images</p>
                        <p className="text-[9px] text-slate-400 leading-none mt-0.5">Luminous borders</p>
                      </div>
                    </button>
                  </div>
                </div>
              </div>

              {/* SECTION 2: HEARING SUPPORT */}
              <div className="space-y-4 pt-4 border-t border-white/5">
                <h3 className="text-xs font-black tracking-wider uppercase text-teal-400 flex items-center gap-1.5">
                  <Volume2 className="h-4 w-4" />
                  2. Hearing Support (Deaf & HOH)
                </h3>

                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    {/* Auto Narrate */}
                    <button
                      onClick={() => {
                        const mode = !autoNarrate;
                        setAutoNarrate(mode);
                        if (mode) speak("Auto screen narration is now enabled. We will read your page shifts aloud.");
                        else stopSpeech();
                      }}
                      className={`p-3.5 rounded-xl border flex flex-col items-center gap-2 text-center transition-all cursor-pointer ${
                        autoNarrate 
                          ? "bg-teal-500/15 border-teal-500 text-teal-400 font-bold" 
                          : "bg-white/5 border-white/5 hover:border-white/10 text-slate-300"
                      }`}
                    >
                      <Volume2 className="h-5 w-5 text-teal-400" />
                      <div className="text-left w-full">
                        <p className="text-xs font-bold">Screen Narrator</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">Read tab changes aloud</p>
                      </div>
                    </button>

                    {/* Visual Flash Alerts Toggle */}
                    <button
                      onClick={() => {
                        const val = !visualFlashEnabled;
                        setVisualFlashEnabled(val);
                        speak(`Visual haptic flash alerts ${val ? "enabled" : "disabled"}`);
                      }}
                      className={`p-3.5 rounded-xl border flex flex-col items-center gap-2 text-center transition-all cursor-pointer ${
                        visualFlashEnabled 
                          ? "bg-teal-500/15 border-teal-500 text-teal-400 font-bold" 
                          : "bg-white/5 border-white/5 hover:border-white/10 text-slate-300"
                      }`}
                    >
                      <Sparkles className="h-5 w-5 text-yellow-400" />
                      <div className="text-left w-full">
                        <p className="text-xs font-bold">Haptic Flash Alert</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">Flashes screen borders</p>
                      </div>
                    </button>
                  </div>

                  <button
                    onClick={() => speak(`Currently showing ${activeTab} view. Pantry ingredients include: ${pantryIngredients.join(", ") || "None specified"}.`)}
                    className="w-full h-11 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200 hover:text-white transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Volume2 className="h-4 w-4 text-teal-400" />
                    <span>Audit & Read Entire Screen Content Now</span>
                  </button>
                </div>
              </div>

              {/* SECTION 3: MOTOR & PHYSICAL ASSIST */}
              <div className="space-y-4 pt-4 border-t border-white/5">
                <h3 className="text-xs font-black tracking-wider uppercase text-teal-400 flex items-center gap-1.5">
                  <Keyboard className="h-4 w-4" />
                  3. Motor Assist (Physical & Keyboard Navigation)
                </h3>

                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3.5 bg-slate-950/40 border border-white/5 rounded-xl">
                    <div>
                      <p className="text-xs font-bold text-white">Visual Focus Indicator Guide</p>
                      <p className="text-[10px] text-slate-400 mt-0.5 font-medium">Forces clear glowing borders on active keyboard-focused buttons</p>
                    </div>
                    <button
                      onClick={() => {
                        const val = !motorAssistActive;
                        setMotorAssistActive(val);
                        speak(`Keyboard focus glowing guides ${val ? "activated" : "deactivated"}`);
                      }}
                      className={`h-8 px-4 text-[10px] font-black uppercase rounded-lg cursor-pointer transition-all ${
                        motorAssistActive 
                          ? "bg-teal-500 text-slate-950 font-extrabold" 
                          : "bg-white/5 hover:bg-white/10 text-slate-300"
                      }`}
                    >
                      {motorAssistActive ? "Active" : "Disabled"}
                    </button>
                  </div>
                </div>
              </div>

              {/* SECTION 4: COGNITIVE SUPPORT */}
              <div className="space-y-4 pt-4 border-t border-white/5">
                <h3 className="text-xs font-black tracking-wider uppercase text-teal-400 flex items-center gap-1.5">
                  <Maximize2 className="h-4 w-4" />
                  4. Cognitive Support (ADHD & ADHD Focus)
                </h3>

                <div className="space-y-3">
                  {/* Simplification mode */}
                  <div className="flex items-center justify-between p-3.5 bg-slate-950/40 border border-white/5 rounded-xl">
                    <div>
                      <p className="text-xs font-bold text-white">Cognitive Simplification Mode</p>
                      <p className="text-[10px] text-slate-400 mt-0.5 font-medium">Removes background decorative elements & transitions to reduce ADHD fatigue</p>
                    </div>
                    <button
                      onClick={() => {
                        const val = !simplificationMode;
                        setSimplificationMode(val);
                        speak(`Cognitive simplification mode ${val ? "enabled" : "disabled"}`);
                      }}
                      className={`h-8 px-4 text-[10px] font-black uppercase rounded-lg cursor-pointer transition-all ${
                        simplificationMode 
                          ? "bg-teal-500 text-slate-950 font-extrabold" 
                          : "bg-white/5 hover:bg-white/10 text-slate-300"
                      }`}
                    >
                      {simplificationMode ? "Active" : "Disabled"}
                    </button>
                  </div>

                  {/* Focus Dim Highlight mode */}
                  <div className="flex items-center justify-between p-3.5 bg-slate-950/40 border border-white/5 rounded-xl">
                    <div>
                      <p className="text-xs font-bold text-white">ADHD Focus Highlight Shield</p>
                      <p className="text-[10px] text-slate-400 mt-0.5 font-medium">Adds high-contrast visual guides on active cooking tasks and lists</p>
                    </div>
                    <button
                      onClick={() => {
                        const val = !focusHighlight;
                        setFocusHighlight(val);
                        speak(`ADHD focus highlight guidelines ${val ? "enabled" : "disabled"}`);
                      }}
                      className={`h-8 px-4 text-[10px] font-black uppercase rounded-lg cursor-pointer transition-all ${
                        focusHighlight 
                          ? "bg-teal-500 text-slate-950 font-extrabold" 
                          : "bg-white/5 hover:bg-white/10 text-slate-300"
                      }`}
                    >
                      {focusHighlight ? "Active" : "Disabled"}
                    </button>
                  </div>
                </div>
              </div>

              {/* Keyboard Shortcuts Cheat Sheet */}
              <div className="space-y-3 p-4 rounded-xl bg-white/5 border border-white/5">
                <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Keyboard className="h-4 w-4 text-teal-400" />
                  Voice & Action Hotkeys
                </span>
                <div className="grid grid-cols-2 gap-2 text-[10px] font-medium text-slate-400">
                  <div className="flex items-center justify-between p-1.5 bg-slate-950/40 rounded-lg">
                    <span>Open Panel:</span>
                    <kbd className="bg-white/10 text-white font-mono px-1 rounded font-bold">Alt + A</kbd>
                  </div>
                  <div className="flex items-center justify-between p-1.5 bg-slate-950/40 rounded-lg">
                    <span>Voice Command:</span>
                    <kbd className="bg-white/10 text-white font-mono px-1 rounded font-bold">Alt + V</kbd>
                  </div>
                  <div className="flex items-center justify-between p-1.5 bg-slate-950/40 rounded-lg">
                    <span>Mute / Stop speech:</span>
                    <kbd className="bg-white/10 text-white font-mono px-1 rounded font-bold">Alt + S</kbd>
                  </div>
                  <div className="flex items-center justify-between p-1.5 bg-slate-950/40 rounded-lg">
                    <span>Toggle Contrast:</span>
                    <kbd className="bg-white/10 text-white font-mono px-1 rounded font-bold">Alt + H</kbd>
                  </div>
                </div>
              </div>

            </div>

            {/* Footer tips */}
            <div className="p-4 bg-slate-950 border-t border-white/10 flex items-center gap-2 text-[10px] font-bold text-slate-400">
              <Info className="h-4 w-4 text-teal-400 shrink-0" />
              <span>Tip: All actions provide verbal closed captions feedback on the lower screen border.</span>
            </div>

          </div>
        </div>
      )}

      {/* Global CSS Style injection to apply text scale dynamically across the entire app */}
      <style>{`
        html {
          font-size: var(--global-text-scale, 100%) !important;
        }
        
        /* Dyslexic Friendly Font Family */
        body.dyslexic-font, 
        body.dyslexic-font *,
        body.dyslexic-font input,
        body.dyslexic-font select,
        body.dyslexic-font button,
        body.dyslexic-font textarea {
          font-family: "Comic Sans MS", "Andika", "Chalkboard SE", sans-serif !important;
          letter-spacing: 0.12em !important;
          word-spacing: 0.16em !important;
          line-height: 1.65 !important;
        }

        /* Colorblind Matrix Filter Styles */
        body.filter-protanopia {
          filter: url('#protanopia-filter') !important;
        }
        body.filter-deuteranopia {
          filter: url('#deuteranopia-filter') !important;
        }
        body.filter-tritanopia {
          filter: url('#tritanopia-filter') !important;
        }
        body.filter-grayscale {
          filter: grayscale(100%) !important;
        }

        /* Keyboard Focus Glowing Guides (Motor Assist) */
        ${motorAssistActive ? `
          *:focus {
            outline: 4px solid #14b8a6 !important;
            outline-offset: 2px !important;
            box-shadow: 0 0 15px rgba(20, 184, 166, 0.9) !important;
          }
        ` : ""}

        /* Cognitive Simplification Mode */
        body.cognitive-simplified * {
          animation-delay: 0s !important;
          animation-duration: 0s !important;
          transition-delay: 0s !important;
          transition-duration: 0s !important;
        }
        body.cognitive-simplified .animate-spin,
        body.cognitive-simplified .animate-pulse,
        body.cognitive-simplified .animate-bounce {
          animation: none !important;
        }
        body.cognitive-simplified .glass-panel {
          backdrop-filter: none !important;
          background: #0f172a !important;
          box-shadow: none !important;
        }

        /* ADHD Focus Highlight Shield Mode */
        body.focus-highlight-active .glass-panel:hover,
        body.focus-highlight-active button:hover {
          outline: 3px solid #f97316 !important;
          box-shadow: 0 0 20px rgba(249, 115, 22, 0.4) !important;
        }

        /* Deep accessibility high contrast rule injection */
        body.high-contrast-mode {
          background-color: #000000 !important;
          color: #ffffff !important;
        }
        
        body.high-contrast-mode input,
        body.high-contrast-mode select,
        body.high-contrast-mode textarea {
          background-color: #111111 !important;
          color: #ffffff !important;
          border-color: #ffffff !important;
          box-shadow: none !important;
        }

        body.high-contrast-mode button {
          border: 2px solid #ffffff !important;
          background: #000000 !important;
          color: #ffffff !important;
          box-shadow: none !important;
        }

        body.high-contrast-mode button:hover {
          background: #ffffff !important;
          color: #000000 !important;
        }

        /* Highlight Image glowing effect when active */
        ${highlightImages ? `
          .recipe-food-image {
            box-shadow: 0 0 14px rgba(20, 184, 166, 0.65) !important;
            border: 3px solid #14b8a6 !important;
            animation: pulseGlow 3s infinite ease-in-out;
            transition: all 0.4s ease;
          }
          .recipe-food-image:hover {
            transform: scale(1.04);
            box-shadow: 0 0 24px rgba(20, 184, 166, 0.95) !important;
          }
        ` : ""}

        @keyframes pulseGlow {
          0% {
            box-shadow: 0 0 14px rgba(20, 184, 166, 0.55);
            border-color: rgba(20, 184, 166, 0.7);
          }
          50% {
            box-shadow: 0 0 26px rgba(20, 184, 166, 0.85);
            border-color: rgba(20, 184, 166, 1);
          }
          100% {
            box-shadow: 0 0 14px rgba(20, 184, 166, 0.55);
            border-color: rgba(20, 184, 166, 0.7);
          }
        }
      `}</style>

      {/* Embedded SVG Color Matrix Correction Filters */}
      <svg style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }} aria-hidden="true">
        <defs>
          <filter id="protanopia-filter">
            <feColorMatrix 
              type="matrix" 
              values="0.567, 0.433, 0, 0, 0, 0.558, 0.442, 0, 0, 0, 0, 0.242, 0.758, 0, 0, 0, 0, 0, 1, 0" 
            />
          </filter>
          <filter id="deuteranopia-filter">
            <feColorMatrix 
              type="matrix" 
              values="0.625, 0.375, 0, 0, 0, 0.7, 0.3, 0, 0, 0, 0, 0.3, 0.7, 0, 0, 0, 0, 0, 1, 0" 
            />
          </filter>
          <filter id="tritanopia-filter">
            <feColorMatrix 
              type="matrix" 
              values="0.95, 0.05, 0, 0, 0, 0, 0.433, 0.567, 0, 0, 0, 0.475, 0.525, 0, 0, 0, 0, 0, 1, 0" 
            />
          </filter>
        </defs>
      </svg>
    </>
  );
}
