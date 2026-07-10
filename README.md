# ✧ Barakah ✧

> A serene, immersive, offline-first spiritual companion for daily Duas, Tasbih, and Zikrs. Powered by gentle AI guidance, custom focus canvases, and beautiful high-fidelity recitations.

---

## 🌌 Overview & Design Philosophy

**Barakah** is crafted to be more than a utility—it is a digital sanctuary for focus and devotion. Designed with an eye-safe, modern aesthetic, the app features:

*   **Satin Saturation Glass UI**: High-contrast frosted container frames with dynamic backdrop blur and color-glow breathing animations.
*   **Contemplative Atmosphere**: Smooth background meshes that respond to active Zikr selections, creating a soothing workspace.
*   **Modular Typography Pairings**: High-contrast serif Arabic headings paired with elegant sans-serif (Inter) annotations and clean monospace state metrics.
*   **Adaptive Theme System**: Choose from beautifully contrasted presets like **Cosmic Slate**, **Emerald Oasis**, **Velvet Horizon**, **Slate Obsidian**, and beautiful custom satin presets.

---

## ✨ Features

1.  **AI Translate & Transliterate**: Instantly generate perfect phonetic transliterations and accurate translation meanings in multiple target languages (English, Bengali, Arabic, Urdu, Turkish, Malay, Spanish, French) with one click using Gemini 3.5.
2.  **Autonomous Tag Generation**: Our integrated AI engine scans your Zikr text, auto-translating semantics and suggesting canonical spiritual labels.
3.  **Active Recitation Theater**: Immerse yourself in the active screen, featuring a responsive **Breathing Ring** backdrop to pace your recitation.
4.  **Batch AI Art Backdrops**: Generate and paint abstract spiritual focus canvases for all of your cards in a single, safe batch with rate-limit protections.
5.  **Interactive Tasbih & Stat Panels**: Track recitation counts, set modern daily goals, view weekly progress heatmaps, and log spiritual velocity.
6.  **🌌 Constellations Starfield Map**: Explore beautiful interactive celestial tapestries.
    *   **5 Categorical Constellations**: Dive into specific themes of Divine attributes: *Mercy (Ar-Rahmah)*, *Majesty (Al-Jalal)*, *Wisdom & Knowledge (Al-Hikmah)*, *Power & Sustenance (Al-Qudrah)*, and *Light & Beauty (An-Noor)*.
    *   **Grand Universe (All 99 Names)**: Connect all 99 beautiful Names of Allah in a single unified cosmos. Trace coordinate paths of wisdom, visualize custom multi-colored glowing starlight nodes, and track your global contemplation percentage.
7.  **⏰ Compact Barakah Cosmic Clock**: An adaptive, space-efficient atmospheric banner next to your navigation controls tracking daily spiritual windows:
    *   **Cosmic Sorting**: Reorders your recitations list automatically to prioritize Duas or Zikrs optimized for the current cosmic hour (Fajr, Dhuha, Asr, or Night).
    *   **Live Cosmic Time**: Sleek real-time clock tracking exact moment indicators with automatic suggestions to adopt fitting themes (such as the *Velvet Horizon* or *Cosmic Slate* theme).
8.  **📓 Spiritual Journal & Daily Devotions**: A drawer to record reflective thoughts, track your daily devotion targets, monitor weekly logs, and nurture long-term spiritual growth.

---

## 💾 Where Generated Art & Offline Audio are Saved

Understanding where your personalized files and voice audio are stored ensures data durability and quick offline-ready operations. Here is a technical breakdown of how **Barakah** handles persistence.

### 🔊 1. Offline Voice Audio Cached via IndexedDB
To provide absolute robustness without needing a constant cellular data or internet connection, **Barakah** leverages a double-layered local caching pipeline:

*   **HTML5 IndexedDB Engine (`audioCacheDb`)**: Custom-generated text-to-speech audio segments are stored as binary payloads locally on your browser container's device sandbox. This serves as a high-speed offline vault. Once an item is synced, it can be played fully offline without any network traffic.
*   **Firestore Backup Cache (`audio_cache`)**: For cloud synergy across devices, synthesized audio is securely mirrored in your personal Firestore database under the `audio_cache` collection. When logging in on a new device, the app instantly pulls cached recordings from Firestore without calling the TTS generator, bypassing billing or API quotas.

### 🎨 2. Spiritual AI Focus Backdrops
The abstract focus backdrops painted by the AI model are saved as responsive, high-fidelity URLs:

*   **Firestore Document Storage (`zikrs` collection)**: When you paint a dynamic backdrop, the synthesized image query is embedded directly inside the specific Zikr card payload on Cloud Firestore. 
*   **Dynamic Card Linking**: Every time you load your cards (on mobile, tablet, or desktop), the backdrop binds seamlessly to the card object, allowing instant loading with zero layout shift.

---

## 🛠️ Project Architecture

```bash
barakah/
├── src/
│   ├── components/
│   │   ├── RecitationTheatre.tsx    # Immersive focus recitation screen with breathing ring
│   │   ├── AiCompanionModal.tsx     # Personalized AI supplication prompter (Gemini 3.5)
│   │   └── ContemplationChat.tsx    # Interactive AI spiritual guidance drawer
│   ├── lib/
│   │   ├── gemini.ts                # AI generation API client (TTS, translation, art backdrops)
│   │   ├── firebase.ts              # Firebase initialization & google authentication
│   │   └── audioCacheDb.ts          # IndexedDB offline wrapper for binary storage
│   ├── store/
│   │   └── useZikrStore.ts          # State engine managing all cloud records
│   ├── App.tsx                      # Primary portal layout, grid feed, and modals
│   └── index.css                    # Tailored atmospheric animations and satin glass classes
├── metadata.json                    # Application metadata and capabilities descriptor
└── package.json                     # Declarative project dependencies
```

---

## 🚀 Running Locally

1.  **Install dependencies**:
    ```bash
    npm install
    ```
2.  **Start development server**:
    ```bash
    npm run dev
    ```
3.  **Build production package**:
    ```bash
    npm run build
    ```
