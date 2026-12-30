/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState, useCallback, useEffect } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Contrast,
  Plus,
  Settings,
  Eye,
  EyeOff,
  Copy,
  Trash2,
  Image as ImageIcon,
  Upload,
  Move,
} from 'lucide-react';
import { CanvasFrame, VideoInfo, Layer, ReferenceImage } from '../types';
import { Tooltip } from './Tooltip';

interface BottomFooterProps {
  isOpen: boolean;
  onToggleTimeline: () => void;
  currentTime: number;
  duration: number;
  onSeek: (seconds: number) => void;
  isDrawMode: boolean;
  onToggleDrawMode: () => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onPrevFrame: () => void;
  onNextFrame: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  isOnionSkinActive: boolean;
  onToggleOnionSkin: () => void;
  onAddKeyframe: () => void;
  isSettingsOpen: boolean;
  onToggleSettings: () => void;
  frames: CanvasFrame[];
  layers: Layer[];
  activeLayerId: string;
  activeFrameId: string;
  onSelectFrame: (id: string) => void;
  onDeleteFrame: (id: string) => void;
  onDuplicateFrame: (id: string) => void;
  currentVideo: VideoInfo;
  onOpenVideoSearch: () => void;
  references: ReferenceImage[];
  onOpenReferenceModal?: () => void;
  onUploadReference: (file: File) => void;
  onUpdateReference: (id: string, updates: Partial<ReferenceImage>) => void;
  onDeleteReference: (id: string) => void;
  onToggleActiveReference: (id: string) => void;
  onToggleVisibleReference: (id: string) => void;
  activeTransformId?: string | null;
  onSelectTransform: (id: string | null) => void;
  isVideoTrackVisible: boolean;
  onToggleVideoTrackVisible: () => void;
}

