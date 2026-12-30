# VidSketch YouTube — Application Architecture, Code & Workflow Summary

**VidSketch YouTube** is a professional, high-performance web-based video annotation and storyboard creation studio built for video creators, directors, sports coaches, educators, animators, and VFX artists. It pairs YouTube video playback with a frame-accurate vector drawing engine, multi-canvas keyframing, onion skinning, and a multi-format export pipeline.

---

## 1. System Architecture & Tech Stack

| Layer | Technology | Description |
|---|---|---|
| **Framework** | **React 19** + **TypeScript** | Functional component architecture with strict types and optimized hooks |
| **Bundler / Server** | **Vite 8** (`@vitejs/plugin-react`) | Rapid HMR and optimized production bundling on Node / Express |
| **Styling** | **Tailwind CSS v4** (`@tailwindcss/vite`) | Modern zero-runtime utility styling with responsive layouts |
| **Icons** | **Lucide React** (`lucide-react`) | Consistent iconography across toolbar, modal controls, and playback states |
| **Export Engines** | **HTML5 Canvas 2D** + **JSZip** | High-DPI offscreen canvas rendering, MediaRecorder for MP4, ZIP batching |
| **Video Engine** | **YouTube IFrame API** | Synchronized player with sub-frame scrubbing and duration tracking |
| **Authentication & Cloud** | **Firebase 12** (`Auth` & `Firestore`) | Google OAuth sign-in with YouTube API scopes |

---

## 2. File-by-File Code Map & Responsibilities

### Root & Entry Points
- **`/src/main.tsx`**: React entry point mounting the root `<App />` component in React 19 StrictMode.
- **`/src/index.css`**: Global style imports (`@import "tailwindcss";`), setting up dark background foundations (`#090d16`), full-viewport height boundaries, and scrollbar rules.
- **`/index.html`**: HTML5 skeleton configuring responsive meta tags, Google Fonts (`Inter`), and application title.
- **`/package.json`**: Dependency manifest specifying React 19, Vite 8, Tailwind v4, Lucide, JSZip, and Firebase.

### Data Types & Contracts
- **`/src/types/index.ts`**: Core domain types defining:
  - `DrawingTool`: `'pen' | 'marker' | 'arrow' | 'line' | 'rectangle' | 'circle' | 'eraser' | 'text'`
  - `Point`: `{ x: number; y: number }`
  - `DrawingStroke`: Stroke properties including tool, coordinates array, hex color, stroke width, opacity, text contents, font size, and bounding dimensions.
  - `CanvasFrame`: Represents an annotated keyframe with unique ID, custom label, video timestamp in seconds, formatted timecode (`MM:SS.ms`), stroke list, and creation time.
  - `VideoMetadata`: YouTube ID, title, channel name, thumbnail URL, and total duration.
  - `ExportOptions`: Resolution presets (`1080p`, `4k`, `720p`, `viewport`), background mode (`video`, `transparent`, `black`, `white`), export formats (`png`, `zip`, `mp4`, `storyboard`), FPS, and storyboard column counts.

### Core Components
- **`/src/App.tsx`**:
  - The central orchestrator managing application state: current video metadata, playback time, active canvas frame, collection of all keyframes, active drawing tool, stroke color, brush size, onion skinning toggle, and undo/redo history stacks.
  - Synchronizes playback scrubbing with frame-switching logic so scrubbing automatically highlights or attaches to keyframes.
  - Houses the responsive header, the video stage container, and passes state down to the floating/anchored toolbar.

- **`/src/components/VideoPlayer.tsx`**:
  - Wraps the official YouTube IFrame player API (`window.YT.Player`).
  - Manages playback controls: Play/Pause, jump ±5s, frame-step forward/backward (1/30th sec), playback rate selector (0.25x to 2x), volume slider, and full-screen toggle.
  - Runs a 100ms interval polling loop to report smooth time updates (`currentTime`) to parent components without thrashing React render cycles.
  - Dynamically calculates aspect ratio letterboxing and bounding dimensions for the canvas overlay.

- **`/src/components/DrawingCanvas.tsx`**:
  - High-performance dual-canvas architecture:
    1. **Committed Base Canvas**: Renders all finalized strokes and shapes.
    2. **Active Interaction Canvas**: Renders real-time drag previews (e.g., pulling an arrow, dragging a box, or active pen ink) without redrawing previous strokes.
  - Accounts for `window.devicePixelRatio` for retina-crisp drawing.
  - Implements vector math for arrows (30° wing angles at calculated distances), smooth line interpolation, marker blend modes (`globalCompositeOperation = 'multiply'`), and eraser clearing.
  - Renders ghosted "Onion Skin" strokes in 30% faded tint from the immediately preceding keyframe.

- **`/src/components/KeyframeTimeline.tsx`**:
  - Visual horizontal timeline displaying video progression and timestamped keyframe pills.
  - Features:
    - Add Keyframe button stamping current video timestamp.
    - Quick-jump navigation between keyframes (`Prev Keyframe` / `Next Keyframe`).
    - Keyframe management: Rename, duplicate, delete, and reorder.
    - Thumbnail indicator showing stroke count and timestamp.

