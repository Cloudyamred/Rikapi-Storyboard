# Rikapi Storyboard — Feature: Layer System

## Context

You are extending **Rikapi Storyboard** (React 19, TypeScript, Vite 8, Tailwind CSS v4). The app already has a working keyframe timeline and drawing canvas.

This feature adds a **Photoshop/After Effects-style layer system**:
- Layers are **global** — they exist across the entire project
- Each layer has its own independent strokes **per keyframe** — drawing on Layer 2 does not affect Layer 1, and vice versa
- The active layer determines where new strokes are committed
- Layers stack visually (Layer 2 renders above Layer 1)

> **Run this prompt only after Prompt 1 (File System) and Prompt 2 (Design Overhaul) are complete and stable.**

---

## Task 1 — Update Types in `/src/types/index.ts`

### Add `Layer` type:

```typescript
export interface Layer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;    // locked layers cannot be drawn on
  opacity: number;    // 0–1
  order: number;      // render order; 0 = bottom, higher = on top
}
```

### Modify `CanvasFrame`:

**Before:**
```typescript
export interface CanvasFrame {
  id: string;
  label: string;
  timestamp: number;
  timecode: string;
  strokes: DrawingStroke[];
  createdAt: string;
}
```

**After:**
```typescript
export interface CanvasFrame {
  id: string;
  label: string;
  timestamp: number;
  timecode: string;
  strokes: { [layerId: string]: DrawingStroke[] }; // keyed by layer ID
  createdAt: string;
}
```

### Update `StoryboardProject` in the same file:

Add `layers` to the saved project:

```typescript
export interface StoryboardProject {
  version: '1.0';
  appName: 'Rikapi Storyboard';
  createdAt: string;
  updatedAt: string;
  projectName: string;
  video: VideoMetadata | null;
  keyframes: CanvasFrame[];
  layers: Layer[];              // ← ADD THIS
  activeLayerId: string;        // ← ADD THIS
}
```

---

## Task 2 — Migration: Old `.rika` Files

Old `.rika` files have `strokes: DrawingStroke[]` (an array) on each keyframe. New format uses `strokes: { [layerId]: DrawingStroke[] }` (an object).

In `/src/services/fileSystem.ts`, add a migration function and call it inside `openProject()` before returning the parsed project:

```typescript
const DEFAULT_LAYER_ID = 'layer-1';

function migrateProject(raw: any): StoryboardProject {
  // Detect old format: keyframes[n].strokes is an array
  const needsMigration = Array.isArray(raw.keyframes?.[0]?.strokes);

  if (needsMigration) {
    return {
      ...raw,
      layers: raw.layers ?? [
        { id: DEFAULT_LAYER_ID, name: 'Layer 1', visible: true, locked: false, opacity: 1, order: 0 }
      ],
      activeLayerId: raw.activeLayerId ?? DEFAULT_LAYER_ID,
      keyframes: (raw.keyframes ?? []).map((frame: any) => ({
        ...frame,
        strokes: {
          [DEFAULT_LAYER_ID]: Array.isArray(frame.strokes) ? frame.strokes : [],
        },
      })),
    };
  }

  // New format — ensure layers exist (safety fallback)
  return {
    ...raw,
    layers: raw.layers ?? [
      { id: DEFAULT_LAYER_ID, name: 'Layer 1', visible: true, locked: false, opacity: 1, order: 0 }
    ],
    activeLayerId: raw.activeLayerId ?? DEFAULT_LAYER_ID,
  };
}
```

Call `migrateProject(parsed)` inside `openProject()` before returning.

Also apply the same migration to `loadAutosave()` — autosaved sessions from before this feature was added must also be migrated on load.

---

## Task 3 — App State Changes in `App.tsx`

Add these new state variables:

```typescript
const DEFAULT_LAYER_ID = 'layer-1';

const [layers, setLayers] = useState<Layer[]>([
  { id: DEFAULT_LAYER_ID, name: 'Layer 1', visible: true, locked: false, opacity: 1, order: 0 }
]);
const [activeLayerId, setActiveLayerId] = useState<string>(DEFAULT_LAYER_ID);
const [isLayerPanelOpen, setIsLayerPanelOpen] = useState<boolean>(false);
```

Update initial keyframe creation to use the new strokes format:

```typescript
// When creating a new keyframe, initialize strokes as an object with one entry per layer
const newFrame: CanvasFrame = {
  id: generateId(),
  label: `Frame ${keyframes.length + 1}`,
  timestamp: currentTime,
  timecode: formatTimecode(currentTime),
  strokes: Object.fromEntries(layers.map(l => [l.id, []])), // { layerId: [] } for each layer
  createdAt: new Date().toISOString(),
};
```