export const BottomFooter: React.FC<BottomFooterProps> = ({
  isOpen,
  onToggleTimeline,
  currentTime,
  duration,
  onSeek,
  isDrawMode,
  onToggleDrawMode,
  isPlaying,
  onTogglePlay,
  onPrevFrame,
  onNextFrame,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  isOnionSkinActive,
  onToggleOnionSkin,
  onAddKeyframe,
  isSettingsOpen,
  onToggleSettings,
  frames,
  layers,
  activeLayerId,
  activeFrameId,
  onSelectFrame,
  onDeleteFrame,
  onDuplicateFrame,
  currentVideo,
  onOpenVideoSearch,
  references,
  onOpenReferenceModal,
  onUploadReference,
  onUpdateReference,
  onDeleteReference,
  onToggleActiveReference,
  onToggleVisibleReference,
  activeTransformId = null,
  onSelectTransform,
  isVideoTrackVisible,
  onToggleVideoTrackVisible,
}) => {
  const topSeekerRef = useRef<HTMLDivElement>(null);
  const keyframesContainerRef = useRef<HTMLDivElement>(null);
  const keyframeScrollSliderRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceFileInputRef = useRef<HTMLInputElement>(null);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);

  const [isKeyframesTrackVisible, setIsKeyframesTrackVisible] = useState(true);

  // Keyframes scrollbar thumb metrics (proportional width & left position)
  const [keyframeThumb, setKeyframeThumb] = useState({ leftPercent: 0, widthPercent: 100 });

  const activeLayer = layers.find((l) => l.id === activeLayerId);
  const activeReference = references.find((r) => r.active) || references[0] || null;

  const formatTime = (secs: number) => {
    if (isNaN(secs) || secs < 0) return '00:00:00';
    const totalSecs = Math.floor(secs);
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const rem = totalSecs % 60;
    if (hrs > 0) {
      return `${hrs < 10 ? '0' : ''}${hrs}:${mins < 10 ? '0' : ''}${mins}:${rem < 10 ? '0' : ''}${rem}`;
    }
    return `00:${mins < 10 ? '0' : ''}${mins}:${rem < 10 ? '0' : ''}${rem}`;
  };

  const progressPercent = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  // Video scrubber click (YouTube bar at top of footer)
  const handleVideoSeekClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!topSeekerRef.current || duration <= 0) return;
    const rect = topSeekerRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    onSeek(ratio * duration);
  };

  // Update keyframe scroll slider metrics
  const updateKeyframeScrollRatio = useCallback(() => {
    const el = keyframesContainerRef.current;
    if (!el) return;
    const clientW = el.clientWidth;
    const scrollW = el.scrollWidth;
    const maxScroll = scrollW - clientW;

    if (maxScroll <= 1 || scrollW <= 0) {
      // Keyframe track has not overflowed: full pink!
      setKeyframeThumb({ leftPercent: 0, widthPercent: 100 });
    } else {
      // Keyframes piling up: pink bar gets progressively smaller based on count & scrollWidth
      const minWidthPercent = 6;
      const rawWidthPercent = (clientW / scrollW) * 100;
      const widthPercent = Math.max(minWidthPercent, Math.min(100, rawWidthPercent));

      const scrollRatio = Math.max(0, Math.min(1, el.scrollLeft / maxScroll));
      const leftPercent = scrollRatio * (100 - widthPercent);

      setKeyframeThumb({ leftPercent, widthPercent });
    }
  }, []);

  // Convert vertical trackpad/mouse wheel to horizontal scroll on keyframes
  useEffect(() => {
    const el = keyframesContainerRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      // If user scrolls vertically (trackpad or mouse wheel), scroll keyframes horizontally
      if (Math.abs(e.deltaY) > 0) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
        updateKeyframeScrollRatio();
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    el.addEventListener('scroll', updateKeyframeScrollRatio);

    return () => {
      el.removeEventListener('wheel', handleWheel);
      el.removeEventListener('scroll', updateKeyframeScrollRatio);
    };
  }, [updateKeyframeScrollRatio]);

  // Re-evaluate keyframe scrollbar whenever frame count or timeline layout changes
  useEffect(() => {
    updateKeyframeScrollRatio();
    const frameId = requestAnimationFrame(updateKeyframeScrollRatio);
    const timer = setTimeout(updateKeyframeScrollRatio, 60);

    const el = keyframesContainerRef.current;
    let observer: ResizeObserver | null = null;
    if (el && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        updateKeyframeScrollRatio();
      });
      observer.observe(el);
    }

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(timer);
      observer?.disconnect();
    };
  }, [frames.length, isOpen, updateKeyframeScrollRatio]);

  // Handle click / drag on the keyframe scrollbar below keyframes
  const handleKeyframeSliderSeek = useCallback(
    (clientX: number) => {
      const slider = keyframeScrollSliderRef.current;
      const container = keyframesContainerRef.current;
      if (!slider || !container) return;
      const rect = slider.getBoundingClientRect();
      const maxScroll = container.scrollWidth - container.clientWidth;
      if (maxScroll <= 0) return;

      const minWidthPercent = 6;
      const rawWidthPercent = (container.clientWidth / container.scrollWidth) * 100;
      const widthPercent = Math.max(minWidthPercent, Math.min(100, rawWidthPercent));
      const thumbWidthPx = (widthPercent / 100) * rect.width;
      const availableTrackPx = rect.width - thumbWidthPx;

      if (availableTrackPx <= 0) {
        container.scrollLeft = 0;
        updateKeyframeScrollRatio();
        return;
      }

      const clickOffset = clientX - rect.left - thumbWidthPx / 2;
      const ratio = Math.max(0, Math.min(1, clickOffset / availableTrackPx));
      container.scrollLeft = ratio * maxScroll;
      updateKeyframeScrollRatio();
    },
    [updateKeyframeScrollRatio]
  );

  const handleKeyframeSliderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    handleKeyframeSliderSeek(e.clientX);

    const onPointerMove = (ev: PointerEvent) => {
      handleKeyframeSliderSeek(ev.clientX);
    };

    const onPointerUp = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadReference(file);
      e.target.value = '';
    }
  };

  const handleTriggerReplace = (id: string) => {
    setReplaceTargetId(id);
    replaceFileInputRef.current?.click();
  };

  const handleReplaceFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && replaceTargetId) {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        onUpdateReference(replaceTargetId, {
          name: file.name,
          url: dataUrl,
        });
      };
      reader.readAsDataURL(file);
      e.target.value = '';
      setReplaceTargetId(null);
    }
  };

  return (
    <footer className="fixed bottom-0 left-0 right-0 z-40 select-none bg-[#1C1B1A]/85 backdrop-blur-2xl border-t border-[#2B2B2B]/70 shadow-[0_-12px_40px_rgba(0,0,0,0.6)] flex flex-col transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]" data-tour="timeline">
      {/* Hidden File Input for Reference Uploads */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Hidden File Input for Replacing a Specific Image */}
      <input
        ref={replaceFileInputRef}
        type="file"
        accept="image/*"
        onChange={handleReplaceFileChange}
        className="hidden"
      />

      {/* ============================================================ */}
      {/* 1. YouTube video bar (Top of Footer) */}
      {/* ============================================================ */}
      <div className="h-[36px] px-6 flex items-center gap-3 shrink-0">
        <span className="text-xs font-mono tabular-nums text-[#F5F5F4] min-w-[56px]">
          {formatTime(currentTime)}
        </span>

        {/* Video progress seek bar */}
        <div
          ref={topSeekerRef}
          onClick={handleVideoSeekClick}
          className="relative flex-1 h-[7px] bg-[#2B2B2B]/90 rounded-full cursor-pointer group py-2 -my-2 flex items-center"
        >
          {/* Sage green filled progress bar with rounded ends */}
          <div
            className="h-[7px] bg-[#C2D7AF] rounded-full transition-[width] duration-75 pointer-events-none"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <span className="text-xs font-mono tabular-nums text-[#9F9F9F] min-w-[56px] text-right">
          {formatTime(duration)}
        </span>
      </div>

      {/* ============================================================ */}
      {/* 2. Toolbar (Middle of Footer) */}
      {/* ============================================================ */}
      <div className="h-[48px] px-4 flex items-center justify-between shrink-0 border-t border-[#2B2B2B]/40">
        {/* LEFT: Collapse icon & Drawing Mode pill */}
        <div className="flex items-center gap-3">
          {/* Collapse icon: ChevronDown when opened, ChevronUp when closed */}
          <Tooltip label={isOpen ? 'Collapse Timeline' : 'Expand Timeline'} shortcut={{ mac: 'T', win: 'T' }} position="top">
            <button
              onClick={onToggleTimeline}
              className="w-7 h-7 rounded-md border border-[#3A3836] bg-[#262422]/80 hover:bg-[#2B2B2B] flex items-center justify-center transition-colors cursor-pointer group"
              aria-label="Toggle timeline footer"
            >
              {isOpen ? (
                <ChevronDown className="w-4 h-4 text-[#93A571] group-hover:text-[#A8BE88]" />
              ) : (
                <ChevronUp className="w-4 h-4 text-[#93A571] group-hover:text-[#A8BE88]" />
              )}
            </button>
          </Tooltip>

          {/* Drawing Mode pill */}
          <Tooltip label="Toggle Drawing Mode" shortcut={{ mac: 'D', win: 'D' }} position="top">
            <button
              onClick={onToggleDrawMode}
              className={`h-[30px] px-3.5 rounded-[20px] text-[13px] font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                isDrawMode
                  ? 'bg-[#D1A4A3] text-[#151514]'
                  : 'bg-[#2B2B2B] text-[#9F9F9F] hover:text-[#F5F5F4]'
              }`}
            >
              Drawing Mode
            </button>
          </Tooltip>
        </div>

        {/* CENTER: Playback controls cluster */}
        <div className="flex items-center gap-2">
          {/* Play/Pause button with sage green rounded square container */}
          <Tooltip label="Play / Pause" shortcut={{ mac: 'Space', win: 'Space' }} position="top">
            <button
              onClick={onTogglePlay}
              className="w-8 h-8 rounded-lg bg-[#C2D7AF] hover:bg-[#A8BE88] flex items-center justify-center transition-colors cursor-pointer shadow-sm"
              aria-label={isPlaying ? 'Pause video' : 'Play video'}
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 text-[#151514] fill-[#151514]" />
              ) : (
                <Play className="w-4 h-4 text-[#151514] fill-[#151514] ml-0.5" />
              )}
            </button>
          </Tooltip>

          {/* Frame nav < */}
          <Tooltip label="Previous Frame" shortcut={{ mac: '[', win: '[' }} position="top">
            <button
              onClick={onPrevFrame}
              className="w-7 h-7 flex items-center justify-center text-[#9F9F9F] hover:text-[#D1A4A3] transition-colors cursor-pointer"
              aria-label="Previous frame"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </Tooltip>

          {/* Frame nav > */}
          <Tooltip label="Next Frame" shortcut={{ mac: ']', win: ']' }} position="top">
            <button
              onClick={onNextFrame}
              className="w-7 h-7 flex items-center justify-center text-[#9F9F9F] hover:text-[#D1A4A3] transition-colors cursor-pointer"
              aria-label="Next frame"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </Tooltip>

          {/* Vertical separator | */}
          <div className="h-4 w-px bg-[#3A3836] mx-1" />

          {/* Undo */}
          <Tooltip label="Undo" shortcut={{ mac: '⌘Z', win: 'Ctrl+Z' }} position="top">
            <button
              onClick={onUndo}
              disabled={!canUndo}
              className="w-7 h-7 flex items-center justify-center text-[#9F9F9F] hover:text-[#D1A4A3] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
              aria-label="Undo"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </Tooltip>

          {/* Redo */}
          <Tooltip label="Redo" shortcut={{ mac: '⌘⇧Z', win: 'Ctrl+Y' }} position="top">
            <button
              onClick={onRedo}
              disabled={!canRedo}
              className="w-7 h-7 flex items-center justify-center text-[#9F9F9F] hover:text-[#D1A4A3] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
              aria-label="Redo"
            >
              <RotateCw className="w-4 h-4" />
            </button>
          </Tooltip>

          {/* Onion Skin */}
          <Tooltip label="Onion Skin" shortcut={{ mac: 'O', win: 'O' }} position="top">
            <button
              onClick={onToggleOnionSkin}
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                isOnionSkinActive
                  ? 'bg-[rgba(209,164,163,0.18)] text-[#D1A4A3]'
                  : 'bg-[#2B2B2B] text-[#9F9F9F] hover:text-[#D1A4A3]'
              }`}
              aria-label="Onion skin"
            >
              <Contrast className="w-4 h-4" />
            </button>
          </Tooltip>

          {/* + Add Keyframe */}
          <Tooltip label="Add Keyframe" shortcut={{ mac: 'N', win: 'N' }} position="top">
            <button
              onClick={onAddKeyframe}
              className="h-[30px] px-3 rounded-lg border border-[#93A571] text-[#93A571] hover:border-[#D1A4A3] hover:text-[#D1A4A3] text-[13px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Keyframe</span>
            </button>
          </Tooltip>
        </div>

        {/* RIGHT: Settings gear */}
        <div className="flex items-center gap-2">
          <Tooltip label="Settings" position="top">
            <button
              onClick={onToggleSettings}
              className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                isSettingsOpen
                  ? 'text-[#D1A4A3] bg-[rgba(209,164,163,0.15)]'
                  : 'text-[#9F9F9F] hover:text-[#D1A4A3] hover:bg-[#2B2B2B]'
              }`}
              aria-label="Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </Tooltip>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 3. Keyframe & Video Section (Bottom of Footer when Opened) */}
      {/* ============================================================ */}
      {isOpen && (
        <div className="border-t border-[#2B2B2B]/60 flex flex-col overflow-y-auto max-h-[290px] animate-in fade-in slide-in-from-bottom-2 duration-200 divide-y divide-[#2B2B2B]/30 select-none no-scrollbar">
          {/* Row 1: Keyframes */}
          <div className="flex flex-row shrink-0">
            {/* Left Track Header Column (w-[220px], border-r border-[#2B2B2B]/60) */}
            <div className="w-[220px] shrink-0 border-r border-[#2B2B2B]/60 px-4 flex items-center justify-between bg-[#181716]/30 h-[84px]">
              <div className="flex items-center gap-2.5">
                <Tooltip label="Show / Hide Track" position="top">
                  <button
                    onClick={() => setIsKeyframesTrackVisible((prev) => !prev)}
                    className="w-5 h-5 flex items-center justify-center cursor-pointer text-[#93A571] hover:text-[#D1A4A3] transition-colors"
                    aria-label={isKeyframesTrackVisible ? 'Hide Keyframes Track' : 'Show Keyframes Track'}
                  >
                    {isKeyframesTrackVisible ? (
                      <Eye className="w-4 h-4 text-[#93A571]" />
                    ) : (
                      <EyeOff className="w-4 h-4 text-[#9F9F9F]" />
                    )}
                  </button>
                </Tooltip>
                <span className="text-sm font-medium text-[#F5F5F4]">Keyframes</span>
              </div>
              <span className="text-[11px] text-[#93A571] font-mono">{frames.length}</span>
            </div>

            {/* Right Bar Area: Keyframes Track + Dedicated Scroll Slider */}
            <div className="flex-1 overflow-x-auto flex flex-col no-scrollbar px-3 py-1">
              <div
                ref={keyframesContainerRef}
                className="h-[62px] flex items-center gap-2.5 overflow-x-auto no-scrollbar transition-opacity duration-150 pt-1"
                style={{ opacity: isKeyframesTrackVisible ? 1 : 0.35 }}
              >
                {frames.map((frame, idx) => {
                  const isSelected = frame.id === activeFrameId;
                  const totalStrokes = frame.strokes
                    ? Array.isArray(frame.strokes)
                      ? frame.strokes.length
                      : Object.values(frame.strokes).reduce(
                          (acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0),
                          0
                        )
                    : 0;

                  return (
                    <div key={frame.id} className="flex flex-col items-center shrink-0">
                      <div
                        onClick={() => {
                          onSelectFrame(frame.id);
                          onSeek(frame.timestamp);
                        }}
                        className={`relative w-[112px] h-[52px] bg-[#C2D7AF] rounded-[6px] overflow-hidden cursor-pointer transition-all border group ${
                          isSelected
                            ? 'border-2 border-[#D1A4A3] shadow-[0_0_0_1px_#D1A4A3]'
                            : 'border-[rgba(0,0,0,0.08)] hover:brightness-105'
                        }`}
                      >
                        {/* Tile content */}
                        <div className="w-full h-full flex flex-col justify-between p-1.5 text-[#151514]">
                          <div className="flex items-center justify-between text-[10px] font-semibold">
                            <span className="truncate max-w-[70px]">{frame.name}</span>
                            <span className="opacity-70">#{idx + 1}</span>
                          </div>
                          <div className="flex items-center justify-between text-[9px] opacity-75">
                            <span>{totalStrokes} strokes</span>
                            <span className="font-mono">{formatTime(frame.timestamp)}</span>
                          </div>
                        </div>

                        {/* Hover actions */}
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                          <Tooltip label="Duplicate Frame" position="top">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onDuplicateFrame(frame.id);
                              }}
                              className="p-1 rounded bg-[#262422] text-[#F5F5F4] hover:text-[#D1A4A3] transition-colors cursor-pointer"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                          </Tooltip>
                          {frames.length > 1 && (
                            <Tooltip label="Delete Frame" position="top">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteFrame(frame.id);
                                }}
                                className="p-1 rounded bg-[#262422] text-[#E87070] hover:bg-[#E87070]/20 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </Tooltip>
                          )}
                        </div>
                      </div>

                      {/* Active layer indicator label below selected tile */}
                      {isSelected && layers.length > 1 && (
                        <span className="text-[10px] text-[#D1A4A3] italic font-medium -mt-0.5">
                          {activeLayer?.name ?? 'Layer 1'}
                        </span>
                      )}
                    </div>
                  );
                })}

                {/* Add keyframe tile button */}
                <div className="flex flex-col items-center shrink-0">
                  <Tooltip label="Add Keyframe" shortcut={{ mac: 'N', win: 'N' }} position="top">
                    <button
                      onClick={onAddKeyframe}
                      className="w-[52px] h-[52px] border border-dashed border-[#93A571] rounded-[6px] flex flex-col items-center justify-center gap-0.5 text-[#93A571] hover:border-[#D1A4A3] hover:text-[#D1A4A3] hover:bg-[#262422] transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span className="text-[9px]">Add</span>
                    </button>
                  </Tooltip>
                </div>
              </div>

              {/* Dedicated Scroller BELOW keyframes: dynamic pink bar that scales with keyframe count */}
              <div className="h-[18px] flex items-center px-1 my-1">
                <div
                  ref={keyframeScrollSliderRef}
                  onPointerDown={handleKeyframeSliderPointerDown}
                  className="relative flex-1 h-[5px] bg-[#262422] rounded-full cursor-pointer group py-2 -my-2 flex items-center"
                  title="Scroll keyframes horizontally"
                >
                  <div className="relative w-full h-[5px] bg-[#262422] rounded-full overflow-hidden">
                    <div
                      className="absolute top-0 bottom-0 bg-[#D1A4A3] rounded-full transition-all duration-75 group-hover:bg-[#E0B1B0] shadow-[0_0_6px_rgba(209,164,163,0.35)]"
                      style={{
                        left: `${keyframeThumb.leftPercent}%`,
                        width: `${keyframeThumb.widthPercent}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Row 2: YouTube Video */}
          <div className="flex flex-row shrink-0 h-[50px]">
            {/* Left Track Header Column */}
            <div className="w-[220px] shrink-0 border-r border-[#2B2B2B]/60 px-4 flex items-center gap-2.5 bg-[#181716]/30">
              <Tooltip label={isVideoTrackVisible ? 'Hide video (switch to solid gray canvas)' : 'Show video'} position="top">
                <button
                  onClick={onToggleVideoTrackVisible}
                  className="w-5 h-5 flex items-center justify-center cursor-pointer text-[#93A571] hover:text-[#D1A4A3] transition-colors"
                  aria-label={isVideoTrackVisible ? 'Hide Video Track' : 'Show Video Track'}
                >
                  {isVideoTrackVisible ? (
                    <Eye className="w-4 h-4 text-[#93A571]" />
                  ) : (
                    <EyeOff className="w-4 h-4 text-[#9F9F9F]" />
                  )}
                </button>
              </Tooltip>
              <span
                className="text-sm font-medium text-[#93A571] hover:text-[#C2D7AF] underline decoration-[#93A571]/60 underline-offset-2 truncate cursor-pointer transition-colors"
                title={currentVideo.title}
                onClick={onOpenVideoSearch}
              >
                {currentVideo.title}
              </span>
            </div>

            {/* Right Bar Area: Video Track Bar */}
            <div className="flex-1 px-3 flex items-center overflow-x-auto no-scrollbar">
              <div
                onClick={handleVideoSeekClick}
                className="w-full min-w-[500px] h-[36px] bg-white rounded-[4px] shadow-sm relative overflow-hidden cursor-pointer select-none border border-black/10 flex items-center px-3"
                style={{ opacity: isVideoTrackVisible ? 1 : 0.35 }}
              >
                <div
                  className="absolute left-0 top-0 bottom-0 bg-[#C2D7AF]/45 border-r-2 border-[#D1A4A3] pointer-events-none transition-[width] duration-75"
                  style={{ width: `${progressPercent}%` }}
                />
                <span className="text-[11px] font-semibold text-[#151514] z-10 truncate">
                  {currentVideo.title}
                </span>
              </div>
            </div>
          </div>

          {/* Uploaded Images Rows (Keyframe > Video > Image 1 > Image 2 > ...) */}
          {references.map((item, idx) => (
            <div key={item.id} className="flex flex-row shrink-0 h-[50px]">
              {/* Left Track Header: Clickable image title (to change / replace this image only) */}
              <div className="w-[220px] shrink-0 border-r border-[#2B2B2B]/60 px-4 flex items-center justify-between gap-2 bg-[#181716]/30">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <Tooltip label={item.visible ? 'Hide from canvas' : 'Show on canvas'} position="top">
                    <button
                      onClick={() => onToggleVisibleReference(item.id)}
                      className="w-5 h-5 flex items-center justify-center cursor-pointer text-[#93A571] hover:text-[#D1A4A3] transition-colors shrink-0"
                    >
                      {item.visible ? (
                        <Eye className="w-4 h-4 text-[#93A571]" />
                      ) : (
                        <EyeOff className="w-4 h-4 text-[#9F9F9F]" />
                      )}
                    </button>
                  </Tooltip>
                  {/* Clickable Image Title (to change / replace this image only) */}
                  <Tooltip label="Click to change / replace this image" position="top">
                    <button
                      onClick={() => handleTriggerReplace(item.id)}
                      className="text-sm font-medium text-[#93A571] hover:text-[#C2D7AF] underline decoration-[#93A571]/60 underline-offset-2 truncate cursor-pointer transition-colors text-left"
                      title={`Click to replace: ${item.name}`}
                    >
                      {`Image ${idx + 1}`}
                    </button>
                  </Tooltip>
                </div>

                {/* Delete button */}
                <Tooltip label="Delete image" position="top">
                  <button
                    onClick={() => onDeleteReference(item.id)}
                    className="w-5 h-5 flex items-center justify-center text-[#9F9F9F] hover:text-[#E87070] transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </Tooltip>
              </div>

              {/* Right Bar Area: Image Bar with Transform Button */}
              <div className="flex-1 px-3 flex items-center overflow-x-auto no-scrollbar">
                <div
                  onClick={() => onSelectTransform(activeTransformId === item.id ? null : item.id)}
                  className={`w-full min-w-[500px] h-[36px] rounded-[4px] shadow-sm relative overflow-hidden cursor-pointer select-none border flex items-center justify-between px-3 transition-colors ${
                    activeTransformId === item.id
                      ? 'bg-[#D1A4A3]/20 border-2 border-[#D1A4A3]'
                      : 'bg-[#262422] border border-[#2B2B2B] hover:border-[#3A3836]'
                  }`}
                  style={{ opacity: item.visible ? 1 : 0.35 }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={item.url}
                      alt={item.name}
                      className="w-6 h-6 rounded object-contain bg-black/40 border border-white/10 shrink-0"
                    />
                    <span className="text-[11px] font-medium text-[#F5F5F4] truncate">
                      {item.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Tooltip label="Transform (Scale, Position, Rotate, Opacity)" position="top">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectTransform(activeTransformId === item.id ? null : item.id);
                        }}
                        className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-[4px] text-xs font-medium transition-colors cursor-pointer ${
                          activeTransformId === item.id
                            ? 'bg-[#D1A4A3] text-[#151514] font-semibold shadow-sm'
                            : 'bg-[#1E1D1C] text-[#93A571] hover:text-[#D1A4A3] hover:bg-[#2B2B2B] border border-[#3A3836]'
                        }`}
                      >
                        <Move className="w-3 h-3" />
                        <span>{activeTransformId === item.id ? 'Transforming' : 'Transform'}</span>
                      </button>
                    </Tooltip>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Add Image Row: (Keyframe > video > add image OR Keyframe > video > Image 1 > add image) */}
          {references.length < 20 && (
            <div className="flex flex-row shrink-0 h-[50px]">
              {/* Left Track Header: Empty space below video/image titles */}
              <div className="w-[220px] shrink-0 border-r border-[#2B2B2B]/60 px-4 flex items-center bg-[#181716]/30">
                {/* Empty space in left column */}
              </div>

              {/* Right Bar Area: "+ Add image" button */}
              <div className="flex-1 px-3 flex items-center overflow-x-auto no-scrollbar">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full min-w-[500px] h-[36px] border border-dashed border-[#93A571] rounded-[4px] flex items-center justify-center gap-2 text-xs font-medium text-[#93A571] hover:text-[#D1A4A3] hover:border-[#D1A4A3] hover:bg-[#262422]/60 cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add image</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </footer>
  );
};