- **`/src/components/Toolbar.tsx`**:
  - Optimized mobile-first, bottom-anchored control bar.
  - **Tool Selection Popover**: Switch between Pen, Marker, Arrow, Line, Rectangle, Circle, Eraser, and Text.
  - **Color Picker Popover**: Quick swatches (Neon Yellow, Bright Red, Electric Cyan, Lime Green, Hot Pink, White, Black) plus native hex color input.
  - **Brush Size Slider & Presets**: Rapid switching (2px, 4px, 8px, 16px, 24px) with slider fine-tuning up to 48px.
  - **Action Quick-Buttons**: Undo (`Ctrl+Z`), Redo (`Ctrl+Y`), Onion Skin toggle, Clear All Strokes, Add Keyframe, and Export Modal trigger.

- **`/src/components/ExportModal.tsx`**:
  - Comprehensive export configuration interface with live preview.
  - Allows selecting single frame vs. all keyframes.
  - Background choices:
    - **Video Frame**: Composites drawings directly over high-res video snapshot.
    - **Transparent Overlay**: Pure alpha channel PNG export ready to drag into Adobe Premiere, DaVinci Resolve, or Final Cut Pro.
    - **Dark Studio Canvas** (`#090d16`) / **Clean White Canvas**.
  - Preset resolution selection: `1080p (1920×1080)`, `4K UHD (3840×2160)`, `720p (1280×720)`, or `Current Viewport`.
  - Export types: Single PNG, Storyboard Contact Sheet (multi-panel grid with timecodes), ZIP sequence (numbered PNGs), or MP4 animation video.
  - Includes a one-click **"Copy to Clipboard"** button.

- **`/src/components/VideoSearchModal.tsx`**:
  - Modal allowing users to paste any YouTube URL (standard watch URLs, `youtu.be` shortlinks, embed URLs, and YouTube Shorts).
  - Provides pre-loaded sample video clips (action sports, animation, tutorial footage) for instant testing.
  - Validates and parses video IDs using regex.

- **`/src/components/TextInputModal.tsx`**:
  - Floating modal triggered when clicking the canvas with the Text tool selected.
  - Allows entering custom annotation text, adjusting font scale, and placing text directly onto the frame.

- **`/src/components/GoogleAccountGateModal.tsx`**:
  - Google Authentication modal providing one-click Firebase sign-in/out and diagnostic status for YouTube API tokens.

### Utilities & Services
- **`/src/utils/canvasRenderer.ts`**:
  - Headless, offscreen rendering pipeline that redraws strokes at exact target resolutions (e.g. 1920×1080 or 3840×2160) using normalized vector math.
  - Storyboard layout generator that builds multi-column contact sheets with header cards, frame counters, and timestamps.
  - ZIP packager leveraging `JSZip` to generate structured archives (`frame_001_00-14-30.png`, etc.).
  - MediaRecorder canvas stream recorder to render drawings into `.mp4`/`.webm` video.
  - Clipboard API helper converting canvas blobs into `ClipboardItem` objects.

- **`/src/services/youtube.ts`**:
  - URL parser extracting 11-character video IDs from various YouTube URL variants.
  - API client for querying YouTube Data API v3 for video titles, descriptions, and channel information when an API key/token is available.

- **`/src/services/firebase.ts`**:
  - Firebase initialization configured with project credentials.
  - Google Auth provider setup with scopes for YouTube account connectivity.

---

## 3. Core Features Breakdown

### 1. YouTube Playback & Precision Scrubbing
- **Universal URL Support**: Accepts any valid YouTube link or Shorts video.
- **Micro-Scrubbing**: Scrub with slider, or step frame-by-frame (1/30 second) forward/backward.
- **Speed Variation**: Playback rates from slow-motion 0.25x/0.5x up to 2.0x for rapid review.
- **Playback Polling**: Background timer polls player state every 100ms for timeline-drawing sync.

### 2. Vector Drawing Engine
- **8 Drawing Tools**:
  - **Pen**: Precision vector strokes with round caps and joins.
  - **Marker / Highlighter**: Semi-transparent wide stroke with blend modes.
  - **Arrow**: Automatic directional arrowheads computed at line termination.
  - **Line, Rectangle, Circle**: Geometric shape guides for highlighting areas of interest.
  - **Eraser**: Area eraser that clears drawn strokes.
  - **Text**: Custom vector typography stamps placed anywhere on frame.
- **High-DPI Scaling**: Pixel ratio normalization prevents blurriness on Retina/4K displays.
- **Onion Skinning**: Faint preview of the preceding keyframe's strokes, enabling animation checking and positional comparison across cuts.

### 3. Keyframe Management & Animation Storyboarding
- **Timestamped Keyframe Linking**: Keyframes attach to exact video millisecond timestamps.
- **Automatic Frame Switching**: Scrubbing across the video updates the active drawing board to the nearest or selected keyframe.
- **Keyframe Operations**: Create, duplicate, rename, delete, and re-order keyframes.
- **Independent History Stack**: Undo (`Ctrl+Z`) and Redo (`Ctrl+Y`) tracked per keyframe.

