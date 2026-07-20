# Chef Mind 🍳 — ★ Smart Kitchen Suite ★

 APP URL :- https://dishgen-chef.ai.studio

Chef Mind is a modern, responsive, full-stack smart kitchen assistant powered by the Gemini API. Designed with a gorgeous dark metallic theme, it helps home cooks design personalized recipes, plan nutrition-targeted meals, audit recipe macros, manage groceries, and cook hands-free with an advanced interactive voice assistant supporting English and regional Indian languages (Hindi, Tamil, Telugu, and Kannada).

---

## 🌟 Key Capabilities & Core Modules

### 1. 🤖 Interactive AI Chef
*   **Custom Prompting:** Generate tailored culinary recipes instantly using custom ingredient lists or dietary themes.
*   **Precision Filters:** Configure skill level (Beginner, Intermediate, Advanced), specific serving sizes, cooking times, and existing kitchen equipment.
*   **Multi-Language Generation:** Generate perfect recipes in **English**, **Hindi (हिंदी)**, **Tamil (தமிழ்)**, **Telugu (తెలుగు)**, or **Kannada (ಕನ್ನಡ)**.

### 2. 📷 Image-to-Recipe (Vision Tool)
*   Upload snaps of raw ingredients, refrigerator interiors, or prepared dishes.
*   Let the AI analyze the textures/colors to extract precise ingredient listings, preparation procedures, and culinary options.

### 3. 📅 Dynamic Meal Planner
*   Design custom meal itineraries (1 to 7 days) mapped to specific dietary goals (Keto, Vegan, Balanced, Muscle Gain, Weight Loss, etc.).
*   Integrates strict food allergy blocks and custom serving calculations to prevent waste.

### 4. 🛒 Smart Grocery List Builder
*   Convert your favorite recipes or planned meals into actionable shopping checklists in one click.
*   Add, edit, check off, or clear shopping items with categorized grouping.

### 5. 📊 Real-Time Nutrition Auditor
*   Input any manual text-based recipe to get comprehensive macronutrient profiles (Calories, Proteins, Fats, Carbs).
*   Receive personalized nutritional insights and healthy substitution suggestions.

### 6. 📖 My Kitchen Book
*   Save and persist newly created culinary masterpiece cards locally.
*   Access saved items anytime with visual search, language-specific tags, and one-tap voice guidance.

### 7. 🗣️ Hands-Free Cooking Mode & Advanced Voice Assistant
*   **Surgical Step Navigation:** Toggle into full-screen immersive cooking layouts with high-density step-by-step visual panels.
*   **Local Multi-lingual Voice Narration (TTS):** Beautiful, native text-to-speech voicing using browser audio APIs across English, Hindi, Tamil, Telugu, and Kannada.
*   **Interactive Timer:** Ask the assistant to start timers; enjoy automated speech notifications when timers expire.
*   **Auto Language Detection:** Automatically alerts and adapts user interfaces when ingredient prompts are typed in regional Indian scripts.

### 8. ♿ Dedicated Accessibility Mode
*   Enable the specialized high-contrast screen reader layout at any time.
*   Supports global **Alt+A** hotkey toggles and screen density adjustments optimized for users with sensory or physical challenges.

---

## 🛠️ Architecture & Tech Stack

*   **Frontend:** React 18 with TypeScript, styled with Tailwind CSS utility guidelines.
*   **Animations:** Smooth, high-performance transitions and modular alerts powered by `motion` (Framer Motion).
*   **Icons:** High-quality crisp vectors imported exclusively from `lucide-react`.
*   **Backend Server:** Node.js Express server running TSX/Vite middlewares (compiled into a clean bundled CJS output for Cloud production container execution).
*   **AI Engine:** Modern server-side integration utilizing the `@google/genai` TypeScript SDK and `gemini-2.5-flash` for high-speed multi-lingual generation and multi-modal image interpretation.

---

## 📁 Directory Structure Overview

```bash
├── server.ts              # Custom full-stack Express & Vite dev/production server
├── metadata.json          # Core app definitions and frame permissions
├── tsconfig.json          # Strict TypeScript configurations
├── package.json           # Dependencies, build parameters, and start scripts
├── .env.example           # Example environment variables (Gemini API key setup)
├── src/
│   ├── main.tsx           # Primary application React mounting point
│   ├── App.tsx            # Main parent layout state management and API dispatching
│   ├── index.css          # Global Tailwind declarations and typography configurations
│   ├── types.ts           # Unified TypeScript interfaces, enums, and structures
│   ├── components/
│   │   ├── Navbar.tsx     # Polished metallic header bar & language selector dropdown
│   │   ├── CookingMode.tsx# Interactive immersive cooking view with voice synthesis controls
│   │   ├── ProfileSettings.tsx # Preferences manager (Voice settings, allergens, equipment)
│   │   └── ...            # Dedicated sub-components for Chef, Vision, MealPlanner, etc.
│   └── services/
│       └── i18n.ts        # Fully comprehensive multi-lingual translation dictionary
```

---

## ⚙️ Development & Local Installation

### 1. Prerequisites
Ensure you have **Node.js** (v18+) and **npm** or **bun** installed on your operating system.

### 2. Install Dependencies
Restore and initialize node package dependencies:
```bash
npm install
```

### 3. Setup Secrets
Copy the example environment template and provide your valid Google Gemini API Key:
```bash
cp .env.example .env
```
Inside your new `.env` file, populate:
```env
GEMINI_API_KEY=your_gemini_api_key_here
```

### 4. Run Development Server
Spin up the local full-stack server instance:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your web browser.

### 5. Build for Production
Pre-compile both the React Client SPA assets and bundle the Express TypeScript server file:
```bash
npm run build
```
Launch the compiled standalone production container layer:
```bash
npm start
```

---

## 🌐 Smart Multi-Lingual Speech Synthesis Details

The interactive Voice Assistant hooks dynamically into your browser's underlying `SpeechSynthesis` engines. 
*   **For best Hindi/Tamil/Telugu/Kannada narration:** Ensure your browser or host device (such as Android Chrome, iOS Safari, or Windows Edge) has the native language packages or text-to-speech voices downloaded.
*   **Workarounds Included:** The suite features robust fallback mechanisms that gracefully isolate regional prefixes (e.g. `hi-IN`, `ta-IN`, `te-IN`, `kn-IN`) and pairs them with gender-appropriate speech structures to avoid silence on unconfigured systems.
