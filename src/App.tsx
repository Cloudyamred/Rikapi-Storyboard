/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  PenTool,
  Eraser,
  Layers as LayersIcon,
  FilePlus,
  Video,
  FolderOpen,
  Save,
  FileDown,
  ChevronRight,
  Check,
  AlertCircle,
  X,
} from 'lucide-react';

import {
  DrawingStroke,
  DrawingTool,
  VideoInfo,
  CanvasFrame,
  Point,
  StoryboardProject,
  Layer,
  ReferenceImage,
  EraserMode,
} from './types';
import { CURATED_VIDEOS } from './services/youtube';
import {
  DEFAULT_LAYER_ID,
  serializeProject,
  downloadProject,
  openProject,
  autosaveToLocalStorage,
  loadAutosave,
  clearAutosave,
} from './services/fileSystem';

import { VideoPlayer } from './components/VideoPlayer';
import { DrawingCanvas } from './components/DrawingCanvas';
import { BottomFooter } from './components/BottomFooter';
import { LayerPanel } from './components/LayerPanel';
import { Tooltip } from './components/Tooltip';
import { SettingsPopover } from './components/SettingsPopover';
import { ExportModal } from './components/ExportModal';
import { VideoSearchModal } from './components/VideoSearchModal';
import { TextInputModal } from './components/TextInputModal';
import { SessionRecoveryModal } from './components/SessionRecoveryModal';
import { UnsavedChangesModal } from './components/UnsavedChangesModal';
import { SaveProjectModal, sanitizeProjectName } from './components/SaveProjectModal';
import { AboutModal } from './components/AboutModal';
import { CanvasReferenceOverlay } from './components/CanvasReferenceOverlay';
import { ReferenceManagerModal } from './components/ReferenceManagerModal';
import { PenIsland } from './components/PenIsland';
import { EraserIsland } from './components/EraserIsland';
import { WelcomeModal } from './components/WelcomeModal';
import { SpotlightTour } from './components/SpotlightTour';
import { MobileBlockScreen } from './components/MobileBlockScreen';

