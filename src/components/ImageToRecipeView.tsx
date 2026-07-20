import React, { useState, useRef, useEffect } from "react";
import { 
  Camera, Upload, Trash2, Plus, X, ChevronRight, ChevronDown, 
  Sparkles, ChefHat, AlertTriangle, Heart, Bookmark, Play, Check, 
  ShoppingBag, Utensils, BookOpen, MessageSquare, Flame, Zap, HelpCircle,
  Video, RefreshCw, Layers, ShieldAlert, CheckCircle, Info
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface IngredientChip {
  id: string;
  name: string;
  confidence: number;
  category: string;
  estimatedQuantity: string;
}

interface ImageToRecipeViewProps {
  profile: any;
  savedRecipes: any[];
  onSaveToggle: (recipe: any) => void;
  onAddToShoppingList: (ingredients: any[], recipeName: string) => void;
  onOpenTutor: (recipe: any) => void;
  onStartCooking: (recipe: any) => void;
  collections: string[];
  onToggleCollection: (recipeId: string, colName: string) => void;
  accessibilityEnabled: boolean;
}

export default function ImageToRecipeView({
  profile,
  savedRecipes,
  onSaveToggle,
  onAddToShoppingList,
  onOpenTutor,
  onStartCooking,
  collections,
  onToggleCollection,
  accessibilityEnabled
}: ImageToRecipeViewProps) {
  // Image states
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>("image/jpeg");
  const [dragActive, setDragActive] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Live Camera states
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [availableCameras, setAvailableCameras] = useState<MediaDeviceInfo[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>("");
  const videoRef = useRef<HTMLVideoElement>(null);

  // Analysis states
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysisProgress, setAnalysisProgress] = useState<string>("");
  const [detectedSummary, setDetectedSummary] = useState<string>("");
  const [suggestedDish, setSuggestedDish] = useState<string>("");
  const [detectedIngredients, setDetectedIngredients] = useState<IngredientChip[]>([]);
  const [activeRecipe, setActiveRecipe] = useState<any | null>(null);

  // Manual ingredient addition input
  const [newIngName, setNewIngName] = useState<string>("");
  const [newIngCategory, setNewIngCategory] = useState<string>("Vegetables");
  const [newIngQty, setNewIngQty] = useState<string>("Some");

  // Filter & Recipe states
  const [selectedCuisine, setSelectedCuisine] = useState<string>("Any");
  const [mealType, setMealType] = useState<string>("Any");
  const [isGeneratingRecipes, setIsGeneratingRecipes] = useState<boolean>(false);
  const [generatedRecipes, setGeneratedRecipes] = useState<any[]>([]);
  const [expandedRecipeId, setExpandedRecipeId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Static options
  const categoryOptions = [
    "Vegetables", "Fruits", "Meat & Poultry", "Seafood", "Dairy & Eggs", 
    "Pantry & Grains", "Herbs & Spices", "Condiments", "Other"
  ];

  const cuisineOptions = [
    "Any", "Italian", "Mexican", "Asian", "Indian", "Mediterranean", "French", "American", "Fusion"
  ];

  const mealTypeOptions = [
    "Any", "Breakfast", "Lunch", "Dinner", "Snack"
  ];

  // Load cameras
  const startCameraScan = async () => {
    try {
      setCameraActive(true);
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cameras = devices.filter(device => device.kind === 'videoinput');
      setAvailableCameras(cameras);
      
      const stream = await navigator.mediaDevices.getUserMedia({
        video: cameras.length > 0 ? { deviceId: cameras[0].deviceId } : true
      });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      if (cameras.length > 0) {
        setSelectedCameraId(cameras[0].deviceId);
      }
    } catch (err) {
      console.error("Camera connection failed:", err);
      alert("Could not access your camera. Please ensure permissions are granted or upload an image instead.");
      setCameraActive(false);
    }
  };

  const switchCamera = async (deviceId: string) => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
    }
    try {
      setSelectedCameraId(deviceId);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { deviceId }
      });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Error switching camera:", err);
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setCameraActive(false);
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0);
        const dataUrl = canvas.toDataURL("image/jpeg");
        setSelectedImage(dataUrl);
        setMimeType("image/jpeg");
        stopCamera();
      }
    }
  };

  // Drag and drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const processFile = (file: File) => {
    if (file && file.type.startsWith("image/")) {
      setMimeType(file.type);
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          setSelectedImage(e.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    } else {
      alert("Please upload an image file (PNG, JPG, WEBP, etc.)");
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  // Simulated progress messages
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isAnalyzing) {
      const messages = [
        "Initializing Food Vision Lens...",
        "Detecting physical shapes & hues...",
        "Cataloging organic vegetable profiles...",
        "Identifying pantry and packaging marks...",
        "Assessing confidence and ingredient scores...",
        "Formulating digital pantry cabinet..."
      ];
      let index = 0;
      setAnalysisProgress(messages[0]);
      interval = setInterval(() => {
        index = (index + 1) % messages.length;
        setAnalysisProgress(messages[index]);
      }, 1500);
    }
    return () => clearInterval(interval);
  }, [isAnalyzing]);

  // Call Server-Side Analyze API
  const analyzeIngredients = async () => {
    if (!selectedImage) return;
    setIsAnalyzing(true);
    setErrorMessage(null);
    setDetectedIngredients([]);
    setGeneratedRecipes([]);

    try {
      const response = await fetch("/api/gemini/analyze-ingredients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: selectedImage, mimeType })
      });

      if (!response.ok) {
        throw new Error(await response.text() || "Failed to analyze image ingredients.");
      }

      const data = await response.json();
      setDetectedSummary(data.summary || "Identified several fresh kitchen ingredients.");
      setSuggestedDish(data.suggestedDishName || "");
      
      const chips: IngredientChip[] = (data.ingredients || []).map((ing: any, idx: number) => ({
        id: `ing_${idx}_${Date.now()}`,
        name: ing.name,
        confidence: ing.confidence || 90,
        category: ing.category || "Vegetables",
        estimatedQuantity: ing.estimatedQuantity || "Some"
      }));

      setDetectedIngredients(chips);

      if (accessibilityEnabled && "speechSynthesis" in window) {
        const text = `Ingredient identification completed. Found ${chips.length} items. Suggested dish is ${data.suggestedDishName || "not specified"}.`;
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "An error occurred during vision analysis. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Manual ingredient addition
  const handleAddManualIngredient = () => {
    if (!newIngName.trim()) return;
    const newChip: IngredientChip = {
      id: `manual_${Math.random().toString(36).substring(2, 9)}_${Date.now()}`,
      name: newIngName.trim(),
      confidence: 100, // Manual addition is 100% accurate
      category: newIngCategory,
      estimatedQuantity: newIngQty.trim() || "Some"
    };
    setDetectedIngredients([...detectedIngredients, newChip]);
    setNewIngName("");
  };

  const handleRemoveIngredient = (id: string) => {
    setDetectedIngredients(detectedIngredients.filter(i => i.id !== id));
  };

  const handleUpdateQuantity = (id: string, qty: string) => {
    setDetectedIngredients(detectedIngredients.map(i => i.id === id ? { ...i, estimatedQuantity: qty } : i));
  };

  // Generate Recipes
  const handleGenerateRecipes = async () => {
    if (detectedIngredients.length === 0) {
      alert("Pantry cabinet is empty! Please scan or type ingredients first.");
      return;
    }
    setIsGeneratingRecipes(true);
    setErrorMessage(null);
    setGeneratedRecipes([]);

    try {
      const response = await fetch("/api/gemini/generate-vision-recipes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ingredients: detectedIngredients,
          dietaryTags: profile.dietaryTags || [],
          allergies: profile.allergies || [],
          skillLevel: profile.skillLevel || "Beginner",
          servings: profile.servings || 2,
          kitchenEquipment: profile.kitchenEquipment || []
        })
      });

      if (!response.ok) {
        throw new Error(await response.text() || "Failed to synthesize recipes from image.");
      }

      const data = await response.json();
      setGeneratedRecipes(data.recipes || []);

      if (accessibilityEnabled && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(`Successfully synthesized ${data.recipes?.length || 0} gourmet recipes for you.`));
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "Could not synthesize recipes. Verify database settings and try again.");
    } finally {
      setIsGeneratingRecipes(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-8 text-left">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-xs font-bold text-orange-400 uppercase tracking-widest mb-2">
            <Camera className="h-3 w-3 animate-pulse" />
            AI Vision Assistant
          </span>
          <h1 className="font-display text-2xl md:text-3xl font-extrabold text-white tracking-tight uppercase">
            Image to Recipe
          </h1>
          <p className="text-xs text-slate-400 max-w-2xl mt-1 leading-relaxed">
            Snap a picture of your refrigerator, countertop, or grocery items. Our smart vision system analyzes what you have, groups ingredients, and synthesizes gourmet custom recipes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {selectedImage && (
            <button
              onClick={() => {
                setSelectedImage(null);
                setDetectedIngredients([]);
                setGeneratedRecipes([]);
                setErrorMessage(null);
              }}
              className="px-4 h-10 bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-400 border border-white/10 hover:border-rose-500/30 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
              Reset Workspace
            </button>
          )}
        </div>
      </div>

      {/* ERROR BANNER */}
      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-start gap-2.5 shadow-md">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-bold uppercase tracking-wider text-[10px]">Culinary System Error</span>
            <p className="font-medium leading-normal">{errorMessage}</p>
          </div>
        </div>
      )}

      {/* STAGE 1: CAPTURE AND VISION ENGINE */}
      {!selectedImage && !cameraActive && (
        <div 
          className={`glass-panel border-white/10 rounded-2xl p-8 md:p-12 text-center border-2 border-dashed relative transition-all ${
            dragActive ? "border-orange-500/50 bg-orange-500/5 scale-[1.01]" : "hover:border-white/20"
          }`}
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
        >
          <div className="max-w-md mx-auto space-y-6">
            <div className="flex justify-center">
              <div className="h-16 w-16 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-600 text-slate-950 flex items-center justify-center shadow-lg shadow-orange-500/20 relative overflow-hidden group">
                <Camera className="h-8 w-8 text-slate-950 font-black relative z-10" />
                <div className="absolute inset-0 bg-white/15 scale-y-0 group-hover:scale-y-100 origin-bottom transition-transform duration-300" />
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="font-display text-lg font-bold text-white">
                Input Fresh Food Image
              </h3>
              <p className="text-xs text-slate-400 leading-normal">
                Drag & drop your picture here, browse your local drive, or capture straight from your webcam.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full sm:w-auto px-6 h-11 bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Upload className="h-4 w-4" />
                Upload Image
              </button>

              <button
                onClick={startCameraScan}
                className="w-full sm:w-auto px-6 h-11 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-lg shadow-orange-500/10"
              >
                <Video className="h-4 w-4" />
                Use Web Camera
              </button>
            </div>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*"
              className="hidden"
            />
          </div>
        </div>
      )}

      {/* CAMERA SCREEN (IF CAMERA ACTIVE) */}
      {cameraActive && (
        <div className="glass-panel border-white/10 rounded-2xl p-6 shadow-xl relative overflow-hidden flex flex-col items-center">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 to-orange-600" />
          
          <div className="w-full max-w-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <h4 className="font-display text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-red-500 animate-ping" />
                Live Kitchen Stream
              </h4>
              <button
                onClick={stopCamera}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Video Viewport */}
            <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-950 border border-white/10 shadow-inner">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover scale-x-[-1]"
              />
              <div className="absolute inset-x-0 bottom-4 flex justify-center">
                <button
                  onClick={capturePhoto}
                  className="h-12 w-12 rounded-full bg-white border-4 border-orange-500/40 flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-xl"
                  title="Capture Photo"
                >
                  <div className="h-6 w-6 rounded-full bg-orange-600" />
                </button>
              </div>
            </div>

            {/* Camera Selectors */}
            {availableCameras.length > 1 && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-400 font-semibold">Switch Device:</span>
                <select
                  value={selectedCameraId}
                  onChange={(e) => switchCamera(e.target.value)}
                  className="bg-slate-900 border border-white/10 rounded-lg px-2.5 h-8 text-white focus:outline-none focus:border-amber-500 cursor-pointer"
                >
                  {availableCameras.map((cam, idx) => (
                    <option key={cam.deviceId} value={cam.deviceId}>
                      {cam.label || `Camera ${idx + 1}`}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SELECTED IMAGE PREVIEW & SCANNING ACTION */}
      {selectedImage && detectedIngredients.length === 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          {/* Image preview box with sliding scanning laser */}
          <div className="glass-panel border-white/10 rounded-2xl p-5 shadow-2xl relative overflow-hidden">
            <span className="text-[10px] font-bold text-amber-500 font-mono uppercase tracking-widest block mb-3">
              Image Feed Input
            </span>
            <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-950 border border-white/5 shadow-inner group">
              <img
                src={selectedImage}
                alt="Selected workspace ingredients"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              
              {/* Scanning Laser Line */}
              {isAnalyzing && (
                <div className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-amber-500 to-transparent shadow-[0_0_12px_#f2994a] animate-[scan_2s_infinite]" />
              )}
            </div>
          </div>

          {/* Action Hub */}
          <div className="glass-panel border-white/10 rounded-2xl p-6 shadow-2xl space-y-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/5 rounded-full blur-2xl pointer-events-none" />
            
            <div className="space-y-2">
              <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-amber-400" />
                Vision Intelligence Analysis
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Send this photo to our advanced Gemini Vision engine. It will isolate vegetables, dairy packaging, protein types, and estimate quantities on your kitchen board instantly.
              </p>
            </div>

            <div className="space-y-4 pt-3 border-t border-white/5">
              <button
                onClick={analyzeIngredients}
                disabled={isAnalyzing}
                className="w-full h-12 bg-gradient-to-r from-orange-500 via-amber-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white font-extrabold text-sm tracking-wide rounded-xl shadow-xl shadow-orange-500/10 flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50 transition-all active:scale-98 border-b-[3px] border-b-amber-700"
              >
                {isAnalyzing ? (
                  <>
                    <RefreshCw className="h-5 w-5 animate-spin" />
                    <span>{analysisProgress}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4.5 w-4.5 fill-white text-white" />
                    <span>Analyze Image Ingredients</span>
                  </>
                )}
              </button>

              <button
                onClick={() => setSelectedImage(null)}
                disabled={isAnalyzing}
                className="w-full h-11 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <span>Change Image File</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 2: INGREDIENTS ADJUSTMENT CABINET */}
      {detectedIngredients.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Left Columns (Ing details and chips grouped by category) */}
          <div className="lg:col-span-2 space-y-6">
            <div className="glass-panel border-white/10 rounded-2xl p-6 shadow-xl relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/5 mb-6">
                <div>
                  <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                    <Layers className="h-5 w-5 text-emerald-400" />
                    Identified Ingredient Cabinet
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                    Verify detected items. Adjust quantities, add missing items, or delete incorrect tags before clicking synthesize.
                  </p>
                </div>
                
                <span className="text-xs bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg text-emerald-400 font-extrabold font-mono uppercase tracking-wider shrink-0">
                  Detected: {detectedIngredients.length} Items
                </span>
              </div>

              {/* Categorised chips board */}
              <div className="space-y-6">
                {categoryOptions.map(category => {
                  const items = detectedIngredients.filter(i => i.category === category);
                  if (items.length === 0) return null;
                  return (
                    <div key={category} className="space-y-2.5">
                      <h4 className="text-[10px] font-bold text-amber-500 uppercase tracking-widest font-mono">
                        {category}
                      </h4>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {items.map(chip => (
                          <div
                            key={chip.id}
                            className="flex items-center justify-between p-2.5 rounded-xl bg-white/5 border border-white/5 hover:border-white/15 hover:bg-white/[0.08] transition-all group"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="text-xs font-bold text-white truncate">
                                {chip.name}
                              </span>
                              {chip.confidence < 90 && (
                                <span 
                                  className="text-[8px] px-1 py-0.2 rounded-xs bg-amber-500/10 text-amber-400 border border-amber-500/20 font-bold font-mono"
                                  title={`Isolate Confidence: ${chip.confidence}%`}
                                >
                                  {chip.confidence}% Match
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              {/* Quantity editor input */}
                              <input
                                type="text"
                                value={chip.estimatedQuantity}
                                onChange={(e) => handleUpdateQuantity(chip.id, e.target.value)}
                                className="w-18 text-[11px] bg-slate-950/60 border border-white/10 rounded-lg px-2 h-7 font-bold text-slate-300 text-center focus:outline-none focus:border-amber-500"
                                placeholder="Qty"
                                title="Adjust Estimated Quantity"
                              />
                              <button
                                onClick={() => handleRemoveIngredient(chip.id)}
                                className="h-7 w-7 rounded-lg bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 flex items-center justify-center transition-colors"
                                title="Remove Ingredient"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Add manual ingredient form */}
              <div className="mt-8 pt-6 border-t border-white/5 space-y-4">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block font-mono">
                  Add Missing Pantry Items manually
                </span>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={newIngName}
                    onChange={(e) => setNewIngName(e.target.value)}
                    placeholder="e.g. Avocado, Olive oil, Pepper..."
                    className="glass-input rounded-xl px-3 text-xs h-10 focus:outline-none sm:col-span-1"
                  />

                  <select
                    value={newIngCategory}
                    onChange={(e) => setNewIngCategory(e.target.value)}
                    className="bg-slate-950 border border-white/10 rounded-xl px-3 h-10 text-xs text-slate-300 focus:outline-none focus:border-amber-500 cursor-pointer"
                  >
                    {categoryOptions.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newIngQty}
                      onChange={(e) => setNewIngQty(e.target.value)}
                      placeholder="e.g. 2 pieces, 50g"
                      className="w-24 glass-input rounded-xl px-3 text-xs h-10 focus:outline-none"
                    />
                    <button
                      onClick={handleAddManualIngredient}
                      className="flex-1 h-10 bg-white/10 hover:bg-white/15 border border-white/10 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1 cursor-pointer transition-colors"
                    >
                      <Plus className="h-4 w-4" />
                      Add
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Summaries & Dynamic Configuration knob board */}
          <div className="space-y-6">
            {/* Visual Mini Board of uploaded Image */}
            <div className="glass-panel border-white/10 rounded-2xl p-4 shadow-xl space-y-3">
              <div className="aspect-video w-full rounded-xl overflow-hidden bg-slate-950 border border-white/5 shadow-inner">
                <img
                  src={selectedImage}
                  alt="Raw ingredient photograph context"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover opacity-60"
                />
              </div>
              <div className="space-y-1.5 text-xs text-slate-300 font-medium">
                <div className="flex items-center gap-1.5 text-amber-500 font-bold text-[10px] uppercase tracking-wider font-mono">
                  <Info className="h-3.5 w-3.5" />
                  Vision Context Summary
                </div>
                <p className="leading-relaxed text-slate-300 italic">"{detectedSummary}"</p>
                {suggestedDish && (
                  <p className="text-slate-400 mt-1">
                    AI Suggested Dish: <strong className="text-emerald-400 font-bold">{suggestedDish}</strong>
                  </p>
                )}
              </div>
            </div>

            {/* Customizer Knobs */}
            <div className="glass-panel border-white/10 rounded-2xl p-5 shadow-xl space-y-4 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-orange-500 to-rose-500" />
              
              <h3 className="font-display text-xs font-extrabold text-white uppercase tracking-wider border-b border-white/5 pb-2">
                Customizer Options
              </h3>

              <div className="space-y-3.5">
                {/* Cuisine style selector */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Cuisine Theme</label>
                  <select
                    value={selectedCuisine}
                    onChange={(e) => setSelectedCuisine(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 h-10 text-xs text-white focus:outline-none focus:border-amber-500 cursor-pointer"
                  >
                    {cuisineOptions.map(c => (
                      <option key={c} value={c}>{c === "Any" ? "Surprise Cuisine" : `${c} Style`}</option>
                    ))}
                  </select>
                </div>

                {/* Meal type selector */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Meal Classification</label>
                  <select
                    value={mealType}
                    onChange={(e) => setMealType(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 h-10 text-xs text-white focus:outline-none focus:border-amber-500 cursor-pointer"
                  >
                    {mealTypeOptions.map(m => (
                      <option key={m} value={m}>{m === "Any" ? "Any Meal Type" : m}</option>
                    ))}
                  </select>
                </div>

                {/* Active cabinets */}
                <div className="p-3 rounded-xl bg-slate-950/40 border border-white/5 text-[10px] space-y-1">
                  <div className="text-slate-400 font-semibold uppercase tracking-wider font-mono">Preconfigured preferences:</div>
                  <div className="text-slate-300 font-medium">Skill Level: <span className="text-amber-500 font-bold">{profile.skillLevel || "Beginner"}</span></div>
                  <div className="text-slate-300 font-medium">Portion/Servings: <span className="text-amber-500 font-bold">{profile.servings || 2} Pax</span></div>
                  {profile.allergies?.length > 0 && (
                    <div className="text-rose-400 font-bold">Filters: Avoids {profile.allergies.join(", ")}</div>
                  )}
                </div>
              </div>

              {/* Synthesize Recipes Trigger Button */}
              <button
                onClick={handleGenerateRecipes}
                disabled={isGeneratingRecipes || detectedIngredients.length === 0}
                className="w-full h-12 bg-gradient-to-r from-orange-500 via-amber-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white font-extrabold text-sm tracking-wide rounded-xl shadow-xl shadow-orange-500/10 flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50 transition-all active:scale-98 border-b-[3px] border-b-amber-700 mt-4"
              >
                {isGeneratingRecipes ? (
                  <>
                    <RefreshCw className="h-5 w-5 animate-spin" />
                    <span>Cooking Up Recipes...</span>
                  </>
                ) : (
                  <>
                    <ChefHat className="h-4.5 w-4.5 animate-bounce" />
                    <span>Synthesize 5 Custom Recipes</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 3: EXPERT GOURMET RECIPE GRID DECK */}
      {isGeneratingRecipes && (
        <div className="p-12 text-center rounded-2xl bg-white/5 border border-white/10 flex flex-col items-center justify-center gap-4 shadow-xl">
          <ChefHat className="h-12 w-12 text-orange-500 animate-spin" />
          <div className="space-y-1">
            <h3 className="font-display text-base font-extrabold text-white uppercase tracking-wider">
              Drafting Gourmet Blueprint Suite
            </h3>
            <p className="text-xs text-slate-400 max-w-sm leading-normal">
              Analyzing ingredient profiles, evaluating structural meal combinations, and building nutrient macros tailored specifically to you...
            </p>
          </div>
        </div>
      )}

      {generatedRecipes.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-white/5">
            <div>
              <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <Utensils className="h-5 w-5 text-orange-500" />
                Synthesized Recipe Suite
              </h2>
              <p className="text-xs text-slate-400">
                5 bespoke culinary recommendations created specifically from your scanned ingredients.
              </p>
            </div>
            
            <span className="text-xs font-bold font-mono text-slate-400">
              Matches Found: 5 Recipes
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Left Col: Recipe list selector deck */}
            <div className="lg:col-span-2 space-y-3.5">
              {generatedRecipes.map((recipe, idx) => {
                const isSelected = expandedRecipeId === recipe.id || (idx === 0 && !expandedRecipeId);
                if (idx === 0 && !expandedRecipeId) {
                  setExpandedRecipeId(recipe.id);
                  setActiveRecipe(recipe);
                }

                // Calculate ingredients matching statistics
                const availableCount = recipe.ingredients?.filter((i: any) => i.isAvailable).length || 0;
                const totalCount = recipe.ingredients?.length || 1;
                const matchPct = Math.round((availableCount / totalCount) * 100);

                return (
                  <button
                    key={recipe.id}
                    onClick={() => {
                      setExpandedRecipeId(recipe.id);
                      setActiveRecipe(recipe);
                    }}
                    className={`w-full text-left p-4 rounded-xl border transition-all duration-300 cursor-pointer flex flex-col justify-between h-28 relative overflow-hidden group shadow-md ${
                      isSelected 
                        ? "bg-gradient-to-r from-orange-500/10 to-rose-500/5 border-orange-500 pl-5 text-white" 
                        : "bg-[#141824]/85 border-white/5 hover:border-white/12 hover:bg-white/[0.02] text-slate-300"
                    }`}
                  >
                    {/* Metallic accent bracket */}
                    {isSelected && (
                      <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-orange-500 via-amber-500 to-rose-500" />
                    )}

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-widest font-mono">
                        <span className={isSelected ? "text-orange-400" : "text-slate-400"}>
                          {recipe.cuisine} • {recipe.mealType}
                        </span>
                        <span className={`px-1.5 py-0.2 rounded-xs font-mono text-[8.5px] border ${
                          matchPct > 80 
                            ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" 
                            : "bg-amber-500/10 border-amber-500/20 text-amber-400"
                        }`}>
                          {matchPct}% Match
                        </span>
                      </div>
                      <h4 className="font-display font-extrabold text-sm text-white group-hover:text-amber-400 transition-colors line-clamp-1">
                        {recipe.recipeName}
                      </h4>
                      <p className="text-[10px] text-slate-400 leading-normal line-clamp-1 font-medium italic">
                        {recipe.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-white/5 text-[9.5px] font-bold text-slate-400">
                      <span className="flex items-center gap-1">
                        <Flame className="h-3 w-3 text-orange-400" />
                        {recipe.calories || recipe.nutrition?.calories} kcal
                      </span>
                      <span>
                        Time: {recipe.totalTime || "25 mins"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right Col: Focused recipe detailed display */}
            <div className="lg:col-span-3">
              {activeRecipe && (
                <div className="glass-panel border-white/10 rounded-2xl shadow-2xl relative overflow-hidden flex flex-col">
                  {/* Visual Header Banner */}
                  <div className="h-44 sm:h-56 relative overflow-hidden border-b border-white/10 shadow-inner">
                    <img
                      src={activeRecipe.imageUrl}
                      alt={activeRecipe.recipeName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
                    
                    {/* Floating bookmarks */}
                    <div className="absolute top-4 right-4 flex gap-2">
                      <button
                        onClick={() => onSaveToggle(activeRecipe)}
                        className="h-9 w-9 rounded-xl bg-slate-950/80 backdrop-blur-md border border-white/10 hover:border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                        title="Bookmark Recipe"
                      >
                        <Heart className={`h-4.5 w-4.5 ${
                          savedRecipes.some(r => r.name === activeRecipe.name) 
                            ? "fill-rose-500 text-rose-500" 
                            : "text-slate-300 hover:text-white"
                        }`} />
                      </button>
                    </div>

                    {/* Metadata summary on layout bottom */}
                    <div className="absolute bottom-4 inset-x-4 flex flex-col gap-1.5 text-left">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[9px] font-bold uppercase tracking-widest font-mono bg-orange-500 text-slate-950 px-2 py-0.5 rounded-sm">
                          {activeRecipe.cuisine}
                        </span>
                        <span className="text-[9px] font-bold uppercase tracking-widest font-mono bg-white/10 border border-white/10 text-slate-300 px-2 py-0.5 rounded-sm">
                          {activeRecipe.difficulty} Level
                        </span>
                      </div>
                      <h3 className="font-display font-extrabold text-lg sm:text-xl text-white tracking-tight leading-tight">
                        {activeRecipe.recipeName}
                      </h3>
                    </div>
                  </div>

                  {/* Core details tab panel */}
                  <div className="p-6 space-y-6 text-left">
                    {/* Appeteaser description */}
                    <p className="text-xs text-slate-300 leading-relaxed font-medium italic border-l-2 border-amber-500 pl-3">
                      "{activeRecipe.description}"
                    </p>

                    {/* Portions & Macros Row */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white/5 border border-white/5 rounded-xl p-3.5 shadow-inner">
                      <div className="text-center sm:border-r border-white/5">
                        <span className="text-[8px] font-bold uppercase tracking-wider text-slate-400 block font-mono">Portion Size</span>
                        <span className="text-xs font-extrabold text-white">{activeRecipe.servings || profile.servings} servings</span>
                      </div>
                      <div className="text-center sm:border-r border-white/5">
                        <span className="text-[8px] font-bold uppercase tracking-wider text-slate-400 block font-mono">Total Duration</span>
                        <span className="text-xs font-extrabold text-white">{activeRecipe.totalTime || "25 mins"}</span>
                      </div>
                      <div className="text-center sm:border-r border-white/5 col-span-2 sm:col-span-1 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/5">
                        <span className="text-[8px] font-bold uppercase tracking-wider text-slate-400 block font-mono">Macro Balance</span>
                        <span className="text-[10px] font-bold text-emerald-400 block">P: {activeRecipe.macros?.protein} | C: {activeRecipe.macros?.carbs}</span>
                      </div>
                      <div className="text-center col-span-2 sm:col-span-1 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/5">
                        <span className="text-[8px] font-bold uppercase tracking-wider text-slate-400 block font-mono">Lipids & Fats</span>
                        <span className="text-[10px] font-bold text-amber-400 block">F: {activeRecipe.macros?.fat} | {activeRecipe.calories} kcal</span>
                      </div>
                    </div>

                    {/* Cabinet Matching Ingredients comparison checklist */}
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-amber-500 uppercase tracking-wider font-mono">
                          Pantry Checklist (Have vs. Buy)
                        </span>
                        
                        {activeRecipe.ingredients?.some((i: any) => !i.isAvailable) && (
                          <button
                            onClick={() => {
                              const missing = activeRecipe.ingredients.filter((i: any) => !i.isAvailable);
                              onAddToShoppingList(missing, activeRecipe.recipeName);
                              alert(`Added ${missing.length} missing ingredients to your grocery shopping list!`);
                            }}
                            className="flex items-center gap-1 text-[9.5px] font-bold text-orange-400 hover:text-orange-300"
                          >
                            <ShoppingBag className="h-3.5 w-3.5" />
                            <span>Add missing to Grocery List</span>
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {activeRecipe.ingredients?.map((ing: any, i: number) => (
                          <div
                            key={i}
                            className={`flex items-center justify-between p-2.5 rounded-xl border text-xs font-medium leading-normal ${
                              ing.isAvailable 
                                ? "bg-emerald-500/5 border-emerald-500/10 text-emerald-400" 
                                : "bg-orange-500/5 border-orange-500/10 text-orange-400"
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {ing.isAvailable ? (
                                <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0" />
                              ) : (
                                <AlertTriangle className="h-4 w-4 text-orange-500 shrink-0" />
                              )}
                              <span className="truncate">{ing.name}</span>
                            </div>
                            <span className="text-[10px] font-bold uppercase tracking-tight shrink-0">
                              {ing.quantity}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Substitutes panel if available */}
                    {activeRecipe.substitutions?.length > 0 && (
                      <div className="p-3.5 rounded-xl bg-[#141824]/85 border border-white/5 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-[9px] font-bold text-emerald-400 uppercase tracking-wider font-mono">
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                          Recommended Substitution Hacks
                        </div>
                        <ul className="list-disc list-inside text-[11px] text-slate-300 space-y-1 font-medium pl-1 leading-normal">
                          {activeRecipe.substitutions.map((sub: string, i: number) => (
                            <li key={i}>{sub}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Expandable full detailed cooking blueprint */}
                    <div className="border-t border-white/5 pt-4 space-y-4">
                      {/* Step by step instructions */}
                      <div className="space-y-3">
                        <span className="text-[10px] font-bold text-amber-500 uppercase tracking-wider font-mono block">
                          Preparation Instructions
                        </span>
                        <div className="space-y-3">
                          {activeRecipe.instructions?.map((inst: any, idx: number) => (
                            <div key={idx} className="flex gap-3 text-xs leading-relaxed font-medium">
                              <span className="h-5 w-5 rounded-full bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-[10px] font-bold text-orange-400 shrink-0">
                                {inst.step || idx + 1}
                              </span>
                              <p className="text-slate-300 flex-1">{inst.text || inst}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Pro Chef Tips */}
                      {activeRecipe.chefTips?.length > 0 && (
                        <div className="space-y-2 border-t border-white/5 pt-4">
                          <span className="text-[10px] font-bold text-amber-500 uppercase tracking-wider font-mono block">
                            Chef's Private Tips & Secrets
                          </span>
                          <div className="space-y-2">
                            {activeRecipe.chefTips.map((tip: string, idx: number) => (
                              <div key={idx} className="flex items-start gap-2 text-xs leading-normal font-medium text-slate-300">
                                <Sparkles className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
                                <p>{tip}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Storage and Reheating */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-white/5 pt-4">
                        <div className="space-y-1">
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block font-mono">Storage Guidelines</span>
                          <p className="text-[11px] text-slate-300 leading-normal font-medium">{activeRecipe.storageInstructions || activeRecipe.storage}</p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block font-mono">Reheating recommendations</span>
                          <p className="text-[11px] text-slate-300 leading-normal font-medium">{activeRecipe.reheating}</p>
                        </div>
                      </div>

                      {/* Plating and presentation */}
                      <div className="p-3.5 rounded-xl bg-slate-950/40 border border-white/5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-0.5">
                          <span className="text-[9px] font-bold text-amber-500 uppercase tracking-wider block font-mono">Gourmet Plating Suggestions</span>
                          <p className="text-[11px] text-slate-300 leading-normal font-medium">{activeRecipe.platingSuggestions || activeRecipe.presentationStyle}</p>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-[9px] font-bold text-amber-500 uppercase tracking-wider block font-mono">Decorative Final Garnish</span>
                          <p className="text-[11px] text-slate-300 leading-normal font-medium">{activeRecipe.garnish}</p>
                        </div>
                      </div>

                      {/* Action Triggers Row (Hands free cook, chat tutor) */}
                      <div className="flex flex-col sm:flex-row items-center gap-3 pt-6 border-t border-white/5">
                        <button
                          onClick={() => onStartCooking(activeRecipe)}
                          className="w-full sm:flex-1 h-11 bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs tracking-wide rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-98 shadow-md"
                        >
                          <Play className="h-4 w-4 fill-white text-white" />
                          <span>Enter Hands-Free Cooking Mode</span>
                        </button>

                        <button
                          onClick={() => onOpenTutor(activeRecipe)}
                          className="w-full sm:w-auto px-6 h-11 bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                        >
                          <MessageSquare className="h-4.5 w-4.5 text-orange-400" />
                          <span>Chat with Private Chef Tutor</span>
                        </button>
                      </div>

                      {/* Matching YouTube Tutorials */}
                      {activeRecipe.videos?.length > 0 && (
                        <div className="space-y-3 border-t border-white/5 pt-6 text-left">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono flex items-center gap-1">
                            <Video className="h-4 w-4" />
                            Step-By-Step Video Tutorials
                          </span>
                          
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            {activeRecipe.videos.slice(0, 3).map((vid: any, i: number) => (
                              <a
                                key={i}
                                href={vid.videoUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="group/vid block glass-panel border-white/5 rounded-xl p-2 hover:border-white/12 hover:bg-white/[0.02] transition-all space-y-2 cursor-pointer text-left"
                              >
                                <div className="aspect-video w-full rounded-lg overflow-hidden bg-slate-950 border border-white/5 relative">
                                  <img
                                    src={vid.thumbnail}
                                    alt={vid.title}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover group-hover/vid:scale-103 transition-transform"
                                  />
                                  <div className="absolute inset-0 bg-slate-950/30 group-hover/vid:bg-slate-950/10 flex items-center justify-center transition-colors">
                                    <div className="h-8 w-8 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg group-hover/vid:scale-108 transition-all">
                                      <Play className="h-3.5 w-3.5 fill-current text-white pl-0.5" />
                                    </div>
                                  </div>
                                </div>
                                <div className="space-y-0.5">
                                  <h5 className="text-[10px] font-bold text-white line-clamp-1 leading-snug group-hover/vid:text-orange-400 transition-colors">
                                    {vid.title}
                                  </h5>
                                  <p className="text-[8.5px] text-slate-400 font-bold uppercase truncate">
                                    {vid.channel} • {vid.duration}
                                  </p>
                                </div>
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
