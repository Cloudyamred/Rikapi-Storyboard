# Rikapi Storyboard — Visual Design Overhaul

## Design Direction

Rikapi Storyboard is being redesigned to feel like a **professional creative tool**, directly inspired by Procreate's minimal, editor-first aesthetic. The goal is to remove all traces of the "Google AI Studio" / chatbot-style UI and replace it with a warm, dark, tool-native workspace.

**Guiding principles:**
- Warm darks, not cold navy (current `#090d16` is too blue — replace everywhere)
- Minimal chrome — the canvas is the product, UI should recede
- Intentional color use — accent only where it earns attention
- No gradients, no glassmorphism, no glow effects
- Consistent 6px/10px/12px border-radius system

---

## Color Tokens

Define these as CSS custom properties in `/src/index.css` AND register them as Tailwind v4 theme tokens:

```css
:root {
  --color-bg:               #151514;   /* App background — deepest */
  --color-surface:          #262422;   /* Cards, menus, dropdowns, panels */
  --color-surface-elevated: #2B2B2B;   /* Toolbar, popovers, hover states */
  --color-surface-deep:     #1E1D1C;   /* Timeline area, below-surface elements */

  --color-accent:           #D1A4A3;   /* Primary accent — rose/pink (Rikapi brand, CTAs) */
  --color-accent-hover:     #C4938F;   /* Primary accent hover */
  --color-ui:               #93A571;   /* Secondary UI color — base icons, secondary text labels, outline strokes */
  --color-ui-hover:         #A8BE88;   /* --color-ui hover state */
  --color-keyframe:         #C2D7AF;   /* ONLY: keyframe tile background + YouTube video bar in timeline */

  --color-text-primary:     #F5F5F4;   /* Active/selected labels, values */
  --color-text-muted:       #9F9F9F;   /* Disabled, placeholder, truly inactive text only */
  --color-text-on-accent:   #151514;   /* Text on --color-accent backgrounds */

  --color-border:           #2B2B2B;   /* Standard dividers, input borders */
  --color-border-subtle:    #1E1D1C;   /* Very light separators */
  --color-destructive:      #E87070;   /* Delete actions, error states */
}
```

Replace ALL occurrences of `#090d16`, `bg-gray-900`, `bg-zinc-900`, and any hardcoded dark colors in the existing codebase with the appropriate token above.

---

## Icon System — Two Types

All icons in the app fall into one of two types. Apply these rules consistently across every icon in the codebase.

### Type A — Olive Static (`#93A571`)
These icons have a **fixed olive color**. They do not change color on hover or based on state. They represent structural or primary-action controls.

Icons that are Type A:
- Chevron toggle button (timeline open/close)
- Play/Pause button icon
- Volume icon in the settings popover
- Quality (equalizer) icon in the settings popover
- Playback Speed icon in the settings popover

```
Default color: #93A571
Hover color:   #A8BE88  (slight lighten only)
Active color:  #93A571  (unchanged)
```

### Type B — Gray → Pink (`#9F9F9F` → `#D1A4A3`)
These icons are **gray at rest** and turn **pink on hover OR when their associated feature is active/open**. The pink state persists as long as the feature is active — it is not just a hover flash.

Icons that are Type B:
- Frame navigation arrows (`<` and `>`)
- Undo and Redo
- Settings gear → pink while the settings popover is open
- Onion Skin → pink while onion skin is ENABLED (toggle state, not just hover)
- Header tool icons (pen, eraser, layers)

```
Default color: #9F9F9F
Hover color:   #D1A4A3
Active color:  #D1A4A3  (persists until toggled off or popover closed)
```

### Onion Skin — Special Case
The Onion Skin button has a rounded-square background container (like the Play button), but follows Type B color rules:

```
Container: 32×32px, rounded-lg, background #2B2B2B
Icon:
  Off state:  #9F9F9F, container background stays #2B2B2B
  On state:   #D1A4A3, container background: rgba(209, 164, 163, 0.12)
Hover (off): icon #D1A4A3 temporarily
```