When a new layer is added, update all existing keyframes to include an empty strokes entry for that layer:

```typescript
function addLayer() {
  const newLayer: Layer = {
    id: `layer-${Date.now()}`,
    name: `Layer ${layers.length + 1}`,
    visible: true,
    locked: false,
    opacity: 1,
    order: layers.length,
  };
  setLayers(prev => [...prev, newLayer]);
  setActiveLayerId(newLayer.id);

  // Add empty stroke slot in all existing keyframes
  setKeyframes(prev => prev.map(frame => ({
    ...frame,
    strokes: { ...frame.strokes, [newLayer.id]: [] },
  })));
}
```

When a layer is deleted, remove its strokes from all keyframes:

```typescript
function deleteLayer(layerId: string) {
  if (layers.length === 1) return; // cannot delete the last layer
  setLayers(prev => prev.filter(l => l.id !== layerId));
  setKeyframes(prev => prev.map(frame => {
    const { [layerId]: _, ...rest } = frame.strokes;
    return { ...frame, strokes: rest };
  }));
  if (activeLayerId === layerId) {
    setActiveLayerId(layers.find(l => l.id !== layerId)!.id);
  }
}
```

Pass `layers`, `activeLayerId`, and `setActiveLayerId` down to `DrawingCanvas`, `KeyframeTimeline`, and the new `LayerPanel`.

---

## Task 4 — Update `DrawingCanvas.tsx`

### Drawing (write path)
When a stroke is committed, it must go into the correct layer of the current keyframe:

```typescript
// Before (old):
frame.strokes.push(newStroke);

// After (new):
const layerStrokes = frame.strokes[activeLayerId] ?? [];
frame.strokes = {
  ...frame.strokes,
  [activeLayerId]: [...layerStrokes, newStroke],
};
```

If `activeLayerId` refers to a locked layer, **do not commit the stroke** — silently ignore the draw action.

### Rendering (read path)
Render layers in `order` ascending (0 = bottom, drawn first). Skip layers where `visible === false`.

```typescript
// Sort layers by order ascending
const sortedLayers = [...layers].sort((a, b) => a.order - b.order);

for (const layer of sortedLayers) {
  if (!layer.visible) continue;
  const layerStrokes = currentFrame.strokes[layer.id] ?? [];
  ctx.globalAlpha = layer.opacity;
  for (const stroke of layerStrokes) {
    renderStroke(ctx, stroke);
  }
}
ctx.globalAlpha = 1; // reset after all layers
```

### Onion Skin
Render onion skin for ALL visible layers of the previous keyframe, not just the active layer:

```typescript
for (const layer of sortedLayers) {
  if (!layer.visible) continue;
  const prevStrokes = previousFrame.strokes[layer.id] ?? [];
  ctx.globalAlpha = 0.3 * layer.opacity;
  for (const stroke of prevStrokes) {
    renderStroke(ctx, stroke, { tint: true }); // tinted 30% as before
  }
}
ctx.globalAlpha = 1;
```

### Undo / Redo
Scope undo/redo to the **active layer + active keyframe** combination. The undo history stack key should be `${keyframeId}:${layerId}`.

---

## Task 5 — Update `canvasRenderer.ts` (Export)

When compositing a frame for export, render all **visible** layers in order:

```typescript
function renderFrameToCanvas(
  ctx: CanvasRenderingContext2D,
  frame: CanvasFrame,
  layers: Layer[],
  scale: number
): void {
  const sortedLayers = [...layers].sort((a, b) => a.order - b.order);
  for (const layer of sortedLayers) {
    if (!layer.visible) continue;
    const strokes = frame.strokes[layer.id] ?? [];
    ctx.globalAlpha = layer.opacity;
    for (const stroke of strokes) {
      renderStrokeScaled(ctx, stroke, scale);
    }
  }
  ctx.globalAlpha = 1;
}
```

---

## Task 6 — New Component: `LayerPanel.tsx`

A panel that slides in from the right side when the layers icon in the header is clicked.

### Layout:

```
Position: fixed right-0 top-[44px] bottom-[52px]
Width: 240px
Background: #262422
Border-left: 1px solid #2B2B2B
Z-index: 40
Transform: translateX(100%) when closed → translateX(0) when open
Transition: transform 250ms cubic-bezier(0.4, 0, 0.2, 1)
```

### Header row:

