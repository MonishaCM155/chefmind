import React, { useState, useRef, useEffect } from "react";
import { 
  X, Send, ChefHat, Sparkles, AlertCircle, HelpCircle, ArrowRight,
  Mic, MicOff, Volume2, VolumeX
} from "lucide-react";
import { Recipe, ChatMessage } from "../types";

interface TutorChatProps {
  recipe: Recipe | null;
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  isSending: boolean;
  onClose: () => void;
}

export default function TutorChat({
  recipe,
  messages,
  onSendMessage,
  isSending,
  onClose
}: TutorChatProps) {
  const [inputText, setInputText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Voice Assistance: Speech-to-Text (STT) and Text-to-Speech (TTS) states
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [autoRead, setAutoRead] = useState(true);
  const [currentlySpeakingId, setCurrentlySpeakingId] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  // Auto scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  // Hands-free Voice Input Setup (Speech Recognition)
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = false; // Automatically stop after speaking one prompt/query
    rec.interimResults = false;
    rec.lang = "en-US";

    rec.onstart = () => {
      setIsListening(true);
      setVoiceError(null);
    };

    rec.onend = () => {
      setIsListening(false);
    };

    rec.onerror = (event: any) => {
      console.warn("[Tutor Speech] STT Error:", event.error);
      if (event.error === "not-allowed") {
        setVoiceError("Microphone access denied.");
      } else {
        setVoiceError("Speech was not recognized.");
      }
      setIsListening(false);
    };

    rec.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInputText((prev) => (prev ? prev + " " + transcript : transcript));
    };

    recognitionRef.current = rec;

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {}
      }
    };
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert("Voice speech recognition is not supported in this browser. Please use Google Chrome for voice inputs.");
      return;
    }

    if (isListening) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    } else {
      try {
        setInputText("");
        recognitionRef.current.start();
      } catch (e) {
        console.error("Could not start speech recognition", e);
      }
    }
  };

  // Text-to-Speech (TTS) playback helper
  const speakMessage = (text: string, msgId: string) => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel(); // Stop any other playing voices

      if (currentlySpeakingId === msgId) {
        // If clicking on already active, stop speaking
        setCurrentlySpeakingId(null);
        return;
      }

      // Sanitize Markdown syntax (remove asterisks, hashes, lists, code blocks)
      const cleanText = text
        .replace(/```[\s\S]*?```/g, "") // strip code blocks
        .replace(/[*#_~`\-+]/g, " ") // strip markdown formatting symbols
        .trim();

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.rate = 1.0;
      utterance.onstart = () => setCurrentlySpeakingId(msgId);
      utterance.onend = () => setCurrentlySpeakingId(null);
      utterance.onerror = () => setCurrentlySpeakingId(null);
      window.speechSynthesis.speak(utterance);
    }
  };

  const stopAllSpeech = () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setCurrentlySpeakingId(null);
  };

  // Auto-read incoming chef messages if voice narration is active
  useEffect(() => {
    if (messages.length > 0 && autoRead) {
      const lastMessage = messages[messages.length - 1];
      if (lastMessage.sender === "chef") {
        speakMessage(lastMessage.text, lastMessage.id);
      }
    }
  }, [messages.length, autoRead]);

  // Clean speech synthesis on unmount
  useEffect(() => {
    return () => {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isSending) return;
    stopAllSpeech();
    onSendMessage(inputText.trim());
    setInputText("");
  };

  return (
    <div className="fixed inset-0 z-50 w-full bg-slate-950/98 backdrop-blur-3xl shadow-2xl flex flex-col font-sans transition-all duration-300">
      {/* Decorative Smart Tablet Status Accent Highlight LED Line */}
      <div className="h-1.5 w-full bg-gradient-to-r from-orange-500 via-amber-400 to-rose-500 animate-pulse shadow-[0_2px_20px_rgba(249,115,22,0.4)] shrink-0" />

      {/* Decorative Smart Tablet Status LED and Camera sensor dot */}
      <div className="absolute top-3.5 right-6 flex items-center gap-2 pointer-events-none z-50">
        <span className="text-[8px] font-mono font-bold text-slate-500 tracking-wider">SMART_SCREEN_V4</span>
        <div className="h-2 w-2 rounded-full bg-slate-900 border border-white/10" />
        <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.6)]" />
      </div>

      {/* Header - Styled as Brushed Metallic Tablet Trim with Copper Highlight */}
      <div className="w-full bg-slate-950/90 border-b border-orange-500/20 relative shrink-0">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-orange-500 via-amber-500 to-rose-600 text-slate-950 font-black shadow-lg shadow-orange-500/20">
              <ChefHat className="h-5.5 w-5.5 text-slate-950 font-bold" />
            </div>
            <div>
              <h3 className="font-display font-extrabold text-white leading-tight flex items-center gap-2 uppercase tracking-widest text-sm">
                <span>Sous Chef AI Screen</span>
                <span className="inline-flex h-2 w-2 rounded-full bg-orange-500 animate-ping" />
              </h3>
              <span className="text-[11px] font-semibold text-slate-400 block truncate max-w-[150px] sm:max-w-md">
                {recipe ? `Active Prep: ${recipe.name}` : "Gourmet Assistant Mode"}
              </span>
            </div>
          </div>

          {/* Voice control toolbar */}
          <div className="flex items-center gap-2 mr-20 sm:mr-24 md:mr-0">
            <button
              type="button"
              onClick={() => {
                const newAutoRead = !autoRead;
                setAutoRead(newAutoRead);
                if (!newAutoRead) stopAllSpeech();
              }}
              className={`rounded-xl px-3 py-2 text-[10px] font-extrabold uppercase flex items-center gap-1.5 cursor-pointer transition-all border ${
                autoRead 
                  ? "bg-orange-500/20 text-orange-400 border-orange-500/30 shadow-[0_0_10px_rgba(249,115,22,0.15)]" 
                  : "bg-white/5 text-slate-400 border-white/5"
              }`}
              title={autoRead ? "Mute auto-read responses" : "Enable voice response (auto-read)"}
            >
              {autoRead ? <Volume2 className="h-4 w-4 text-orange-400" /> : <VolumeX className="h-4 w-4" />}
              <span>Voice Response</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-2 bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer border border-white/5"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-orange-500/30 to-transparent" />
      </div>

      {/* Messages Window */}
      <div className="flex-1 overflow-y-auto w-full relative">
        {/* Ambient background highlight glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-gradient-to-r from-orange-500/10 to-rose-500/10 rounded-full blur-[130px] pointer-events-none" />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6 relative z-10">
          {voiceError && (
            <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400 flex items-center gap-2 font-semibold">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{voiceError}</span>
            </div>
          )}

          {messages.length === 0 ? (
            <div className="text-center py-24 space-y-4 max-w-md mx-auto">
              <div className="p-4 rounded-full bg-gradient-to-tr from-orange-500/10 to-rose-500/10 border border-orange-500/20 w-16 h-16 flex items-center justify-center mx-auto shadow-lg shadow-orange-500/5 animate-bounce">
                <HelpCircle className="h-8 w-8 text-orange-400" />
              </div>
              <p className="text-sm font-extrabold text-white uppercase tracking-wider">
                Ask Your Tutor Anything
              </p>
              <p className="text-xs text-slate-400 leading-relaxed">
                "How can I thicken this sauce?", "What can I substitute for garlic?", "Is there a fast way to mince onions?" or "What beverages pair well?"
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isChef = msg.sender === "chef";
              const isSpeakingThis = currentlySpeakingId === msg.id;
              return (
                <div key={msg.id} className={`space-y-2 ${isChef ? "" : "flex flex-col items-end"}`}>
                  <div 
                    className={`max-w-[85%] rounded-2xl p-4 text-sm leading-relaxed relative group ${
                      isChef 
                        ? "bg-white/10 text-slate-100 border border-white/10 shadow-lg pr-12 backdrop-blur-sm" 
                        : "bg-gradient-to-r from-orange-500 via-amber-500 to-rose-500 text-slate-950 font-black shadow-lg shadow-orange-500/10"
                    }`}
                  >
                    <p className="whitespace-pre-line font-medium">{msg.text}</p>
                    
                    {isChef && (
                      <button
                        type="button"
                        onClick={() => speakMessage(msg.text, msg.id)}
                        className={`absolute right-3 top-3.5 rounded-lg p-1.5 transition-all opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-white/10 cursor-pointer ${
                          isSpeakingThis ? "opacity-100 text-orange-400 animate-pulse" : "text-slate-400 hover:text-white"
                        }`}
                        title={isSpeakingThis ? "Stop speaking" : "Read message aloud"}
                      >
                        {isSpeakingThis ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                      </button>
                    )}
                  </div>

                  {/* Optional Gold Cooking Tip Card */}
                  {isChef && msg.cookingTip && (
                    <div className="rounded-2xl bg-amber-500/10 border border-amber-500/20 p-4 max-w-[85%] text-xs text-amber-300 shadow-md backdrop-blur-xs">
                      <span className="font-extrabold flex items-center gap-1 text-amber-400 uppercase tracking-widest text-[9.5px] mb-1.5">
                        <Sparkles className="h-4 w-4 text-amber-400" />
                        Chef's Pro-Tip
                      </span>
                      <p className="font-semibold leading-relaxed">{msg.cookingTip}</p>
                    </div>
                  )}

                  {/* Recommended follow-up clickable suggestions */}
                  {isChef && msg.suggestedQuestions && msg.suggestedQuestions.length > 0 && (
                    <div className="space-y-1.5 pl-2 max-w-[85%]">
                      <p className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">
                        Suggested Questions:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {msg.suggestedQuestions.map((q, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              if (!isSending) onSendMessage(q);
                            }}
                            className="text-left rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 px-3.5 py-2 text-xs font-bold text-slate-300 hover:text-white transition-all cursor-pointer flex items-center gap-2 group shadow-sm active:scale-98"
                          >
                            <span className="truncate">{q}</span>
                            <ArrowRight className="h-3 w-3 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
          
          {isSending && (
            <div className="flex items-center gap-2 text-xs text-orange-400 font-bold bg-orange-500/5 border border-orange-500/10 rounded-xl px-4 py-2.5 w-fit">
              <div className="flex space-x-1">
                <div className="h-1.5 w-1.5 bg-orange-400 rounded-full animate-bounce"></div>
                <div className="h-1.5 w-1.5 bg-orange-400 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></div>
                <div className="h-1.5 w-1.5 bg-orange-400 rounded-full animate-bounce" style={{ animationDelay: "0.4s" }}></div>
              </div>
              <span>Chef Tutor is thinking...</span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Message Form */}
      <form onSubmit={handleSubmit} className="w-full border-t border-white/10 bg-slate-950/70 backdrop-blur-xl shrink-0">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center gap-3">
            {/* Hands-free Microphone triggers STT */}
            <button
              type="button"
              onClick={toggleListening}
              className={`h-12 w-12 rounded-xl flex items-center justify-center border transition-all cursor-pointer shrink-0 ${
                isListening 
                  ? "bg-red-500 text-white border-red-400 animate-pulse scale-105" 
                  : "bg-white/5 text-slate-400 hover:text-white border-white/10 hover:bg-white/10"
              }`}
              title={isListening ? "Listening... click to stop" : "Use microphone (STT)"}
            >
              {isListening ? <Mic className="h-4.5 w-4.5 text-white" /> : <MicOff className="h-4.5 w-4.5" />}
            </button>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={isSending}
              placeholder={isListening ? "Listening to query..." : (recipe ? "Ask about cooking this..." : "Ask general cooking questions...")}
              className="flex-1 h-12 border border-white/10 rounded-xl px-4 text-sm bg-slate-950/40 focus:bg-white/5 focus:outline-none font-bold text-white placeholder-slate-500 focus:border-orange-500/50 transition-all shadow-inner"
            />

            <button
              type="submit"
              disabled={!inputText.trim() || isSending}
              className="h-12 px-6 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 text-white font-extrabold flex items-center justify-center gap-2 shadow-lg hover:from-orange-600 hover:to-rose-600 disabled:opacity-40 transition-all hover:scale-[1.02] active:scale-98 cursor-pointer shrink-0"
            >
              <span>Send</span>
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
