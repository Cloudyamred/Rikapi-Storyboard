import type { StoryboardProject, VideoMetadata, CanvasFrame, Layer, ReferenceImage } from '../types';

export const DEFAULT_LAYER_ID = 'layer-1';

const AUTOSAVE_KEY = 'rikapi-autosave';
const AUTOSAVE_TIMESTAMP_KEY = 'rikapi-autosave-timestamp';

export function migrateProject(raw: any): StoryboardProject {
  if (!raw || typeof raw !== 'object') {
    return {
      version: '1.0',
      appName: 'Rikapi Storyboard',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      projectName: 'untitled-storyboard',
      video: null,
      keyframes: [],
      layers: [
        { id: DEFAULT_LAYER_ID, name: 'Layer 1', visible: true, locked: false, opacity: 1, order: 0 }
      ],
      activeLayerId: DEFAULT_LAYER_ID,
    };
  }

  const defaultLayers: Layer[] = [
    { id: DEFAULT_LAYER_ID, name: 'Layer 1', visible: true, locked: false, opacity: 1, order: 0 }
  ];

  // Detect old format: keyframes[n].strokes is an array
  const needsMigration = Array.isArray(raw.keyframes?.[0]?.strokes);

  if (needsMigration) {
    return {
      ...raw,
      layers: raw.layers ?? defaultLayers,
      activeLayerId: raw.activeLayerId ?? DEFAULT_LAYER_ID,
      keyframes: (raw.keyframes ?? []).map((frame: any) => ({
        ...frame,
        strokes: {
          [DEFAULT_LAYER_ID]: Array.isArray(frame.strokes) ? frame.strokes : [],
        },
      })),
    };
  }

  // New format — ensure layers and activeLayerId exist (safety fallback)
  const layers: Layer[] = raw.layers && raw.layers.length > 0 ? raw.layers : defaultLayers;
  const activeLayerId: string = raw.activeLayerId ?? layers[0]?.id ?? DEFAULT_LAYER_ID;

  // Ensure every keyframe has strokes as an object
  const keyframes = (raw.keyframes ?? []).map((frame: any) => {
    let strokes = frame.strokes;
    if (Array.isArray(strokes)) {
      strokes = { [DEFAULT_LAYER_ID]: strokes };
    } else if (!strokes || typeof strokes !== 'object') {
      strokes = { [DEFAULT_LAYER_ID]: [] };
    }
    return {
      ...frame,
      strokes,
    };
  });

  return {
    ...raw,
    layers,
    activeLayerId,
    keyframes,
  };
}

export function serializeProject(
  video: VideoMetadata | null,
  keyframes: CanvasFrame[],
  projectName: string,
  createdAt?: string,
  layers?: Layer[],
  activeLayerId?: string,
  referenceImages?: ReferenceImage[]
): StoryboardProject {
  const defaultLayers: Layer[] = [
    {
      id: DEFAULT_LAYER_ID,
      name: 'Layer 1',
      visible: true,
      locked: false,
      opacity: 1,
      order: 0,
    },
  ];
  return {
    version: '1.0',
    appName: 'Rikapi Storyboard',
    createdAt: createdAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    projectName,
    video,
    keyframes,
    layers: layers && layers.length > 0 ? layers : defaultLayers,
    activeLayerId: activeLayerId ?? (layers && layers[0]?.id) ?? DEFAULT_LAYER_ID,
    referenceImages: referenceImages || [],
  };
}

export function downloadProject(project: StoryboardProject): void {
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${project.projectName}.rika`;
  a.click();
  document.body.removeChild(a);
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
        const raw = JSON.parse(text);
        if (raw.appName !== 'Rikapi Storyboard') throw new Error('Invalid .rika file.');
        const migrated = migrateProject(raw);
        resolve(migrated);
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
    const parsed = JSON.parse(raw);
    const project = migrateProject(parsed);
    return { project, timestamp };
  } catch {
    return null;
  }
}

export function clearAutosave(): void {
  localStorage.removeItem(AUTOSAVE_KEY);
  localStorage.removeItem(AUTOSAVE_TIMESTAMP_KEY);
}