```
"Layers" title: text-sm font-medium text-[#F5F5F4], px-4 py-3
"+ Add Layer" button: text-xs text-[#93A571] hover:text-[#D1A4A3]
                      appears right-aligned in the header row
```

### Layer row (one per layer, rendered top-to-bottom = highest order first):

```
Height: 44px
Padding: 0 12px
Layout: flex items-center gap-2
Background: transparent default
           #2B2B2B when this layer is the active layer

Contents left-to-right:
  1. Eye icon (visibility toggle)
       Visible:  Eye icon, #93A571
       Hidden:   EyeOff icon, #9F9F9F
  2. Layer name
       text-sm text-[#F5F5F4] when active
       text-sm text-[#93A571] when inactive
       Double-click to rename (inline text input, same style as modal text input)
  3. Lock icon (right-aligned)
       Unlocked: Lock icon, #9F9F9F, hover #D1A4A3
       Locked:   LockOpen icon, #D1A4A3 (active state)
  4. Delete icon (right-aligned, only show on hover of the row)
       Trash2 icon, #9F9F9F, hover #E87070
       Disabled (opacity 0.3, pointer-events-none) if only 1 layer exists
```

### Opacity slider (shown below the layer row when that layer is active):

```
Height: 32px, padding: 0 12px
Label: "Opacity" text-xs text-[#9F9F9F]
Slider: same style as volume slider in settings popover
        Track: #2B2B2B, Fill: #D1A4A3, range 0–100
Value label: text-xs tabular-nums text-[#93A571], e.g. "85%"
```

### Clicking a layer row:
Sets `activeLayerId` to that layer's ID.

---

## Task 7 — Header Layers Icon

The layers icon (stack icon, top-right of header) already exists. Update its behavior:

```typescript
onClick: () => setIsLayerPanelOpen(prev => !prev)
```

Active state (panel open): icon color `#D1A4A3` (Type B behavior — gray → pink when active)

---

## Task 8 — Update `.rika` Serialization

In `fileSystem.ts`, update `serializeProject` to include `layers` and `activeLayerId`:

```typescript
export function serializeProject(
  video: VideoMetadata | null,
  keyframes: CanvasFrame[],
  layers: Layer[],
  activeLayerId: string,
  projectName: string,
  createdAt?: string
): StoryboardProject {
  return {
    version: '1.0',
    appName: 'Rikapi Storyboard',
    createdAt: createdAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    projectName,
    video,
    keyframes,
    layers,
    activeLayerId,
  };
}
```

Update all call sites of `serializeProject` in `App.tsx` to pass `layers` and `activeLayerId`.

---

## Task 9 — Update `KeyframeTimeline.tsx`

The timeline now shows an indicator for the active layer when a keyframe tile is selected — a small label below the tile:

```
"Layer 2" label below selected tile:
  text-[10px] text-[#D1A4A3], italic
  Only show when more than 1 layer exists
```

Stroke count shown on keyframe tile (if present) should count strokes across ALL layers:

```typescript
const totalStrokes = Object.values(frame.strokes).flat().length;
```

---

## Task 10 — Eye Icon on Timeline Tracks

Each track row in the timeline panel has a visibility eye icon on the left side. This controls whether that track's content is visible on the canvas.

**Track row structure (left column):**
```
Layout: flex items-center gap-2, px-4, height: 100%

Eye icon:
  Icon: Eye (visible) / EyeOff (hidden) from Lucide, 14px
  Visible state:  color #93A571
  Hidden state:   color #9F9F9F
  Hover: color #D1A4A3 on both states
  Cursor: pointer
  onClick: toggle track visibility

When a track is hidden:
  Right-side content (tiles / video bar): opacity 0.35
  Transition: opacity 150ms ease
```

**Keyframes track visibility:**
- Toggling the Keyframes eye hides all keyframe thumbnails visually but does NOT affect drawing — the user can still draw even when keyframes track is hidden
- The canvas still renders normally regardless of track visibility (track visibility is a timeline UI concept, not a canvas render concept)

**YouTube video track visibility:**
- Toggling a video track eye hides the video bar in the timeline only
- Does NOT mute or pause the video

---

## Task 11 — Global Tooltip System

Every icon button in the app must show a tooltip on hover displaying the icon's **name** and **keyboard shortcut** (if one exists). Shortcuts must display correctly for the user's OS.

### Step 1 — OS Detection

Create `/src/utils/platform.ts`:

```typescript
export const isMac = (): boolean =>
  typeof navigator !== 'undefined' &&
  (navigator.platform.toUpperCase().includes('MAC') ||
   /Mac|iPhone|iPod|iPad/.test(navigator.userAgent));

export function formatShortcut(keys: {
  mac: string;
  win: string;
}): string {
  return isMac() ? keys.mac : keys.win;
}
```