### 4. Professional Export Suite
- **Transparent PNG Overlay**: Eliminates video background so editors can drop drawings directly into NLE timelines (Premiere, DaVinci, FCP).
- **Video Background Compositing**: Pulls high-resolution YouTube video frames behind the annotation layer for standalone stills.
- **Storyboard Contact Sheet**: Automatically generates clean multi-panel PDF/PNG contact sheets with timecodes and frame names.
- **Batch ZIP Sequence**: Downloads all keyframes as an organized, numbered image sequence.
- **MP4 Canvas Recording**: Generates a synchronized video file showing strokes drawn in sequence.
- **Clipboard Instant Paste**: Directly copies the rendered image into the system clipboard for pasting into Figma, Slack, Notion, or Discord.

### 5. Responsive Mobile & Desktop Layout
- **Anchored Bottom Toolbar**: Compact floating card system with popups for tool selection, color palette, and brush width.
- **Centered Stage**: Responsive letterboxed video stage with drawing canvas locked strictly to video boundaries.

---

## 4. User Workflows

```
+-----------------------------------------------------------------------------------+
|                                 1. LOAD VIDEO                                     |
|  Paste YouTube URL or select preloaded sample -> Video metadata parsed & loaded   |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
|                            2. SEEK & SET KEYFRAMES                                |
|  Play/Pause -> Frame-step with [ / ] -> Click "+ Add Keyframe" at timestamps     |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
|                            3. DRAW & ANNOTATE                                     |
|  Select Tool (Pen/Arrow/Shape/Text) -> Pick Color/Size -> Draw over video frame  |
|  Enable Onion Skinning to align with previous frame -> Undo/Redo as needed        |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
|                            4. EXPORT & INTEGRATE                                  |
|  Open Export Modal -> Choose Preset (1080p/4K) -> Select Mode:                   |
|    - Transparent PNG (for Premiere / DaVinci overlays)                            |
|    - Storyboard Contact Sheet (for directors/clients)                            |
|    - ZIP Image Sequence or MP4 Video                                             |
|    - Copy to Clipboard (for Slack / Figma / Notion)                              |
+-----------------------------------------------------------------------------------+
```

### Detailed Steps:
1. **Loading a Video**:
   - Click **"Load Video"** in the top navigation.
   - Paste any YouTube link (e.g. `https://www.youtube.com/watch?v=...` or `https://youtu.be/...`) or click one of the preloaded demo cards (Sports Analysis, Animation, Tutorial).
   - The YouTube IFrame API initializes, retrieves video duration, and initializes Frame 1 at `00:00.00`.

2. **Navigating & Keyframing**:
   - Scrub through the video or use shortcut keys (`J` reverse, `K` pause, `L` forward).
   - For sub-frame accuracy, use `[` and `]` to step single frames (1/30 second).
   - Click **"+ Keyframe"** in the toolbar or timeline. A new keyframe is pinned to the current timestamp.

3. **Annotating**:
   - Select the **Pen** for freeform drawing or **Arrow** to point out motion vectors.
   - Adjust brush size (slider or quick chips) and pick a vibrant color (Neon Yellow, Red, Cyan).
   - Use the **Text** tool to label tactical positions or production notes.
   - Toggle **Onion Skin** to see a 30% ghosted overlay of your previous keyframe.

4. **Exporting Work**:
   - Click **Export** in the header or toolbar.
   - Choose output resolution: **1080p** (1920×1080), **4K** (3840×2160), or **Viewport**.
   - Select **Transparent** background if compositing into a video editor.
   - Select **Storyboard** to generate a client-ready contact sheet grid.
   - Click **Download** or **Copy to Clipboard**.

---

## 5. Keyboard Shortcuts Quick Reference

| Shortcut | Action |
|---|---|
| `Space` | Play / Pause video playback |
| `[` | Step 1 frame backward (1/30 sec) |
| `]` | Step 1 frame forward (1/30 sec) |
| `J` / `Left Arrow` | Jump backward 5 seconds |
| `L` / `Right Arrow` | Jump forward 5 seconds |
| `Ctrl` + `Z` / `Cmd` + `Z` | Undo last stroke on current frame |
| `Ctrl` + `Y` / `Cmd` + `Shift` + `Z` | Redo previously undone stroke |
| `P` | Switch to Pen tool |
| `M` | Switch to Marker tool |
| `A` | Switch to Arrow tool |
| `E` | Switch to Eraser |
| `T` | Switch to Text tool |
| `O` | Toggle Onion Skinning |
| `K` | Add new keyframe at current timestamp |

---

## 6. Verification & Stability Status

- **Build**: Compiles cleanly with Vite 8 (`npm run build`).
- **Type Checking**: Zero TypeScript diagnostics (`tsc --noEmit` exits with 0 errors).
- **Re-render Protection**: `useEffect` dependencies across `App.tsx`, `VideoPlayer.tsx`, and `ExportModal.tsx` use ref caching and primitive dependency values to prevent render loops.
