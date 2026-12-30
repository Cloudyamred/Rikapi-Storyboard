# Rikapi Storyboard — Feature Overhaul: File System

## Project Context

You are working on **Rikapi Storyboard**, a professional web-based video annotation and storyboard tool built with React 19, TypeScript, Vite 8, and Tailwind CSS v4. The app currently uses Firebase Auth and Firestore — this is being **removed entirely**. The app is hosted on Google AI Studio.

All drawing state lives in `App.tsx`. Core types are in `/src/types/index.ts`. The existing export system (`ExportModal.tsx`) must not be changed.

---

## Task 1 — Remove Firebase Entirely

- Delete `/src/services/firebase.ts`
- Delete `/src/components/GoogleAccountGateModal.tsx`
- Remove the **Account** nav item from the header
- Remove `firebase` from `package.json` and all related imports across the codebase
- Do NOT remove the YouTube IFrame API integration — that stays

---

## Task 2 — Define the .rika File Format

Add `StoryboardProject` to `/src/types/index.ts`:

```typescript
export interface StoryboardProject {
  version: '1.0';
  appName: 'Rikapi Storyboard';
  createdAt: string;   // ISO 8601
  updatedAt: string;   // ISO 8601
  projectName: string; // user-defined filename (without extension)
  video: VideoMetadata | null;
  keyframes: CanvasFrame[];
}
```

The file is serialized as JSON and saved with a `.rika` extension. The Open dialog must only accept `.rika` files.

---

## Task 3 — Create `/src/services/fileSystem.ts`

```typescript
import type { StoryboardProject, VideoMetadata, CanvasFrame } from '../types';

const AUTOSAVE_KEY = 'rikapi-autosave';
const AUTOSAVE_TIMESTAMP_KEY = 'rikapi-autosave-timestamp';

export function serializeProject(
  video: VideoMetadata | null,
  keyframes: CanvasFrame[],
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
  };
}

export function downloadProject(project: StoryboardProject): void {
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${project.projectName}.rika`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function openProject(): Promise<StoryboardProject> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.rika';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return reject(new Error('No file selected'));
      if (!file.name.endsWith('.rika')) return reject(new Error('Invalid file type. Only .rika files are supported.'));
      try {
        const text = await file.text();
        const project = JSON.parse(text) as StoryboardProject;
        if (project.appName !== 'Rikapi Storyboard') throw new Error('Invalid .rika file.');
        resolve(project);
      } catch {
        reject(new Error('Could not read file. The .rika file may be corrupted.'));
      }
    };
    input.click();
  });
}

export function autosaveToLocalStorage(project: StoryboardProject): void {
  try {
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(project));
    localStorage.setItem(AUTOSAVE_TIMESTAMP_KEY, new Date().toISOString());
  } catch {
    // localStorage full or unavailable — fail silently
  }
}

export function loadAutosave(): { project: StoryboardProject; timestamp: string } | null {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    const timestamp = localStorage.getItem(AUTOSAVE_TIMESTAMP_KEY);
    if (!raw || !timestamp) return null;
    const project = JSON.parse(raw) as StoryboardProject;
    return { project, timestamp };
  } catch {
    return null;
  }
}

export function clearAutosave(): void {
  localStorage.removeItem(AUTOSAVE_KEY);
  localStorage.removeItem(AUTOSAVE_TIMESTAMP_KEY);
}
```

---

## Task 4 — App State Changes in `App.tsx`

Add these new state variables:

```typescript
const [projectName, setProjectName] = useState<string>('untitled-storyboard');
const [projectCreatedAt, setProjectCreatedAt] = useState<string | null>(null);
// null = never saved as .rika file; string = filename stem of last saved .rika

const [isSaved, setIsSaved] = useState<boolean>(false);
// false = there are unsaved changes; true = state matches last save
```

Mark `isSaved = false` on any of these events:
- Video loaded
- Keyframe added, deleted, renamed, or reordered
- Any stroke committed to a canvas frame

Mark `isSaved = true` after a successful Save or Save Project action.

---

## Task 5 — Autosave System in `App.tsx`

```typescript
// Autosave every 30 seconds
useEffect(() => {
  const interval = setInterval(() => {
    const project = serializeProject(video, keyframes, projectName, projectCreatedAt ?? undefined);
    autosaveToLocalStorage(project);
  }, 30_000);
  return () => clearInterval(interval);
}, [video, keyframes, projectName, projectCreatedAt]);