### Step 2 — Tooltip Component

Create `/src/components/Tooltip.tsx`:

```typescript
interface TooltipProps {
  label: string;
  shortcut?: { mac: string; win: string };
  children: React.ReactNode;
  position?: 'top' | 'bottom'; // default: 'top'
}
```

Behavior:
- Show after **500ms** hover delay (prevents flicker on mouse-over)
- Hide immediately on mouse-leave
- Render via a React Portal to `document.body` so it's never clipped by overflow

Tooltip style:
```
Background: #151514
Border: 1px solid #2B2B2B
Border-radius: 6px
Padding: 5px 9px
Font-family: Google Sans
Font-size: 12px
Color: #F5F5F4
Box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5)
White-space: nowrap
Pointer-events: none
Z-index: 9999

Layout: flex items-center gap-2

Shortcut badge (if shortcut exists):
  Background: #262422
  Border: 1px solid #2B2B2B
  Border-radius: 4px
  Padding: 1px 5px
  Font-size: 11px
  Color: #93A571
```

Animation:
```
Enter: opacity 0 → 1, translateY(4px) → translateY(0), duration 120ms ease-out
Exit:  immediate (no animation on leave)
```

### Step 3 — Shortcut Reference Table

Use this table to wrap every icon button with `<Tooltip>`. OS-aware display rules:
- Mac: use `⌘` for Cmd, `⇧` for Shift, `⌥` for Alt
- Windows/Linux: use `Ctrl`, `Shift`, `Alt`

| Location | Icon | Label | Mac shortcut | Win shortcut |
|---|---|---|---|---|
| Toolbar | Chevron (timeline toggle) | Toggle Timeline | — | — |
| Toolbar | Play/Pause | Play / Pause | `Space` | `Space` |
| Toolbar | `<` prev frame | Previous Frame | `[` | `[` |
| Toolbar | `>` next frame | Next Frame | `]` | `]` |
| Toolbar | Undo | Undo | `⌘Z` | `Ctrl+Z` |
| Toolbar | Redo | Redo | `⌘⇧Z` | `Ctrl+Y` |
| Toolbar | Onion Skin | Onion Skin | `O` | `O` |
| Toolbar | + Add Keyframe | Add Keyframe | `K` | `K` |
| Toolbar | Settings gear | Settings | — | — |
| Header | Pen icon | Pen Tool | `P` | `P` |
| Header | Eraser icon | Eraser Tool | `E` | `E` |
| Header | Layers icon | Layers Panel | — | — |
| Layer Panel | Eye icon | Show / Hide Layer | — | — |
| Layer Panel | Lock icon | Lock Layer | — | — |
| Layer Panel | Trash icon | Delete Layer | — | — |
| Timeline | Eye icon (per track) | Show / Hide Track | — | — |

For icons with no shortcut, show only the label (no shortcut badge).

### Step 4 — Usage Pattern

Wrap every icon button:

```tsx
// With shortcut
<Tooltip label="Undo" shortcut={{ mac: '⌘Z', win: 'Ctrl+Z' }}>
  <button onClick={undo}>
    <RotateCcw size={16} />
  </button>
</Tooltip>

// Without shortcut
<Tooltip label="Settings">
  <button onClick={openSettings}>
    <Settings size={16} />
  </button>
</Tooltip>
```

The `<Tooltip>` wrapper must not change the layout or sizing of its child — use `display: contents` or ensure it inherits the child's flex behavior.

---

## Constraints

- Do NOT change export formats or the ExportModal UI — only update the rendering pipeline inside `canvasRenderer.ts`
- Do NOT change the `.rika` file extension or the file download/open mechanism
- Do NOT change any existing keyboard shortcuts
- The default project always starts with exactly one layer named "Layer 1" with id `'layer-1'`
- There must always be at least one layer — the delete button must be disabled when only one layer remains
- Locked layers: strokes cannot be added or removed. The cursor should show `not-allowed` when drawing on a locked layer
- Layer reordering (drag-and-drop) is NOT required in this version — layers can only be added and deleted
- The `<Tooltip>` component must be applied to **every** icon button in the app — no icon should be left without one
- Tooltip must never be clipped by `overflow: hidden` containers — always render via Portal
- Track eye icon visibility state is UI-only and does NOT affect canvas rendering or export output
- On touch devices (where hover doesn't exist), tooltips are suppressed entirely — do not show on tap