export default function App() {
  // Video state
  const [currentVideo, setCurrentVideo] = useState<VideoInfo>(CURATED_VIDEOS[0]);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(80);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [quality, setQuality] = useState('1080p HD');

  const seekFnRef = useRef<((time: number) => void) | null>(null);
  const togglePlayFnRef = useRef<(() => void) | null>(null);
  const stepTimeFnRef = useRef<((delta: number) => void) | null>(null);

  // Global Layer System State
  const [layers, setLayers] = useState<Layer[]>([
    {
      id: DEFAULT_LAYER_ID,
      name: 'Layer 1',
      visible: true,
      locked: false,
      opacity: 1,
      order: 0,
    },
  ]);
  const [activeLayerId, setActiveLayerId] = useState<string>(DEFAULT_LAYER_ID);
  const [isLayerPanelOpen, setIsLayerPanelOpen] = useState(false);

  // Reference images state (draggable & resizable tabs)
  const [references, setReferences] = useState<ReferenceImage[]>([]);
  const [isReferenceModalOpen, setIsReferenceModalOpen] = useState(false);
  const [activeTransformId, setActiveTransformId] = useState<string | null>(null);
  const [isVideoTrackVisible, setIsVideoTrackVisible] = useState(true);

  // Multi-canvas frame state
  const [frames, setFrames] = useState<CanvasFrame[]>([
    {
      id: 'frame_1',
      name: 'Canvas 1',
      timestamp: 0,
      formattedTime: '00:00',
      strokes: { [DEFAULT_LAYER_ID]: [] },
      createdAt: Date.now(),
    },
  ]);
  const [activeFrameId, setActiveFrameId] = useState<string>('frame_1');
  const [isOnionSkinActive, setIsOnionSkinActive] = useState(false);
  const [isTimelineOpen, setIsTimelineOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // File System & Project state
  const [projectName, setProjectName] = useState<string>('untitled-storyboard');
  const [projectCreatedAt, setProjectCreatedAt] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState<boolean>(false);

  // Modals & Menu state
  const [isFileMenuOpen, setIsFileMenuOpen] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isWelcomeOpen, setIsWelcomeOpen] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [hasActiveProject, setHasActiveProject] = useState(false);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [isUnsavedChangesModalOpen, setIsUnsavedChangesModalOpen] = useState(false);
  const [pendingActionAfterUnsaved, setPendingActionAfterUnsaved] = useState<(() => void) | null>(null);
  const [recoverySession, setRecoverySession] = useState<{ project: StoryboardProject; timestamp: string } | null>(null);

  // Toast notification state
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info', durationMs = 2000) => {
    if (toastTimeoutRef.current) {
      window.clearTimeout(toastTimeoutRef.current);
    }
    setToast({ message, type });
    toastTimeoutRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, durationMs);
  }, []);

  // Drawing tools state
  const [tool, setTool] = useState<DrawingTool>('pen');
  const [color, setColor] = useState('#D1A4A3');
  const [strokeWidth, setStrokeWidth] = useState(5);
  const [isDrawMode, setIsDrawMode] = useState(true);

  // Pen & Eraser popup island state
  const [isPenIslandOpen, setIsPenIslandOpen] = useState(false);
  const [isEraserIslandOpen, setIsEraserIslandOpen] = useState(false);
  const [eraserMode, setEraserMode] = useState<EraserMode>('brush');
  const [eraserSize, setEraserSize] = useState<number>(14);
  const [pressureEnabled, setPressureEnabled] = useState<boolean>(true);

  // Per (frameId:layerId) desync-proof Undo/Redo history
  const historyMapRef = useRef<{ [key: string]: { stack: DrawingStroke[][]; index: number } }>({});
  const [, setHistoryVersion] = useState(0);

  // Canvas size references
  const [referenceDimensions, setReferenceDimensions] = useState({ width: 1280, height: 720 });
  const handleReferenceDimensionsChange = useCallback((w: number, h: number) => {
    setReferenceDimensions((prev) => {
      if (prev.width === w && prev.height === h) return prev;
      return { width: w, height: h };
    });
  }, []);

  // Standard Modals state
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [textModalPos, setTextModalPos] = useState<Point | null>(null);

  const fileMenuRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<HTMLDivElement>(null);
  const penIslandRef = useRef<HTMLDivElement>(null);
  const eraserIslandRef = useRef<HTMLDivElement>(null);
  const layerPanelRef = useRef<HTMLDivElement>(null);
  const penButtonRef = useRef<HTMLButtonElement>(null);
  const eraserButtonRef = useRef<HTMLButtonElement>(null);
  const layerButtonRef = useRef<HTMLButtonElement>(null);

  // Close menus on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (fileMenuRef.current && !fileMenuRef.current.contains(target)) {
        setIsFileMenuOpen(false);
      }
      if (settingsRef.current && !settingsRef.current.contains(target)) {
        setIsSettingsOpen(false);
      }
      if (
        penIslandRef.current &&
        !penIslandRef.current.contains(target) &&
        !penButtonRef.current?.contains(target)
      ) {
        setIsPenIslandOpen(false);
      }
      if (
        eraserIslandRef.current &&
        !eraserIslandRef.current.contains(target) &&
        !eraserButtonRef.current?.contains(target)
      ) {
        setIsEraserIslandOpen(false);
      }
      if (
        layerPanelRef.current &&
        !layerPanelRef.current.contains(target) &&
        !layerButtonRef.current?.contains(target)
      ) {
        setIsLayerPanelOpen(false);
      }
    };
    if (isFileMenuOpen || isSettingsOpen || isPenIslandOpen || isEraserIslandOpen || isLayerPanelOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
      return () => document.removeEventListener('mousedown', handleOutsideClick);
    }
  }, [isFileMenuOpen, isSettingsOpen, isPenIslandOpen, isEraserIslandOpen, isLayerPanelOpen]);

  // Format seconds to mm:ss
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = Math.floor(secs % 60);
    return `${mins < 10 ? '0' : ''}${mins}:${rem < 10 ? '0' : ''}${rem}`;
  };

  const currentTimeRef = useRef(currentTime);
  currentTimeRef.current = currentTime;

  const framesRef = useRef(frames);
  framesRef.current = frames;

  // High-frequency playback synchronization callback
  const handleTimeUpdate = useCallback((time: number, dur: number) => {
    setCurrentTime(time);
    if (dur > 0) setDuration(dur);
  }, []);

  const handleSeekRequested = useCallback((seek: (time: number) => void) => {
    seekFnRef.current = seek;
  }, []);

  const handleTogglePlayRequested = useCallback((toggle: () => void) => {
    togglePlayFnRef.current = toggle;
  }, []);

  const handleStepTimeRequested = useCallback((step: (delta: number) => void) => {
    stepTimeFnRef.current = step;
  }, []);

  const handleToggleDrawMode = useCallback(() => {
    setIsDrawMode((prev) => !prev);
  }, []);

  // Find active frame and previous frame for onion skinning
  const activeFrameIndex = frames.findIndex((f) => f.id === activeFrameId);
  const activeFrame = frames[activeFrameIndex] || frames[0];
  const previousFrame = activeFrameIndex > 0 ? frames[activeFrameIndex - 1] : null;

  // Autosave System & Mount Recovery
  useEffect(() => {
    const saved = loadAutosave();
    if (saved && (saved.project.keyframes.length > 0 || saved.project.video)) {
      setRecoverySession(saved);
    } else {
      // Clean session (not recovered): start with welcome banner
      setIsWelcomeOpen(true);
    }
  }, []);

  // Autosave every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      const project = serializeProject(currentVideo, frames, projectName, projectCreatedAt ?? undefined, layers, activeLayerId, references);
      autosaveToLocalStorage(project);
    }, 30_000);
    return () => clearInterval(interval);
  }, [currentVideo, frames, projectName, projectCreatedAt, layers, activeLayerId, references]);

  // Autosave on meaningful change
  useEffect(() => {
    if (frames.length === 0 && !currentVideo) return;
    const project = serializeProject(currentVideo, frames, projectName, projectCreatedAt ?? undefined, layers, activeLayerId, references);
    autosaveToLocalStorage(project);
  }, [currentVideo, frames, projectName, projectCreatedAt, layers, activeLayerId, references]);

  // Initialize history key if not present
  useEffect(() => {
    const key = `${activeFrameId}:${activeLayerId}`;
    if (!historyMapRef.current[key]) {
      const frameStrokes = activeFrame?.strokes;
      const initialStrokes =
        frameStrokes && !Array.isArray(frameStrokes)
          ? frameStrokes[activeLayerId] || []
          : [];
      historyMapRef.current[key] = {
        stack: [initialStrokes],
        index: 0,
      };
      setHistoryVersion((v) => v + 1);
    }
  }, [activeFrameId, activeLayerId, activeFrame]);

  // Stroke change handler (multi-layer dictionary)
  const handleStrokesChange = useCallback(
    (newStrokes: { [layerId: string]: DrawingStroke[] }) => {
      setIsSaved(false);

      const key = `${activeFrameId}:${activeLayerId}`;
      const layerStrokes = newStrokes[activeLayerId] || [];
      const currentEntry = historyMapRef.current[key] || { stack: [[]], index: 0 };
      const nextStack = currentEntry.stack.slice(0, currentEntry.index + 1);
      nextStack.push(layerStrokes);

      historyMapRef.current[key] = {
        stack: nextStack,
        index: nextStack.length - 1,
      };
      setHistoryVersion((v) => v + 1);

      setFrames((prev) =>
        prev.map((frame) => (frame.id === activeFrameId ? { ...frame, strokes: newStrokes } : frame))
      );
    },
    [activeFrameId, activeLayerId]
  );

  // Undo / Redo scoped to active frame and active layer
  const activeHistoryKey = `${activeFrameId}:${activeLayerId}`;
  const activeHistoryEntry = historyMapRef.current[activeHistoryKey];
  const canUndo = activeHistoryEntry ? activeHistoryEntry.index > 0 : false;
  const canRedo = activeHistoryEntry ? activeHistoryEntry.index < activeHistoryEntry.stack.length - 1 : false;

  const handleUndo = useCallback(() => {
    const key = `${activeFrameId}:${activeLayerId}`;
    const entry = historyMapRef.current[key];
    if (entry && entry.index > 0) {
      const newIdx = entry.index - 1;
      entry.index = newIdx;
      const prevStrokes = entry.stack[newIdx];
      setHistoryVersion((v) => v + 1);
      setIsSaved(false);

      setFrames((prev) =>
        prev.map((frame) => {
          if (frame.id === activeFrameId) {
            const current = frame.strokes && !Array.isArray(frame.strokes) ? frame.strokes : {};
            return {
              ...frame,
              strokes: {
                ...current,
                [activeLayerId]: prevStrokes,
              },
            };
          }
          return frame;
        })
      );
    }
  }, [activeFrameId, activeLayerId]);

  const handleRedo = useCallback(() => {
    const key = `${activeFrameId}:${activeLayerId}`;
    const entry = historyMapRef.current[key];
    if (entry && entry.index < entry.stack.length - 1) {
      const newIdx = entry.index + 1;
      entry.index = newIdx;
      const nextStrokes = entry.stack[newIdx];
      setHistoryVersion((v) => v + 1);
      setIsSaved(false);

      setFrames((prev) =>
        prev.map((frame) => {
          if (frame.id === activeFrameId) {
            const current = frame.strokes && !Array.isArray(frame.strokes) ? frame.strokes : {};
            return {
              ...frame,
              strokes: {
                ...current,
                [activeLayerId]: nextStrokes,
              },
            };
          }
          return frame;
        })
      );
    }
  }, [activeFrameId, activeLayerId]);

  const handleClearCurrentCanvas = useCallback(() => {
    const emptyStrokes = {
      ...(activeFrame?.strokes && !Array.isArray(activeFrame.strokes) ? activeFrame.strokes : {}),
      [activeLayerId]: [],
    };
    handleStrokesChange(emptyStrokes);
    setIsEraserIslandOpen(false);
    showToast('Canvas frame cleared', 'info');
  }, [activeFrame, activeLayerId, handleStrokesChange, showToast]);

  // Layer Management
  const handleAddLayer = useCallback(() => {
    setIsSaved(false);
    setLayers((prev) => {
      const nextOrder = prev.length;
      const newLayerId = `layer-${Date.now()}`;
      const newLayer: Layer = {
        id: newLayerId,
        name: `Layer ${prev.length + 1}`,
        visible: true,
        locked: false,
        opacity: 1,
        order: nextOrder,
      };
      setActiveLayerId(newLayerId);
      return [...prev, newLayer];
    });
    showToast('Added new layer', 'info');
  }, [showToast]);

  const handleDeleteLayer = useCallback(
    (id: string) => {
      setLayers((prev) => {
        if (prev.length <= 1) return prev;
        const filtered = prev.filter((l) => l.id !== id);
        if (activeLayerId === id) {
          const fallback = filtered[filtered.length - 1]?.id || DEFAULT_LAYER_ID;
          setActiveLayerId(fallback);
        }
        return filtered;
      });

      // Remove strokes for this layer from all frames
      setFrames((prev) =>
        prev.map((f) => {
          if (!f.strokes || Array.isArray(f.strokes)) return f;
          const updated = { ...f.strokes };
          delete updated[id];
          return { ...f, strokes: updated };
        })
      );
      setIsSaved(false);
      showToast('Layer deleted', 'info');
    },
    [activeLayerId, showToast]
  );

  const handleUpdateLayer = useCallback((id: string, updates: Partial<Layer>) => {
    setIsSaved(false);
    setLayers((prev) =>
      prev.map((l) => (l.id === id ? { ...l, ...updates } : l))
    );
  }, []);

  // Text annotation handler (commits to active layer)
  const handleAddText = useCallback(
    (text: string, position: Point) => {
      const activeLayer = layers.find((l) => l.id === activeLayerId);
      if (activeLayer?.locked) {
        showToast('Active layer is locked', 'error');
        setTextModalPos(null);
        return;
      }

      const textStroke: DrawingStroke = {
        id: `stroke_${Date.now()}`,
        tool: 'text',
        color,
        width: 16,
        opacity: 1,
        points: [position],
        text,
      };

      const currentStrokes =
        activeFrame?.strokes && !Array.isArray(activeFrame.strokes)
          ? activeFrame.strokes
          : {};
      const layerStrokes = currentStrokes[activeLayerId] || [];
      const updated = {
        ...currentStrokes,
        [activeLayerId]: [...layerStrokes, textStroke],
      };
      handleStrokesChange(updated);
      setTextModalPos(null);
    },
    [activeFrame, activeLayerId, color, handleStrokesChange, layers, showToast]
  );

  // Keyframe management handlers
  const handleAddNewFrame = useCallback(() => {
    setIsSaved(false);
    const time = currentTimeRef.current;
    const newFrameId = `frame_${Date.now()}`;
    const newFrameNumber = framesRef.current.length + 1;
    const initialStrokes: { [layerId: string]: DrawingStroke[] } = {};
    layers.forEach((l) => {
      initialStrokes[l.id] = [];
    });

    const newFrame: CanvasFrame = {
      id: newFrameId,
      name: `Canvas ${newFrameNumber}`,
      timestamp: time,
      formattedTime: formatTime(time),
      strokes: initialStrokes,
      createdAt: Date.now(),
    };

    setFrames((prev) => {
      const next = [...prev, newFrame].sort((a, b) => a.timestamp - b.timestamp);
      return next;
    });
    setActiveFrameId(newFrameId);
    showToast(`Added Keyframe #${newFrameNumber} at ${formatTime(time)}`, 'info');
  }, [layers, showToast]);

  const handleDuplicateFrame = useCallback(
    (id: string) => {
      setIsSaved(false);
      const source = frames.find((f) => f.id === id);
      if (!source) return;

      const newFrameId = `frame_${Date.now()}`;
      const duplicate: CanvasFrame = {
        ...source,
        id: newFrameId,
        name: `${source.name} (Copy)`,
        strokes: JSON.parse(JSON.stringify(source.strokes || {})),
        createdAt: Date.now(),
      };

      setFrames((prev) => {
        const idx = prev.findIndex((f) => f.id === id);
        const next = [...prev];
        next.splice(idx + 1, 0, duplicate);
        return next;
      });
      setActiveFrameId(newFrameId);
      showToast(`Duplicated ${source.name}`, 'info');
    },
    [frames, showToast]
  );

  const handleDeleteFrame = useCallback(
    (id: string) => {
      if (frames.length <= 1) return;
      setIsSaved(false);
      const filtered = frames.filter((f) => f.id !== id);
      setFrames(filtered);
      if (activeFrameId === id) {
        setActiveFrameId(filtered[0]?.id || 'frame_1');
      }
      showToast('Keyframe removed', 'info');
    },
    [activeFrameId, frames, showToast]
  );

  const handleSelectFrame = useCallback((id: string) => {
    setActiveFrameId(id);
  }, []);

  const handlePrevFrame = useCallback(() => {
    const curIdx = framesRef.current.findIndex((f) => f.id === activeFrameId);
    if (curIdx > 0) {
      const prevFrame = framesRef.current[curIdx - 1];
      setActiveFrameId(prevFrame.id);
      seekFnRef.current?.(prevFrame.timestamp);
    } else {
      stepTimeFnRef.current?.(-1);
    }
  }, [activeFrameId]);

  const handleNextFrame = useCallback(() => {
    const curIdx = framesRef.current.findIndex((f) => f.id === activeFrameId);
    if (curIdx >= 0 && curIdx < framesRef.current.length - 1) {
      const nextFrame = framesRef.current[curIdx + 1];
      setActiveFrameId(nextFrame.id);
      seekFnRef.current?.(nextFrame.timestamp);
    } else {
      stepTimeFnRef.current?.(1);
    }
  }, [activeFrameId]);

  // Project reset & Open/Save handlers
  const performResetProject = useCallback(() => {
    setCurrentVideo(CURATED_VIDEOS[0]);
    const defaultLayer: Layer = {
      id: DEFAULT_LAYER_ID,
      name: 'Layer 1',
      visible: true,
      locked: false,
      opacity: 1,
      order: 0,
    };
    setLayers([defaultLayer]);
    setActiveLayerId(DEFAULT_LAYER_ID);

    const initialFrame: CanvasFrame = {
      id: 'frame_1',
      name: 'Canvas 1',
      timestamp: 0,
      formattedTime: '00:00',
      strokes: { [DEFAULT_LAYER_ID]: [] },
      createdAt: Date.now(),
    };
    setFrames([initialFrame]);
    setActiveFrameId(initialFrame.id);
    setReferences([]);
    historyMapRef.current = {};
    setHistoryVersion((v) => v + 1);

    setProjectName('untitled-storyboard');
    setProjectCreatedAt(null);
    setIsSaved(false);
    setHasActiveProject(false);
    clearAutosave();
    setIsWelcomeOpen(true);
    showToast('New storyboard initialized', 'info');
  }, [showToast]);

  // Reference image handlers (upload, drag/resize update, delete, reorder, active/visible toggling)
  const handleUploadReference = useCallback(
    (file: File) => {
      setReferences((prev) => {
        if (prev.length >= 20) {
          showToast('Maximum of 20 reference images reached', 'error');
          return prev;
        }

        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = reader.result as string;
          const newRef: ReferenceImage = {
            id: `ref_${Date.now()}`,
            name: file.name,
            url: dataUrl,
            active: true,
            visible: true,
            opacity: 0.65,
            x: 48,
            y: 48,
            width: 260,
            height: 260,
            rotation: 0,
            locked: false,
            order: prev.length,
          };
          setActiveTransformId(newRef.id);
          // Deactivate others so newly uploaded reference is actively tracing on stage
          setReferences((current) => [
            ...current.map((r) => ({ ...r, active: false })),
            newRef,
          ]);
          setIsSaved(false);
          showToast(`Uploaded reference: ${file.name}`, 'info');
        };
        reader.readAsDataURL(file);
        return prev;
      });
    },
    [showToast]
  );

  const handleUpdateReference = useCallback((id: string, updates: Partial<ReferenceImage>) => {
    setIsSaved(false);
    setReferences((prev) => prev.map((r) => (r.id === id ? { ...r, ...updates } : r)));
  }, []);

  const handleDeleteReference = useCallback(
    (id: string) => {
      setIsSaved(false);
      setActiveTransformId((cur) => (cur === id ? null : cur));
      setReferences((prev) => {
        const remaining = prev.filter((r) => r.id !== id);
        if (prev.find((r) => r.id === id)?.active && remaining.length > 0) {
          const first = remaining[0];
          return remaining.map((r) => (r.id === first.id ? { ...r, active: true } : r));
        }
        return remaining;
      });
      showToast('Reference removed', 'info');
    },
    [showToast]
  );

  const handleToggleActiveReference = useCallback((id: string) => {
    setIsSaved(false);
    setReferences((prev) =>
      prev.map((r) => {
        if (r.id === id) {
          const nextActive = !r.active;
          return { ...r, active: nextActive, visible: nextActive ? true : r.visible };
        }
        return { ...r, active: false };
      })
    );
  }, []);

  const handleToggleVisibleReference = useCallback((id: string) => {
    setIsSaved(false);
    setReferences((prev) =>
      prev.map((r) => (r.id === id ? { ...r, visible: !r.visible } : r))
    );
  }, []);

  const handleReorderReferences = useCallback((sourceIdx: number, destIdx: number) => {
    setIsSaved(false);
    setReferences((prev) => {
      if (sourceIdx < 0 || sourceIdx >= prev.length || destIdx < 0 || destIdx >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(sourceIdx, 1);
      copy.splice(destIdx, 0, moved);
      return copy.map((item, idx) => ({ ...item, order: idx }));
    });
  }, []);

  const handleNewStoryboard = useCallback(() => {
    setIsFileMenuOpen(false);
    const hasData =
      frames.some((f) => {
        const s = f.strokes;
        if (Array.isArray(s)) return s.length > 0;
        if (s && typeof s === 'object') {
          return Object.values(s).some((arr) => Array.isArray(arr) && arr.length > 0);
        }
        return false;
      }) || frames.length > 1;

    if (!isSaved && hasData) {
      setPendingActionAfterUnsaved(() => performResetProject);
      setIsUnsavedChangesModalOpen(true);
    } else {
      performResetProject();
    }
  }, [frames, isSaved, performResetProject]);

  const handleOpenProject = useCallback(async () => {
    setIsFileMenuOpen(false);
    try {
      const project = await openProject();
      if (project.video) {
        setCurrentVideo(project.video);
      }
      if (project.layers && project.layers.length > 0) {
        setLayers(project.layers);
        setActiveLayerId(project.activeLayerId || project.layers[0].id);
      }
      if (project.keyframes && project.keyframes.length > 0) {
        setFrames(project.keyframes);
        const firstFrame = project.keyframes[0];
        setActiveFrameId(firstFrame.id);
        if (typeof firstFrame.timestamp === 'number') {
          seekFnRef.current?.(firstFrame.timestamp);
        }
      }
      if (project.referenceImages) {
        setReferences(project.referenceImages);
      } else {
        setReferences([]);
      }
      historyMapRef.current = {};
      setHistoryVersion((v) => v + 1);

      setProjectName(project.projectName || 'untitled-storyboard');
      setProjectCreatedAt(project.createdAt);
      setIsSaved(true);
      setHasActiveProject(true);
      setIsWelcomeOpen(false);
      autosaveToLocalStorage(project);
      showToast(`Opened "${project.projectName}.rika"`, 'success');
    } catch (err: unknown) {
      if (err instanceof Error && err.message !== 'No file selected') {
        showToast(err.message, 'error');
      }
    }
  }, [showToast]);

  const handleSave = useCallback(() => {
    setIsFileMenuOpen(false);
    if (projectCreatedAt === null) {
      setIsSaveModalOpen(true);
    } else {
      const project = serializeProject(currentVideo, frames, projectName, projectCreatedAt, layers, activeLayerId, references);
      downloadProject(project);
      autosaveToLocalStorage(project);
      setIsSaved(true);
      showToast('Saved ✓', 'success', 2000);
    }
  }, [currentVideo, frames, projectCreatedAt, projectName, layers, activeLayerId, references, showToast]);

  const handleSaveProjectPrompt = useCallback(() => {
    setIsFileMenuOpen(false);
    setIsSaveModalOpen(true);
  }, []);

  const handleConfirmSaveProject = useCallback(
    (chosenName: string) => {
      const now = new Date().toISOString();
      const created = projectCreatedAt ?? now;
      const project = serializeProject(currentVideo, frames, chosenName, created, layers, activeLayerId, references);
      downloadProject(project);
      setProjectName(chosenName);
      setProjectCreatedAt(created);
      setIsSaved(true);
      autosaveToLocalStorage(project);
      setIsSaveModalOpen(false);
      showToast('Saved ✓', 'success', 2000);

      if (pendingActionAfterUnsaved) {
        const next = pendingActionAfterUnsaved;
        setPendingActionAfterUnsaved(null);
        next();
      }
    },
    [currentVideo, frames, pendingActionAfterUnsaved, projectCreatedAt, layers, activeLayerId, references, showToast]
  );

  const handleRestoreAutosavedSession = useCallback(() => {
    if (!recoverySession) return;
    const { project } = recoverySession;
    if (project.video) {
      setCurrentVideo(project.video);
    }
    if (project.layers && project.layers.length > 0) {
      setLayers(project.layers);
      setActiveLayerId(project.activeLayerId || project.layers[0].id);
    }
    if (project.keyframes && project.keyframes.length > 0) {
      setFrames(project.keyframes);
      const first = project.keyframes[0];
      setActiveFrameId(first.id);
      if (typeof first.timestamp === 'number') {
        seekFnRef.current?.(first.timestamp);
      }
    }
    if (project.referenceImages) {
      setReferences(project.referenceImages);
    }
    historyMapRef.current = {};
    setHistoryVersion((v) => v + 1);

    setProjectName(project.projectName || 'untitled-storyboard');
    setProjectCreatedAt(project.createdAt);
    setIsSaved(true);
    setHasActiveProject(true);
    setIsWelcomeOpen(false);
    setRecoverySession(null);
    showToast('Session restored', 'success');
  }, [recoverySession, showToast]);

  const handleDiscardAutosavedSession = useCallback(() => {
    clearAutosave();
    setRecoverySession(null);
    setIsWelcomeOpen(true);
  }, []);

  const handleStartNewStoryboardFromWelcome = useCallback(
    (name: string, video: VideoInfo) => {
      setProjectName(name || 'Untitled Storyboard');
      setProjectCreatedAt(null);
      setIsSaved(false);
      setCurrentVideo(video);

      const initialStrokes: { [layerId: string]: DrawingStroke[] } = {};
      layers.forEach((l) => {
        initialStrokes[l.id] = [];
      });
      const initialFrame: CanvasFrame = {
        id: `frame_${Date.now()}`,
        name: 'Canvas 1',
        timestamp: 0,
        formattedTime: '00:00',
        strokes: initialStrokes,
        createdAt: Date.now(),
      };
      setFrames([initialFrame]);
      setActiveFrameId(initialFrame.id);
      setReferences([]);
      historyMapRef.current = {};
      setHistoryVersion((v) => v + 1);

      setHasActiveProject(true);
      setIsWelcomeOpen(false);
      showToast(`Started "${name || 'Untitled Storyboard'}"`, 'success');
    },
    [layers, showToast]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isInput =
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement;

      const isZKey = e.key?.toLowerCase() === 'z' || e.code === 'KeyZ';
      const isYKey = e.key?.toLowerCase() === 'y' || e.code === 'KeyY';

      // Capture Ctrl+Z / Cmd+Z for Undo
      if ((e.ctrlKey || e.metaKey) && isZKey && !isInput) {
        e.preventDefault();
        e.stopPropagation();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }

      // Capture Ctrl+Y / Cmd+Y for Redo
      if ((e.ctrlKey || e.metaKey) && isYKey && !isInput) {
        e.preventDefault();
        e.stopPropagation();
        handleRedo();
        return;
      }

      // Ctrl+S / Cmd+S for quick Save
      if ((e.ctrlKey || e.metaKey) && e.key?.toLowerCase() === 's' && !isInput) {
        e.preventDefault();
        e.stopPropagation();
        handleSave();
        return;
      }

      // Spacebar for play/pause toggle when not typing
      if (e.code === 'Space' && !isInput) {
        e.preventDefault();
        togglePlayFnRef.current?.();
        return;
      }

      if (
        isInput ||
        isSearchOpen ||
        isExportOpen ||
        isSaveModalOpen ||
        isUnsavedChangesModalOpen ||
        isAboutOpen ||
        isWelcomeOpen ||
        isTourOpen ||
        recoverySession !== null ||
        textModalPos !== null
      ) {
        return;
      }

      switch (e.key?.toLowerCase()) {
        case '[':
          handlePrevFrame();
          break;
        case ']':
          handleNextFrame();
          break;
        case 'n':
          handleAddNewFrame();
          break;
        case 'o':
          setIsOnionSkinActive((prev) => !prev);
          break;
        case 'p':
          setTool('pen');
          setIsDrawMode(true);
          break;
        case 'e':
          setTool('eraser');
          setIsDrawMode(true);
          break;
        case 'd':
          setIsDrawMode((prev) => !prev);
          break;
        case 't':
          setIsTimelineOpen((prev) => !prev);
          break;
        case 'escape':
          setIsPenIslandOpen(false);
          setIsEraserIslandOpen(false);
          setIsLayerPanelOpen(false);
          setIsFileMenuOpen(false);
          break;
        case '/':
          e.preventDefault();
          setIsSearchOpen(true);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [
    handleAddNewFrame,
    handleNextFrame,
    handlePrevFrame,
    handleRedo,
    handleSave,
    handleUndo,
    isAboutOpen,
    isExportOpen,
    isSaveModalOpen,
    isSearchOpen,
    isUnsavedChangesModalOpen,
    isWelcomeOpen,
    isTourOpen,
    recoverySession,
    textModalPos,
  ]);

  return (
    <div className="h-screen w-screen overflow-hidden app-bg flex flex-col font-sans select-none relative">
      {/* Toast Notification (minimal, bottom-[72px] left-1/2 -translate-x-1/2) */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-[72px] left-1/2 -translate-x-1/2 z-50 bg-[#262422] border border-[#93A571] rounded-lg px-4 py-2 text-[13px] text-[#F5F5F4] shadow-[0_4px_16px_rgba(0,0,0,0.4)] flex items-center gap-2 animate-in fade-in duration-150"
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-3.5 h-3.5 text-[#E87070] shrink-0" />
          ) : toast.type === 'success' ? (
            <Check className="w-3.5 h-3.5 text-[#93A571] shrink-0" />
          ) : (
            <span className="w-2 h-2 rounded-full bg-[#93A571] shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* ============================================================ */}
      {/* Header: matching footer subtle brown (#1C1B1A/85) & subtle line (#2B2B2B/70) */}
      {/* ============================================================ */}
      <header className="h-[44px] bg-[#1C1B1A]/85 backdrop-blur-2xl border-b border-[#2B2B2B]/70 shadow-[0_4px_24px_rgba(0,0,0,0.35)] px-4 flex items-center justify-between z-40 shrink-0 relative select-none" data-tour="header">
        {/* Left: [File · Account · About] gap-4 pl-4 */}
        <div className="flex items-center gap-4">
          {/* File Menu Button */}
          <div className="relative" ref={fileMenuRef} data-tour="file-menu">
            <button
              onClick={() => setIsFileMenuOpen((prev) => !prev)}
              className={`text-sm cursor-pointer transition-colors duration-150 ${
                isFileMenuOpen
                  ? 'text-[#D1A4A3]'
                  : 'text-[#9F9F9F] hover:text-[#D1A4A3]'
              }`}
            >
              File
            </button>

            {/* File Dropdown Menu: Frosted Glass Island matching layer spacing */}
            {isFileMenuOpen && (
              <div className="fixed left-4 top-[54px] w-[215px] bg-[#1E1D1C]/88 backdrop-blur-2xl border border-white/[0.08] rounded-[20px] shadow-[0_16px_40px_rgba(0,0,0,0.65)] z-50 flex flex-col divide-y divide-white/[0.08] overflow-hidden select-none animate-in fade-in zoom-in-95 duration-100">
                <button
                  onClick={() => {
                    setIsFileMenuOpen(false);
                    handleNewStoryboard();
                  }}
                  className="h-[42px] px-4.5 text-[15px] font-normal text-[#E6E4DF] hover:bg-white/[0.05] transition-colors text-left w-full cursor-pointer flex items-center"
                >
                  New Storyboard
                </button>

                <button
                  onClick={() => {
                    setIsFileMenuOpen(false);
                    setIsWelcomeOpen(true);
                  }}
                  className="h-[42px] px-4.5 text-[15px] font-normal text-[#E6E4DF] hover:bg-white/[0.05] transition-colors text-left w-full cursor-pointer flex items-center"
                >
                  Welcome Screen...
                </button>

                <button
                  onClick={() => {
                    setIsFileMenuOpen(false);
                    setIsSearchOpen(true);
                  }}
                  className="h-[42px] px-4.5 text-[15px] font-normal text-[#E6E4DF] hover:bg-white/[0.05] transition-colors text-left w-full cursor-pointer flex items-center"
                >
                  Add YouTube video
                </button>

                <button
                  onClick={() => {
                    setIsFileMenuOpen(false);
                    handleOpenProject();
                  }}
                  className="h-[42px] px-4.5 text-[15px] font-normal text-[#E6E4DF] hover:bg-white/[0.05] transition-colors text-left w-full cursor-pointer flex items-center"
                >
                  Open...
                </button>

                <button
                  onClick={() => {
                    setIsFileMenuOpen(false);
                    handleSave();
                  }}
                  className="h-[42px] px-4.5 text-[15px] font-normal text-[#E6E4DF] hover:bg-white/[0.05] transition-colors text-left w-full cursor-pointer flex items-center justify-between"
                >
                  <span>Save</span>
                  <span className="text-[11px] font-mono text-[#8E8A85]">⌘S</span>
                </button>

                <button
                  onClick={() => {
                    setIsFileMenuOpen(false);
                    handleSaveProjectPrompt();
                  }}
                  className="h-[42px] px-4.5 text-[15px] font-normal text-[#E6E4DF] hover:bg-white/[0.05] transition-colors text-left w-full cursor-pointer flex items-center"
                >
                  Save Project
                </button>

                <button
                  onClick={() => {
                    setIsFileMenuOpen(false);
                    setIsExportOpen(true);
                  }}
                  className="h-[42px] px-4.5 text-[15px] font-semibold text-[#93A571] hover:text-[#A8BE88] hover:bg-white/[0.05] transition-colors text-left w-full cursor-pointer flex items-center"
                >
                  Export &gt;
                </button>
              </div>
            )}
          </div>

          {/* About Button — Inactive Gray #9F9F9F, Hover/Active Pink #D1A4A3 */}
          <button
            onClick={() => setIsAboutOpen(true)}
            className={`text-sm cursor-pointer transition-colors duration-150 ${
              isAboutOpen
                ? 'text-[#D1A4A3]'
                : 'text-[#9F9F9F] hover:text-[#D1A4A3]'
            }`}
          >
            About
          </button>
        </div>

        {/* Center: Absolute center [Rikapi Storyboard] scaled 1.25x (15px -> 19px) */}
        <div className="absolute left-1/2 -translate-x-1/2 pointer-events-none select-none text-[19px] tracking-tight">
          <span className="font-semibold text-[#D1A4A3]">Rikapi</span>
          <span className="font-normal text-[#F5F5F4]"> Storyboard</span>
        </div>

        {/* Right: Header tool icons (pen, eraser, layers) — Type B */}
        <div className="flex items-center gap-2 pr-2" data-tour="drawing-tools">
          {/* Pen icon button with Tooltip & Island Toggle */}
          <div className="relative">
            <Tooltip label="Pen Settings" shortcut={{ mac: 'P', win: 'P' }} position="bottom">
              <button
                ref={penButtonRef}
                onClick={() => {
                  setTool('pen');
                  setIsDrawMode(true);
                  setIsPenIslandOpen((prev) => !prev);
                  setIsEraserIslandOpen(false);
                  setIsLayerPanelOpen(false);
                  setIsFileMenuOpen(false);
                }}
                className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                  (isDrawMode && tool !== 'eraser') || isPenIslandOpen
                    ? 'text-[#D1A4A3] bg-[#262422]'
                    : 'text-[#9F9F9F] hover:text-[#D1A4A3] hover:bg-[#262422]'
                }`}
                aria-label="Pen tool & options"
              >
                <PenTool className="w-4 h-4" />
              </button>
            </Tooltip>
          </div>

          {/* Eraser icon button with Tooltip & Island Toggle */}
          <div className="relative">
            <Tooltip label="Eraser Options" shortcut={{ mac: 'E', win: 'E' }} position="bottom">
              <button
                ref={eraserButtonRef}
                onClick={() => {
                  setTool('eraser');
                  setIsDrawMode(true);
                  setIsEraserIslandOpen((prev) => !prev);
                  setIsPenIslandOpen(false);
                  setIsLayerPanelOpen(false);
                  setIsFileMenuOpen(false);
                }}
                className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                  (isDrawMode && tool === 'eraser') || isEraserIslandOpen
                    ? 'text-[#D1A4A3] bg-[#262422]'
                    : 'text-[#9F9F9F] hover:text-[#D1A4A3] hover:bg-[#262422]'
                }`}
                aria-label="Eraser tool & options"
              >
                <Eraser className="w-4 h-4" />
              </button>
            </Tooltip>
          </div>

          {/* Layers icon button (toggles sliding Layer Panel) with Tooltip */}
          <Tooltip label="Layers" position="bottom">
            <button
              ref={layerButtonRef}
              onClick={() => {
                setIsLayerPanelOpen((prev) => !prev);
                setIsPenIslandOpen(false);
                setIsEraserIslandOpen(false);
                setIsFileMenuOpen(false);
              }}
              className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                isLayerPanelOpen
                  ? 'text-[#D1A4A3] bg-[#262422]'
                  : 'text-[#9F9F9F] hover:text-[#D1A4A3] hover:bg-[#262422]'
              }`}
              aria-label="Toggle layers panel"
            >
              <LayersIcon className="w-4 h-4" />
            </button>
          </Tooltip>
        </div>
      </header>

      {/* ============================================================ */}
      {/* Main Video Stage (Desktop-Centered, Canvas is the Product) */}
      {/* ============================================================ */}
      <main className={`flex-1 flex flex-col items-center justify-center px-4 sm:px-6 overflow-hidden relative transition-all duration-300 ${isTimelineOpen ? 'pb-[320px] pt-0' : 'pb-[84px] pt-0'}`}>
        <div className="w-full max-w-[1020px] aspect-video flex items-center justify-center relative -translate-y-3" data-tour="canvas">
          <VideoPlayer
            videoId={currentVideo.id}
            isDrawMode={isDrawMode}
            onToggleDrawMode={handleToggleDrawMode}
            onTimeUpdate={handleTimeUpdate}
            onSeekRequested={handleSeekRequested}
            onTogglePlayRequested={handleTogglePlayRequested}
            onStepTimeRequested={handleStepTimeRequested}
            onPlayStateChange={(playing) => setIsPlaying(playing)}
            volume={volume}
            playbackRate={playbackSpeed}
            isVideoHidden={!isVideoTrackVisible || (isWelcomeOpen && !hasActiveProject)}
          >
            {/* Reference Image(s) Layer (Middle Layer, z-20) */}
            <CanvasReferenceOverlay
              references={references}
              activeTransformId={activeTransformId}
              onSelectTransform={setActiveTransformId}
              onUpdate={handleUpdateReference}
              onClose={() => setActiveTransformId(null)}
              isDrawMode={isDrawMode}
            />

            {/* Interactive Multi-Layer Vector Drawing Canvas Overlay (Top Layer, z-30) */}
            <DrawingCanvas
              tool={tool}
              color={color}
              strokeWidth={strokeWidth}
              isDrawMode={isDrawMode}
              strokes={
                activeFrame?.strokes && !Array.isArray(activeFrame.strokes)
                  ? activeFrame.strokes
                  : { [DEFAULT_LAYER_ID]: [] }
              }
              layers={layers}
              activeLayerId={activeLayerId}
              onStrokesChange={handleStrokesChange}
              onReferenceDimensionsChange={handleReferenceDimensionsChange}
              onOpenTextInput={(pos) => setTextModalPos(pos)}
              onionSkinStrokes={
                isOnionSkinActive && previousFrame?.strokes && !Array.isArray(previousFrame.strokes)
                  ? previousFrame.strokes
                  : undefined
              }
              eraserMode={eraserMode}
              eraserSize={eraserSize}
              pressureEnabled={pressureEnabled}
            />
          </VideoPlayer>
        </div>
      </main>

      {/* ============================================================ */}
      {/* Sliding Layer Panel (Slides in from Right) */}
      {/* ============================================================ */}
      <div ref={layerPanelRef}>
        <LayerPanel
          isOpen={isLayerPanelOpen}
          layers={layers}
          activeLayerId={activeLayerId}
          onSelectLayer={setActiveLayerId}
          onAddLayer={handleAddLayer}
          onDeleteLayer={handleDeleteLayer}
          onUpdateLayer={handleUpdateLayer}
          bottomOffset={isTimelineOpen ? 285 : 90}
        />
      </div>

      {/* ============================================================ */}
      {/* Pen Island (Frosted glass popup island below pen icon) */}
      {/* ============================================================ */}
      <div ref={penIslandRef}>
        <PenIsland
          isOpen={isPenIslandOpen}
          onClose={() => setIsPenIslandOpen(false)}
          tool={tool}
          onSelectTool={(newTool) => {
            setTool(newTool);
            setIsDrawMode(true);
          }}
          strokeWidth={strokeWidth}
          onSelectStrokeWidth={setStrokeWidth}
          color={color}
          onSelectColor={setColor}
          pressureEnabled={pressureEnabled}
          onTogglePressure={(enabled) => {
            setPressureEnabled(enabled);
            setTool('pen');
            setIsDrawMode(true);
          }}
        />
      </div>

      {/* ============================================================ */}
      {/* Eraser Island (Frosted glass popup island below eraser icon) */}
      {/* ============================================================ */}
      <div ref={eraserIslandRef}>
        <EraserIsland
          isOpen={isEraserIslandOpen}
          onClose={() => setIsEraserIslandOpen(false)}
          eraserMode={eraserMode}
          onSelectEraserMode={(m) => {
            setEraserMode(m);
            setTool('eraser');
            setIsDrawMode(true);
          }}
          eraserSize={eraserSize}
          onSelectEraserSize={(sz) => {
            setEraserSize(sz);
            setTool('eraser');
            setIsDrawMode(true);
          }}
          onClearCanvas={handleClearCurrentCanvas}
        />
      </div>

      {/* ============================================================ */}
      {/* Settings Popover (Anchored above the settings gear) */}
      {/* ============================================================ */}
      <div ref={settingsRef}>
        <SettingsPopover
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          volume={volume}
          onVolumeChange={(val) => setVolume(val)}
          quality={quality}
          onQualityChange={(q) => setQuality(q)}
          playbackSpeed={playbackSpeed}
          onPlaybackSpeedChange={(sp) => setPlaybackSpeed(sp)}
          bottomOffset={isTimelineOpen ? 288 : 90}
        />
      </div>

      {/* ============================================================ */}
      {/* Unified Bottom Footer: YouTube Bar > Toolbar > Timeline */}
      {/* ============================================================ */}
      <BottomFooter
        isOpen={isTimelineOpen}
        onToggleTimeline={() => setIsTimelineOpen((prev) => !prev)}
        currentTime={currentTime}
        duration={duration}
        onSeek={(seconds) => seekFnRef.current?.(seconds)}
        isDrawMode={isDrawMode}
        onToggleDrawMode={handleToggleDrawMode}
        isPlaying={isPlaying}
        onTogglePlay={() => togglePlayFnRef.current?.()}
        onPrevFrame={handlePrevFrame}
        onNextFrame={handleNextFrame}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={handleUndo}
        onRedo={handleRedo}
        isOnionSkinActive={isOnionSkinActive}
        onToggleOnionSkin={() => setIsOnionSkinActive((prev) => !prev)}
        onAddKeyframe={handleAddNewFrame}
        isSettingsOpen={isSettingsOpen}
        onToggleSettings={() => setIsSettingsOpen((prev) => !prev)}
        frames={frames}
        layers={layers}
        activeLayerId={activeLayerId}
        activeFrameId={activeFrameId}
        onSelectFrame={handleSelectFrame}
        onDeleteFrame={handleDeleteFrame}
        onDuplicateFrame={handleDuplicateFrame}
        currentVideo={currentVideo}
        onOpenVideoSearch={() => setIsSearchOpen(true)}
        references={references}
        onOpenReferenceModal={() => setIsReferenceModalOpen(true)}
        onUploadReference={handleUploadReference}
        onUpdateReference={handleUpdateReference}
        onDeleteReference={handleDeleteReference}
        onToggleActiveReference={handleToggleActiveReference}
        onToggleVisibleReference={handleToggleVisibleReference}
        activeTransformId={activeTransformId}
        onSelectTransform={setActiveTransformId}
        isVideoTrackVisible={isVideoTrackVisible}
        onToggleVideoTrackVisible={() => setIsVideoTrackVisible((prev) => !prev)}
      />

      {/* ============================================================ */}
      {/* Dialogs and Modals */}
      {/* ============================================================ */}
      <VideoSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectVideo={(video) => {
          setIsSaved(false);
          setCurrentVideo(video);
          const initialStrokes: { [layerId: string]: DrawingStroke[] } = {};
          layers.forEach((l) => {
            initialStrokes[l.id] = [];
          });
          const initialFrame: CanvasFrame = {
            id: `frame_${Date.now()}`,
            name: 'Canvas 1',
            timestamp: 0,
            formattedTime: '00:00',
            strokes: initialStrokes,
            createdAt: Date.now(),
          };
          setFrames([initialFrame]);
          setActiveFrameId(initialFrame.id);
          historyMapRef.current = {};
          setHistoryVersion((v) => v + 1);
          showToast(`Loaded video: ${video.title}`, 'info');
        }}
        currentVideo={currentVideo}
      />

      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        videoId={currentVideo.id}
        videoTitle={currentVideo.title}
        frames={frames}
        activeFrameId={activeFrameId}
        referenceWidth={referenceDimensions.width}
        referenceHeight={referenceDimensions.height}
        currentTime={currentTime}
        layers={layers}
        projectName={projectName}
        projectCreatedAt={projectCreatedAt}
        isSaved={isSaved}
      />

      <TextInputModal
        isOpen={textModalPos !== null}
        onClose={() => setTextModalPos(null)}
        position={textModalPos}
        onAddText={handleAddText}
      />

      <SessionRecoveryModal
        isOpen={recoverySession !== null}
        timestamp={recoverySession?.timestamp ?? new Date().toISOString()}
        onRestore={handleRestoreAutosavedSession}
        onDiscard={handleDiscardAutosavedSession}
      />

      <UnsavedChangesModal
        isOpen={isUnsavedChangesModalOpen}
        onSave={() => {
          setIsUnsavedChangesModalOpen(false);
          handleSave();
        }}
        onDiscard={() => {
          setIsUnsavedChangesModalOpen(false);
          if (pendingActionAfterUnsaved) {
            const next = pendingActionAfterUnsaved;
            setPendingActionAfterUnsaved(null);
            next();
          }
        }}
        onCancel={() => {
          setIsUnsavedChangesModalOpen(false);
          setPendingActionAfterUnsaved(null);
        }}
      />

      <SaveProjectModal
        isOpen={isSaveModalOpen}
        defaultName={currentVideo?.title ? sanitizeProjectName(currentVideo.title) : projectName}
        onConfirm={handleConfirmSaveProject}
        onCancel={() => {
          setIsSaveModalOpen(false);
          setPendingActionAfterUnsaved(null);
        }}
      />


      <AboutModal
        isOpen={isAboutOpen}
        onClose={() => setIsAboutOpen(false)}
      />

      <ReferenceManagerModal
        isOpen={isReferenceModalOpen}
        onClose={() => setIsReferenceModalOpen(false)}
        references={references}
        onUpload={handleUploadReference}
        onUpdate={handleUpdateReference}
        onDelete={handleDeleteReference}
        onReorder={handleReorderReferences}
        onToggleActive={handleToggleActiveReference}
      />

      <WelcomeModal
        isOpen={isWelcomeOpen}
        onClose={() => {
          setIsWelcomeOpen(false);
          setHasActiveProject(true);
        }}
        onStartNewStoryboard={handleStartNewStoryboardFromWelcome}
        onOpenProject={handleOpenProject}
        onStartTour={() => {
          setIsWelcomeOpen(false);
          setIsTourOpen(true);
        }}
      />

      <SpotlightTour
        isOpen={isTourOpen}
        onClose={() => setIsTourOpen(false)}
      />

      {/* Mobile Screen Guard */}
      <MobileBlockScreen />
    </div>
  );
}