---

## Background Grid

Replace the flat background with a subtle grid canvas pattern on the main app wrapper:

```css
.app-bg {
  background-color: #151514;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.025) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.025) 1px, transparent 1px);
  background-size: 40px 40px;
}
```

Apply `app-bg` to the root `<div>` in `App.tsx` that wraps the entire layout.

---

## Typography

Replace **Inter** with **Google Sans** throughout. Update `index.html` to load it:

```html
<link href="https://fonts.googleapis.com/css2?family=Google+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
```

Update `index.css` body font:
```css
body {
  font-family: 'Google Sans', system-ui, sans-serif;
}
```

Apply the following rules globally:

| Use case | Style |
|---|---|
| Nav links | `text-sm text-[#93A571] hover:text-[#F5F5F4] transition-colors` |
| Body / label | `text-sm text-[#93A571]` |
| Value / active label | `text-sm text-[#F5F5F4]` |
| Disabled / placeholder | `text-sm text-[#9F9F9F]` — use ONLY for truly inactive/disabled states |
| Time display | `text-xs tabular-nums text-[#93A571]` (add `font-variant-numeric: tabular-nums`) |
| Keyframe chip label | `text-[11px] text-[#93A571]` |
| Modal title | `text-base font-semibold text-[#F5F5F4]` |
| Modal body | `text-sm text-[#93A571]` |

---

## Header

```
Height: 44px
Background: #151514 (flush with app background — no border, no shadow)
Layout: [File · Account · About] left-aligned, pl-4 gap-4
        [Rikapi Storyboard] absolute center
        [pen · eraser · layers icons] right-aligned, pr-4 gap-2
```

**Logo:**
```html
<span class="font-semibold text-[#D1A4A3]">Rikapi</span>
<span class="font-normal text-[#F5F5F4]"> Storyboard</span>
```

**Nav links:** `text-sm text-[#93A571] hover:text-[#F5F5F4] cursor-pointer transition-colors duration-150`

**Header icon buttons (pen, eraser, layers) — Type B:**
```
Size: 28×28px, rounded-md
Icon size: 16px
Default: #9F9F9F
Hover: #D1A4A3, background: #262422
Active (tool selected): #D1A4A3
```

---

## File Dropdown Menu

```
Background: #262422
Border-radius: 10px
Border: 1px solid #2B2B2B
Box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45)
Width: 204px
Padding: 6px (all sides)
```

Menu item base style:
```
Height: 36px
Padding: 0 10px
Border-radius: 6px
Font-size: 14px
Color: #F5F5F4
Hover background: #2B2B2B
Transition: background 100ms ease
```

Special items:
- **Export >** — color: `#C2D7AF` (sage green), hover color: `#D4E8B8`
- **Disabled items** (Save when nothing loaded) — color: `#9F9F9F`, `pointer-events-none`, `opacity-40`

Separator between groups:
```
Height: 1px
Background: #1E1D1C
Margin: 4px 0
```

Groups:
1. New Storyboard / Add YouTube Video
2. Open… / Save / Save Project
3. Export >

---

## Bottom Toolbar

```
Height: 52px
Background: #262422
Border-top: 1px solid #2B2B2B
Position: fixed bottom-0 w-full
Layout: flex items-center px-4
        LEFT:  [chevron toggle 28px] [Drawing Mode pill]
        CENTER: [playback controls cluster]
        RIGHT: [settings gear icon]
```

**Drawing Mode pill:**
```
Border-radius: 20px
Height: 30px
Padding: 0 14px
Font-size: 13px, font-weight: 500

Active state:
  background: #D1A4A3
  color: #151514

Inactive state:
  background: #2B2B2B
  color: #9F9F9F

Transition: background 150ms, color 150ms
```

