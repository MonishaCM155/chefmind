import React, { useState, useEffect, useRef } from "react";
import { 
  X, ChevronLeft, ChevronRight, Volume2, VolumeX, Play, Pause, RotateCcw, 
  Clock, CheckCircle2, Award, Mic, MicOff, AlertCircle
} from "lucide-react";
import { Recipe, RecipeInstruction, UserProfile } from "../types";
import { getTranslation, LanguageCode } from "../services/i18n";

interface CookingModeProps {
  recipe: Recipe;
  profile: UserProfile;
  onClose: () => void;
}

export default function CookingMode({ recipe, profile, onClose }: CookingModeProps) {
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [isNarrating, setIsNarrating] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  // Load and cache SpeechSynthesis voices to support Indian languages asynchronously
  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const loadVoices = () => {
        const availableVoices = window.speechSynthesis.getVoices();
        setVoices(availableVoices);
      };
      loadVoices();
      if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = loadVoices;
      }
    }
  }, []);
  
  // Extract user preferences
  const lang = (profile.language || "en") as LanguageCode;
  const speechSpeed = profile.speechSpeed ?? 1.0;
  const speechVolume = profile.speechVolume ?? 1.0;
  const autoNarrate = profile.autoReadSteps ?? true;
  const voiceGender = profile.voiceGender || "female";

  // Accessibility Voice Control states
  const [isListening, setIsListening] = useState(false);
  const [speechCommandError, setSpeechCommandError] = useState<string | null>(null);
  const [lastRecognizedText, setLastRecognizedText] = useState<string>("");
  const recognitionRef = useRef<any>(null);

  const timerDurationRef = useRef<number | null>(null); // To avoid state closure issues in some voice handlers
  const [timerDuration, setTimerDuration] = useState<number | null>(null);
  const [timerLeft, setTimerLeft] = useState<number>(0);
  const [timerActive, setTimerActive] = useState(false);
  const [timerFinishedAlert, setTimerFinishedAlert] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const instructions = recipe.instructions || [];
  const currentStep: RecipeInstruction = instructions[currentStepIdx];

  const t = (key: string, fallbacks?: any) => getTranslation(lang, key, fallbacks);

  // Initialize SpeechSynthesis with customized speed, volume, language locale, and voice gender
  const speakText = (text: string) => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel(); // Stop any active narration
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = speechSpeed;
      utterance.volume = speechVolume;
      
      const localeMap: Record<string, string> = {
        en: "en-US",
        hi: "hi-IN",
        kn: "kn-IN",
        ta: "ta-IN",
        te: "te-IN"
      };
      utterance.lang = localeMap[lang] || "en-US";

      // Select appropriate gender voice if available
      const availableVoices = voices.length > 0 ? voices : (window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : []);
      const langPrefix = utterance.lang.toLowerCase().substring(0, 2); // e.g. "hi", "kn", "ta", "te", "en"
      
      let matchedVoices = availableVoices.filter(v => {
        const vLang = v.lang.toLowerCase().replace('_', '-');
        return vLang === utterance.lang.toLowerCase();
      });
      
      if (matchedVoices.length === 0) {
        matchedVoices = availableVoices.filter(v => {
          const vLang = v.lang.toLowerCase().replace('_', '-');
          return vLang.startsWith(langPrefix);
        });
      }
      
      let selectedVoice = null;
      if (matchedVoices.length > 0) {
        if (voiceGender === "female") {
          selectedVoice = matchedVoices.find(v => {
            const name = v.name.toLowerCase();
            return name.includes("female") || 
                   name.includes("zira") || 
                   name.includes("samantha") || 
                   name.includes("swara") || 
                   name.includes("google") ||
                   name.includes("kalpana") || 
                   name.includes("pallavi") || 
                   name.includes("vani") || 
                   name.includes("kanya");
          });
        } else {
          selectedVoice = matchedVoices.find(v => {
            const name = v.name.toLowerCase();
            return name.includes("male") || 
                   name.includes("david") || 
                   name.includes("ravi") || 
                   name.includes("google") ||
                   name.includes("hemant") || 
                   name.includes("valluvar");
          });
        }
        if (!selectedVoice) {
          selectedVoice = matchedVoices[0];
        }
      }
      
      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }

      utterance.onstart = () => setIsNarrating(true);
      utterance.onend = () => setIsNarrating(false);
      utterance.onerror = () => setIsNarrating(false);
      
      // Famous workaround for immediate speechSynthesis.cancel followed by speechSynthesis.speak bug in Chrome/Edge
      setTimeout(() => {
        window.speechSynthesis.speak(utterance);
      }, 50);
    }
  };

  // Stop active speech
  const stopSpeech = () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setIsNarrating(false);
    }
  };

  // Handle narration on step change
  useEffect(() => {
    if (currentStep) {
      setTimerFinishedAlert(false);
      // Setup step timer if duration exists
      if (currentStep.durationSeconds) {
        setTimerDuration(currentStep.durationSeconds);
        setTimerLeft(currentStep.durationSeconds);
        setTimerActive(false);
      } else {
        setTimerDuration(null);
        setTimerLeft(0);
        setTimerActive(false);
      }

      // Auto-narrate if active
      if (autoNarrate) {
        const textToSpeak = `${t("step")} ${currentStep.step}. ${currentStep.text}`;
        const timerOut = setTimeout(() => {
          speakText(textToSpeak);
        }, 600);
        return () => clearTimeout(timerOut);
      }
    }
  }, [currentStepIdx]);

  // Handle timer countdown
  useEffect(() => {
    if (timerActive && timerLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimerLeft((prev) => {
          if (prev <= 1) {
            setTimerActive(false);
            setTimerFinishedAlert(true);
            if (intervalRef.current) clearInterval(intervalRef.current);
            playTimerAlert();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [timerActive]);

  const playTimerAlert = () => {
    const alarmText = `${t("timerComplete")} ${t("step")} ${currentStep.step}!`;
    speakText(alarmText);
  };

  const handleNext = () => {
    stopSpeech();
    if (currentStepIdx < instructions.length - 1) {
      setCurrentStepIdx(currentStepIdx + 1);
    } else {
      // Finished all steps
      setCurrentStepIdx(instructions.length); // trigger congrats card
    }
  };

  const handleBack = () => {
    stopSpeech();
    if (currentStepIdx > 0) {
      setCurrentStepIdx(currentStepIdx - 1);
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  // Clean speech synthesis and recognition on unmount
  useEffect(() => {
    return () => {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {}
      }
    };
  }, []);

  // Hands-free Voice Commands Setup (Speech Recognition)
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechCommandError("Speech recognition API not supported in this browser. Use Chrome, Edge, or Safari for voice controls.");
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = false;
    
    // Set proper recognition locale matching selected app language
    const localeMap: Record<string, string> = {
      en: "en-US",
      hi: "hi-IN",
      kn: "kn-IN",
      ta: "ta-IN",
      te: "te-IN"
    };
    rec.lang = localeMap[lang] || "en-US";

    rec.onstart = () => {
      setIsListening(true);
      setSpeechCommandError(null);
    };

    rec.onend = () => {
      setIsListening(false);
    };

    rec.onerror = (event: any) => {
      console.warn("Speech recognition error", event.error);
      if (event.error === "not-allowed") {
        setSpeechCommandError("Microphone access denied. Please grant permission in browser settings.");
        setIsListening(false);
      }
    };

    rec.onresult = (event: any) => {
      const resultIndex = event.resultIndex;
      const transcript = event.results[resultIndex][0].transcript.trim().toLowerCase();
      setLastRecognizedText(transcript);

      // Handle multi-language voice commands using centralized translation dictionary triggers
      const checkCommand = (text: string, cmdKey: string) => {
        const triggers = getTranslation(lang, cmdKey).split(",");
        return triggers.some(trigger => text.includes(trigger.trim().toLowerCase()));
      };

      if (checkCommand(transcript, "cmdNext")) {
        handleNext();
      } else if (checkCommand(transcript, "cmdPrev")) {
        handleBack();
      } else if (checkCommand(transcript, "cmdRepeat")) {
        if (currentStep) {
          speakText(`${t("step")} ${currentStep.step}. ${currentStep.text}`);
        }
      } else if (checkCommand(transcript, "cmdResume")) {
        setTimerActive(true);
        setTimerFinishedAlert(false);
      } else if (checkCommand(transcript, "cmdPause")) {
        setTimerActive(false);
      } else if (checkCommand(transcript, "cmdExit")) {
        stopSpeech();
        if (rec) rec.stop();
        onClose();
      }
    };

    recognitionRef.current = rec;
  }, [currentStepIdx, instructions.length, lang]);

  const toggleListening = () => {
    if (!recognitionRef.current) return;

    if (isListening) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    } else {
      try {
        setLastRecognizedText("");
        recognitionRef.current.start();
      } catch (e) {
        console.error("Could not start speech recognition", e);
      }
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-slate-100 font-sans"
      role="dialog"
      aria-modal="true"
      aria-label="Interactive Cooking Guide"
    >
      {/* Immersive Top Bar */}
      <div className="flex items-center justify-between px-6 h-16 border-b border-white/10 bg-slate-900/40 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-md">
            <Clock className="h-4 w-4" />
          </div>
          <span className="font-display font-bold tracking-tight text-white max-w-[150px] sm:max-w-md truncate">
            {recipe.name}
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          {/* Hands-free Toggle Button (Incredible blind/motor accessibility) */}
          <button
            onClick={toggleListening}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold tracking-tight transition-all cursor-pointer ${
              isListening 
                ? "bg-red-500/20 text-red-400 border-red-500/30 animate-pulse" 
                : "bg-white/5 text-slate-300 border-white/10 hover:text-white"
            }`}
            title="Toggle Hands-Free Voice Commands"
            aria-pressed={isListening}
          >
            {isListening ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4 text-slate-500" />}
            <span className="hidden md:inline">
              {isListening ? t("voiceControlListening") : t("voiceControlOff")}
            </span>
          </button>

          <button
            onClick={() => speakText(`${t("step")} ${currentStep?.step}. ${currentStep?.text}`)}
            className="flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold tracking-tight bg-white/5 text-slate-300 border-white/10 hover:text-white transition-all cursor-pointer"
            title="Repeat Narration"
          >
            <Volume2 className="h-4 w-4" />
            <span className="hidden sm:inline">{t("autoRead").split(" ")[0]}</span>
          </button>
          
          <button
            onClick={() => {
              stopSpeech();
              if (recognitionRef.current) {
                try { recognitionRef.current.stop(); } catch(e){}
              }
              onClose();
            }}
            className="rounded-lg p-2 hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer"
            aria-label="Close guide"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Accessible speech notification bar if listening */}
      {(isListening || speechCommandError || lastRecognizedText) && (
        <div className="bg-slate-900 border-b border-white/5 px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            {isListening ? (
              <span className="inline-flex h-2 w-2 rounded-full bg-red-500 animate-ping"></span>
            ) : null}
            <span className="text-slate-400 font-medium">
              {isListening 
                ? t("voiceControlHint") 
                : t("voiceControlInactive")}
            </span>
          </div>
          {lastRecognizedText && (
            <div className="bg-white/5 border border-white/10 rounded-md px-2.5 py-0.5 text-slate-300">
              {t("heard")}: <strong className="text-orange-400">"{lastRecognizedText}"</strong>
            </div>
          )}
          {speechCommandError && (
            <span className="text-rose-400 font-semibold flex items-center gap-1">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {speechCommandError}
            </span>
          )}
        </div>
      )}

      {/* Main step container */}
      <div className="flex-1 overflow-y-auto px-6 py-10 max-w-4xl mx-auto w-full flex flex-col justify-center">
        {currentStepIdx < instructions.length ? (
          <div className="space-y-8">
            {/* Steps Progress Header */}
            <div className="space-y-2 text-center">
              <span className="text-xs font-bold uppercase tracking-widest text-orange-400">
                {t("step")} {currentStep.step} {t("of")} {instructions.length}
              </span>
              <div 
                className="w-full bg-white/5 h-2 rounded-full overflow-hidden border border-white/5"
                role="progressbar"
                aria-valuenow={currentStep.step}
                aria-valuemin={1}
                aria-valuemax={instructions.length}
              >
                <div 
                  className="bg-gradient-to-r from-orange-500 to-rose-500 h-full transition-all duration-500 ease-out"
                  style={{ width: `${(currentStep.step / instructions.length) * 100}%` }}
                ></div>
              </div>
            </div>

            {/* Huge Step Text Card */}
            <div className="glass-panel rounded-3xl p-8 sm:p-12 text-center space-y-6 shadow-2xl relative overflow-hidden border border-white/10">
              <div className="absolute top-4 right-4">
                <button
                  onClick={() => speakText(currentStep.text)}
                  className={`h-10 w-10 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                    isNarrating ? "bg-orange-500 text-white animate-pulse" : "bg-white/5 text-slate-300 hover:text-white hover:bg-white/10"
                  }`}
                  title="Read instructions aloud"
                  aria-label="Read step instructions aloud"
                >
                  <Volume2 className="h-5 w-5" />
                </button>
              </div>

              {/* Step indicator for Screen Readers */}
              <h1 className="sr-only">{t("step")} {currentStep.step}</h1>
              <p 
                className="font-display text-2xl sm:text-3xl font-semibold tracking-tight leading-relaxed text-white"
                aria-live="polite"
              >
                {currentStep.text}
              </p>
            </div>

            {/* Active timer module */}
            {timerDuration && (
              <div 
                className={`flex flex-col items-center justify-center space-y-4 max-w-xs mx-auto p-6 rounded-2xl border transition-all ${
                  timerFinishedAlert 
                    ? "bg-red-500/20 border-red-500/40 animate-pulse shadow-xl shadow-red-500/10" 
                    : "glass-panel border-white/5"
                }`}
              >
                <div className="flex items-center gap-2 text-slate-400 text-xs font-bold tracking-wider uppercase">
                  <Clock className={`h-4 w-4 ${timerFinishedAlert ? "text-red-400 animate-bounce" : "text-orange-400"}`} />
                  <span>{timerFinishedAlert ? t("timerComplete") : t("stepTimer")}</span>
                </div>
                
                <div className="relative flex items-center justify-center h-32 w-32">
                  {/* SVG progress circle */}
                  <svg className="absolute transform -rotate-90 w-full h-full">
                    <circle
                      cx="64"
                      cy="64"
                      r="50"
                      stroke="rgba(255,255,255,0.05)"
                      strokeWidth="6"
                      fill="transparent"
                    />
                    <circle
                      cx="64"
                      cy="64"
                      r="50"
                      stroke={timerFinishedAlert ? "#ef4444" : "#f97316"}
                      strokeWidth="6"
                      fill="transparent"
                      strokeDasharray="314.16"
                      strokeDashoffset={314.16 - (314.16 * (timerLeft / timerDuration))}
                      className="transition-all duration-1000 ease-linear"
                    />
                  </svg>
                  
                  <span className={`text-3xl font-mono font-bold tracking-tight relative ${timerFinishedAlert ? "text-red-400 scale-110" : "text-white"}`}>
                    {formatTime(timerLeft)}
                  </span>
                </div>

                {/* Subtitle Closed Caption text for Deaf persons */}
                {timerFinishedAlert && (
                  <div className="text-center">
                    <p className="text-red-400 text-xs font-bold uppercase tracking-wider animate-pulse flex items-center justify-center gap-1">
                      <AlertCircle className="h-4 w-4" /> [Visual Bell Alarm Flashing]
                    </p>
                  </div>
                )}

                {/* Timer Controls */}
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      setTimerLeft(timerDuration);
                      setTimerActive(false);
                      setTimerFinishedAlert(false);
                    }}
                    className="h-10 w-10 rounded-full bg-white/5 hover:bg-white/10 text-slate-200 flex items-center justify-center cursor-pointer border border-white/10 transition-colors"
                    title="Reset Timer"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => {
                      setTimerActive(!timerActive);
                      if (timerFinishedAlert) setTimerFinishedAlert(false);
                    }}
                    className="px-6 h-11 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white text-xs font-bold tracking-tight shadow-lg shadow-orange-500/10 flex items-center gap-1.5 cursor-pointer"
                  >
                    {timerActive ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-white" />}
                    <span>{timerActive ? "Pause" : "Start"}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Congratulation screen */
          <div className="text-center space-y-6 max-w-md mx-auto py-12">
            <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 shadow-lg">
              <Award className="h-10 w-10 animate-bounce" />
            </div>
            <div className="space-y-2">
              <h2 className="font-display text-3xl font-bold tracking-tight text-white">
                {t("chefAccomplished")}
              </h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                {t("chefAccomplishedSub")}
              </p>
            </div>
            <button
              onClick={() => {
                stopSpeech();
                if (recognitionRef.current) {
                  try { recognitionRef.current.stop(); } catch(e){}
                }
                onClose();
              }}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 text-white font-bold tracking-tight shadow-lg shadow-orange-500/10 cursor-pointer transition-colors"
            >
              {t("enjoyMeal")}
            </button>
          </div>
        )}
      </div>

      {/* Immersive Bottom Controls */}
      {currentStepIdx < instructions.length && (
        <div className="px-6 h-20 border-t border-white/10 bg-slate-900/20 backdrop-blur-md flex items-center justify-between">
          <button
            onClick={handleBack}
            disabled={currentStepIdx === 0}
            className="flex h-11 items-center gap-1.5 rounded-xl border border-white/10 px-4 text-xs font-bold text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>{t("prevStep")}</span>
          </button>

          <button
            onClick={handleNext}
            className="flex h-11 items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-lg shadow-orange-500/10 px-6 text-xs font-bold cursor-pointer transition-all"
          >
            <span>{currentStepIdx === instructions.length - 1 ? t("completeCook") : t("nextStep")}</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}