// Also autosave immediately on meaningful state change
useEffect(() => {
  if (keyframes.length === 0 && !video) return;
  const project = serializeProject(video, keyframes, projectName, projectCreatedAt ?? undefined);
  autosaveToLocalStorage(project);
}, [keyframes, video]);
```

On app mount, check for autosave and show `SessionRecoveryModal` if found.

---

## Task 6 — `beforeunload` Warning in `App.tsx`

```typescript
useEffect(() => {
  const handler = (e: BeforeUnloadEvent) => {
    if (!isSaved && (keyframes.length > 0 || video !== null)) {
      e.preventDefault();
      e.returnValue = '';
    }
  };
  window.addEventListener('beforeunload', handler);
  return () => window.removeEventListener('beforeunload', handler);
}, [isSaved, keyframes, video]);
```

> **Note:** Modern browsers display their own generic "Leave site?" dialog for `beforeunload`. It is impossible to customize the text or add a Save button here — this is a browser security restriction. The autosave system provides the actual data protection.

---

## Task 7 — File Menu in Header (App.tsx)

Replace the existing File menu dropdown with the following items and behaviors:

| Item | Behavior |
|---|---|
| **New Storyboard** | If `!isSaved` and there's data, show `UnsavedChangesModal`. On confirm: clear video, keyframes, reset projectName to `'untitled-storyboard'`, setIsSaved(false), clearAutosave() |
| **Add YouTube Video** | Open existing `VideoSearchModal` — no change |
| **Open…** | Call `openProject()`. On success: load video + keyframes into state, setProjectName(project.projectName), setProjectCreatedAt(project.createdAt), setIsSaved(true). On error: show toast with error message |
| **Save** | If `projectCreatedAt === null`: trigger Save Project flow. If already saved: re-download with same projectName, call autosaveToLocalStorage, setIsSaved(true), show toast "Saved ✓" for 2 seconds |
| **Save Project** | Open `SaveProjectModal` with default name = video title (sanitized) or `'untitled-storyboard'`. On confirm: call downloadProject, setProjectName, setProjectCreatedAt(now), setIsSaved(true), autosaveToLocalStorage |
| **Export >** | Open existing `ExportModal` — no change |

**Export >** item should render in `#C2D7AF` (sage green) to distinguish it visually.

---

## Task 8 — New Component: `SessionRecoveryModal.tsx`

```typescript
interface Props {
  isOpen: boolean;
  timestamp: string; // ISO 8601 — display as relative time e.g. "5 minutes ago"
  onRestore: () => void;
  onDiscard: () => void;
}
```

Content:
- Title: **"Recover unsaved session?"**
- Body: `"We found a session from [relative timestamp]. Restore it to continue where you left off."`
- **Restore Session** (primary button)
- **Start Fresh** (ghost/secondary button)

Use a simple relative time formatter (no external library needed):

```typescript
function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} minute${mins > 1 ? 's' : ''} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  return `${Math.floor(hours / 24)} day(s) ago`;
}
```

---

## Task 9 — New Component: `UnsavedChangesModal.tsx`

```typescript
interface Props {
  isOpen: boolean;
  onSave: () => void;       // triggers Save flow, then continues
  onDiscard: () => void;    // continues without saving
  onCancel: () => void;     // abort the action entirely
}
```

Content:
- Title: **"Unsaved changes"**
- Body: `"You have unsaved changes. Save your project before continuing?"`
- **Save** (primary)
- **Discard** (destructive — text color `#E87070`)
- **Cancel** (ghost)

---

## Task 10 — New Component: `SaveProjectModal.tsx`

```typescript
interface Props {
  isOpen: boolean;
  defaultName: string;
  onConfirm: (projectName: string) => void;
  onCancel: () => void;
}
```

Content:
- Title: **"Save project"**
- Text input pre-filled with `defaultName`. Shows `.rika` as a non-editable suffix label beside the input.
- **Save** (primary, disabled if input is empty)
- **Cancel** (ghost)

Sanitize the input: strip special characters except hyphens and underscores.

---

## Constraints

- Do NOT modify `ExportModal.tsx`, `DrawingCanvas.tsx`, `VideoPlayer.tsx`, or `KeyframeTimeline.tsx`
- Do NOT change any existing keyboard shortcuts
- Do NOT change the export pipeline
- Keep all existing TypeScript types — only extend `index.ts`
- All error states should show a dismissible toast (use existing toast pattern if present, or create a minimal one)