**Chevron toggle — Type A:**
```
Icon: ChevronUp from Lucide, 16px
Size: 28×28px, rounded-md
Color: #93A571 (static olive — does not change on hover)
Background on hover: #2B2B2B
Rotates 180deg when timeline is open: transition: transform 200ms ease
```

**Play/Pause button — Type A:**
```
Size: 32×32px, rounded-lg
Background: #2B2B2B
Icon: Play/Pause from Lucide, 16px, color #93A571
Hover background: #3A3A3A
Icon color stays #93A571 on hover
```

**Frame navigation (< >) — Type B:**
```
Icon: ChevronLeft / ChevronRight, 16px
Size: 28×28px, no background container
Default: #9F9F9F
Hover: #D1A4A3
```

**Undo / Redo — Type B:**
```
Icon: RotateCcw / RotateCw from Lucide, 16px
Size: 28×28px, no background container
Default: #9F9F9F
Hover: #D1A4A3
```

**Onion Skin — Type B (special, see Icon System section):**
```
Size: 32×32px, rounded-lg
Background: #2B2B2B (off) / rgba(209,164,163,0.12) (on)
Icon: 16px
Off: #9F9F9F | On: #D1A4A3
```

**"+ Add Keyframe" button:**
```
Border: 1px solid #93A571
Border-radius: 8px
Background: transparent
Color: #93A571
Font-size: 13px, font-weight: 500
Height: 30px, padding: 0 12px
Hover: border-color #D1A4A3, color #D1A4A3
```

**Settings gear — Type B:**
```
Icon: Settings from Lucide, 16px
Size: 28×28px, rounded-md
Default: #9F9F9F
Hover: #D1A4A3
Active (popover is open): #D1A4A3 — stays pink until popover is closed
Background when active: rgba(209,164,163,0.10)
```

---

## Settings Popover

Positioned anchored to the bottom-right, rising above the toolbar:

```
Position: absolute bottom-[60px] right-4
Width: 272px
Background: #262422
Border-radius: 10px
Border: 1px solid #2B2B2B
Padding: 14px 16px
Box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45)
Display: flex flex-col gap-3
```

**Volume row:**
```
Icon: Volume2 from Lucide, 16px, color #93A571 (Type A — static olive)
Slider: width: 100%, height: 3px
  Track background: #2B2B2B
  Fill/progress: #D1A4A3
  Thumb: 12px circle, background #F5F5F4, no border
```

**Quality / Playback Speed rows:**
```
Layout: flex justify-between items-center
Label: text-sm text-[#93A571]
Dropdown select:
  Background: #2B2B2B
  Border: 1px solid #3A3836
  Border-radius: 6px
  Color: #F5F5F4
  Font-size: 13px
  Padding: 4px 10px
  Appearance: none (custom arrow icon using ChevronDown Lucide 12px)
```

---

## Timeline Panel

Slides up from the toolbar. Uses a CSS translate animation:

```
Transform: translateY(100%) when closed → translateY(0) when open
Transition: transform 250ms cubic-bezier(0.4, 0, 0.2, 1)

Background: #1E1D1C
Border-top: 1px solid #2B2B2B
Padding: 12px 0 12px 0
```

**Timeline scrubber bar (top of panel):**
```
Height: 3px
Background: #2B2B2B
Progress fill: #D1A4A3
Thumb indicator: 10px circle, #D1A4A3
Margin: 0 16px 12px 16px
```

**Track row layout:**
```
Left label column: width 160px, px-4
  Track name (e.g. "Keyframes"): text-sm text-[#93A571]
  Video/audio track name: text-sm text-[#D1A4A3]
Right content: overflow-x scroll, flex gap-2

YouTube video bar (the solid bar representing video duration):
  Background: #C2D7AF  ← one of the only two uses of this color
```

**Keyframe tile:**
```
Min-width: 112px
Height: 66px
Background: #C2D7AF  ← one of the only two uses of this color
Border-radius: 6px
Border: 1px solid rgba(0, 0, 0, 0.08)
Overflow: hidden

Selected state:
  Border: 2px solid #D1A4A3
  Box-shadow: 0 0 0 1px #D1A4A3

Label below tile (timestamp):
  Text-size: 11px, color: #93A571, text-align: center, mt-1
```

**"+ Add video" button:**
```
Height: 66px
Width: 112px
Border: 1px dashed #93A571
Border-radius: 6px
Background: transparent
Color: #93A571
Font-size: 13px
Hover: border-color #D1A4A3, color #F5F5F4, background #262422
```

---

## Modals (All)

```
Backdrop: fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50

Card:
  Background: #262422
  Border: 1px solid #2B2B2B
  Border-radius: 12px
  Padding: 24px
  Box-shadow: 0 24px 48px rgba(0, 0, 0, 0.5)

  Simple dialog max-width: 400px
  Export modal max-width: 840px
```

**Button system:**

| Type | Style |
|---|---|
| Primary | `bg-[#D1A4A3] text-[#151514] hover:bg-[#C4938F] h-9 px-4 rounded-lg text-sm font-medium transition-colors` |
| Ghost | `border border-[#2B2B2B] text-[#F5F5F4] hover:bg-[#2B2B2B] h-9 px-4 rounded-lg text-sm transition-colors` |
| Destructive | `border border-[#E87070] text-[#E87070] hover:bg-[#E87070]/10 h-9 px-4 rounded-lg text-sm transition-colors` |
| Disabled | add `opacity-40 pointer-events-none` to any button variant |

**Text input:**
```
Background: #1E1D1C
Border: 1px solid #2B2B2B
Border-radius: 8px
Color: #F5F5F4
Font-size: 14px
Padding: 8px 12px
Height: 38px
Focus: border-color #D1A4A3, outline: none, ring: none
Placeholder color: #9F9F9F  ← placeholder is one of the few uses of #9F9F9F
```

---

## Toast Notification (minimal)

For "Saved ✓" and error messages:

```
Position: fixed bottom-[72px] left-1/2 -translate-x-1/2
Background: #262422
Border: 1px solid #93A571
Border-radius: 8px
Padding: 8px 16px
Font-size: 13px
Color: #F5F5F4
Box-shadow: 0 4px 16px rgba(0,0,0,0.4)
Auto-dismiss: after 2 seconds
Animation: fade-in 150ms, fade-out 150ms before dismiss
```

---

## Global Transitions

Unless specified otherwise:
```
transition: colors 150ms ease-out   (for color/background/border changes)
transition: transform 200ms ease-out (for open/close, rotate)
```

No spring, no bounce, no overshooting.

---

## Constraints

- Do NOT redesign `ExportModal.tsx` structure — update colors only using tokens above
- Do NOT add any gradients, glow effects, or blur on the main UI (backdrop-blur on modals only)
- Do NOT change any canvas, drawing, or video functionality
- Remove ALL instances of the current `#090d16` dark blue background and replace with `#151514`
- Replace any cold gray tones (`#374151`, `bg-gray-700`, etc.) with the warm surface tokens
- `#9F9F9F` is used ONLY for: disabled/muted states, placeholder text, and truly inactive elements. Do NOT use it as a default icon or label color — use `#93A571` instead
- `#C2D7AF` is used ONLY for: keyframe tile backgrounds, and the YouTube video duration bar in the timeline. Do not use it anywhere else
- `#93A571` is the workhorse secondary color — base icons (Type A), secondary labels, outline strokes, interactive borders in default state
- Every icon must be explicitly classified as **Type A** (olive, static) or **Type B** (gray → pink on hover/active). Never mix the behaviors. When in doubt, refer to the Icon System section.
- Google Sans must be used for ALL text — no Inter, no system-ui fallback in the primary stack
- Do NOT introduce any new external dependencies for the design system
