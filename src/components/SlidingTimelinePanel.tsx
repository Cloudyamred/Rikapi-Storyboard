import React, { useRef, useState } from 'react';
import { Eye, EyeOff, Video, Plus, Trash2, Copy } from 'lucide-react';
import { CanvasFrame, VideoInfo, Layer } from '../types';
import { Tooltip } from './Tooltip';

interface SlidingTimelinePanelProps {
  isOpen: boolean;
  frames: CanvasFrame[];
  layers: Layer[];
  activeLayerId: string;
  activeFrameId: string;
  onSelectFrame: (id: string) => void;
  onDeleteFrame: (id: string) => void;
  onDuplicateFrame: (id: string) => void;
  onAddKeyframe: () => void;
  currentTime: number;
  duration: number;
  onSeek: (seconds: number) => void;
  currentVideo: VideoInfo;
  onOpenVideoSearch: () => void;
}

export const SlidingTimelinePanel: React.FC<SlidingTimelinePanelProps> = ({
  isOpen,
  frames,
  layers,
  activeLayerId,
  activeFrameId,
  onSelectFrame,
  onDeleteFrame,
  onDuplicateFrame,
  onAddKeyframe,
  currentTime,
  duration,
  onSeek,
  currentVideo,
  onOpenVideoSearch,
}) => {
  const scrubberContainerRef = useRef<HTMLDivElement>(null);
  const [isKeyframesTrackVisible, setIsKeyframesTrackVisible] = useState(true);
  const [isVideoTrackVisible, setIsVideoTrackVisible] = useState(true);

  const activeLayer = layers.find((l) => l.id === activeLayerId);

  const formatTime = (secs: number) => {
    if (isNaN(secs) || secs < 0) return '00:00';
    const mins = Math.floor(secs / 60);
    const rem = Math.floor(secs % 60);
    return `${mins < 10 ? '0' : ''}${mins}:${rem < 10 ? '0' : ''}${rem}`;
  };

  const progressPercent = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  const handleScrubberClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!scrubberContainerRef.current || duration <= 0) return;
    const rect = scrubberContainerRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    onSeek(ratio * duration);
  };

  return (
    <div
      className={`fixed bottom-[52px] left-0 right-0 bg-[#1E1D1C] border-t border-[#2B2B2B] pt-3 pb-3 z-30 select-none transition-transform duration-250 ease-[cubic-bezier(0.4,0,0.2,1)] ${
        isOpen ? 'translate-y-0' : 'translate-y-full pointer-events-none'
      }`}
      style={{ height: '224px' }}
      aria-hidden={!isOpen}
    >
      {/* 1. Timeline scrubber bar (top of panel) */}
      <div className="px-4 mb-3 flex items-center gap-3">
        <span className="text-xs font-mono tabular-nums text-[#93A571] min-w-[38px]">
          {formatTime(currentTime)}
        </span>

        <div
          ref={scrubberContainerRef}
          onClick={handleScrubberClick}
          className="relative flex-1 h-[3px] bg-[#2B2B2B] rounded-full cursor-pointer group py-2 -my-2"
        >
          {/* Progress fill (#D1A4A3) */}
          <div
            className="absolute left-0 top-[7px] h-[3px] bg-[#D1A4A3] rounded-full pointer-events-none transition-[width] duration-75"
            style={{ width: `${progressPercent}%` }}
          />

          {/* Thumb indicator (10px circle, #D1A4A3) */}
          <div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#D1A4A3] shadow-sm pointer-events-none group-hover:scale-125 transition-transform"
            style={{ left: `${progressPercent}%` }}
          />
        </div>

        <span className="text-xs font-mono tabular-nums text-[#93A571] min-w-[38px] text-right">
          {formatTime(duration)}
        </span>
      </div>

      {/* 2. Track Rows Container */}
      <div className="flex flex-col gap-2 overflow-hidden px-2">
        {/* Track Row 1: Keyframes */}
        <div className="flex items-center">
          {/* Left label column: width 160px */}
          <div className="w-[160px] shrink-0 px-4 flex items-center gap-2">
            <Tooltip label="Show / Hide Track" position="top">
              <button
                onClick={() => setIsKeyframesTrackVisible((prev) => !prev)}
                className="w-5 h-5 flex items-center justify-center cursor-pointer text-[#93A571] hover:text-[#D1A4A3] transition-colors"
                aria-label={isKeyframesTrackVisible ? 'Hide Keyframes Track' : 'Show Keyframes Track'}
              >
                {isKeyframesTrackVisible ? (
                  <Eye className="w-3.5 h-3.5 text-[#93A571] hover:text-[#D1A4A3] transition-colors" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5 text-[#9F9F9F] hover:text-[#D1A4A3] transition-colors" />
                )}
              </button>
            </Tooltip>
            <span className="text-sm font-medium text-[#93A571] truncate">Keyframes</span>
          </div>

          {/* Right content: horizontal scroll keyframe tiles */}
          <div
            className="flex-1 overflow-x-auto flex items-center gap-2.5 py-1 px-2 no-scrollbar transition-opacity duration-150 ease"
            style={{ opacity: isKeyframesTrackVisible ? 1 : 0.35 }}
          >
            {frames.map((frame, idx) => {
              const isSelected = frame.id === activeFrameId;
              const totalStrokes = frame.strokes
                ? Array.isArray(frame.strokes)
                  ? frame.strokes.length
                  : Object.values(frame.strokes).flat().length
                : 0;

              return (
                <div key={frame.id} className="flex flex-col items-center shrink-0">
                  <div
                    onClick={() => {
                      onSelectFrame(frame.id);
                      onSeek(frame.timestamp);
                    }}
                    className={`relative w-[112px] h-[66px] bg-[#C2D7AF] rounded-[6px] overflow-hidden cursor-pointer transition-all border group ${
                      isSelected
                        ? 'border-2 border-[#D1A4A3] shadow-[0_0_0_1px_#D1A4A3]'
                        : 'border-[rgba(0,0,0,0.08)] hover:brightness-105'
                    }`}
                  >
                    {/* Keyframe content / thumbnail preview */}
                    <div className="w-full h-full flex flex-col justify-between p-1.5 text-[#151514]">
                      <div className="flex items-center justify-between text-[10px] font-semibold">
                        <span className="truncate max-w-[70px]">{frame.name}</span>
                        <span className="opacity-70">#{idx + 1}</span>
                      </div>

                      {/* Stroke count across ALL layers */}
                      <div className="flex items-center justify-between text-[9px] opacity-75">
                        <span>{totalStrokes} strokes</span>
                      </div>
                    </div>

                    {/* Quick hover actions inside tile */}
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

                  {/* Label below tile (timestamp): 11px, #93A571, text-center, mt-1 */}
                  <span className="text-[11px] font-mono text-[#93A571] text-center mt-1">
                    {formatTime(frame.timestamp)}
                  </span>

                  {/* Active layer indicator label below selected tile (only when >1 layer) */}
                  {isSelected && layers.length > 1 && (
                    <span className="text-[10px] text-[#D1A4A3] italic font-medium -mt-0.5">
                      {activeLayer?.name ?? 'Layer 1'}
                    </span>
                  )}
                </div>
              );
            })}

            {/* Quick add keyframe tile button */}
            <div className="flex flex-col items-center shrink-0">
              <Tooltip label="Add Keyframe" shortcut={{ mac: 'K', win: 'K' }} position="top">
                <button
                  onClick={onAddKeyframe}
                  className="w-[66px] h-[66px] border border-dashed border-[#93A571] rounded-[6px] flex flex-col items-center justify-center gap-1 text-[#93A571] hover:border-[#D1A4A3] hover:text-[#D1A4A3] hover:bg-[#262422] transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span className="text-[10px]">Add</span>
                </button>
              </Tooltip>
              <span className="text-[11px] font-mono text-transparent mt-1 select-none">
                00:00
              </span>
            </div>
          </div>
        </div>

        {/* Track Row 2: YouTube Video */}
        <div className="flex items-center">
          {/* Left label column: width 160px */}
          <div className="w-[160px] shrink-0 px-4 flex items-center gap-2">
            <Tooltip label="Show / Hide Track" position="top">
              <button
                onClick={() => setIsVideoTrackVisible((prev) => !prev)}
                className="w-5 h-5 flex items-center justify-center cursor-pointer text-[#93A571] hover:text-[#D1A4A3] transition-colors"
                aria-label={isVideoTrackVisible ? 'Hide Video Track' : 'Show Video Track'}
              >
                {isVideoTrackVisible ? (
                  <Eye className="w-3.5 h-3.5 text-[#93A571] hover:text-[#D1A4A3] transition-colors" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5 text-[#9F9F9F] hover:text-[#D1A4A3] transition-colors" />
                )}
              </button>
            </Tooltip>
            <span className="text-sm font-medium text-[#D1A4A3] truncate" title={currentVideo.title}>
              {currentVideo.title}
            </span>
          </div>

          {/* Right content: YouTube video bar in #C2D7AF + + Add video button */}
          <div
            className="flex-1 overflow-x-auto flex items-center gap-3 py-1 px-2 no-scrollbar transition-opacity duration-150 ease"
            style={{ opacity: isVideoTrackVisible ? 1 : 0.35 }}
          >
            {/* YouTube video bar (Background: #C2D7AF) */}
            <div
              className="h-[66px] min-w-[280px] max-w-[500px] flex-1 bg-[#C2D7AF] rounded-[6px] border border-[rgba(0,0,0,0.08)] flex items-center justify-between px-3 relative overflow-hidden select-none cursor-pointer"
              onClick={() => onSeek(currentTime)}
            >
              <div className="flex items-center gap-2.5 z-10 text-[#151514]">
                <div className="w-8 h-8 rounded bg-[#151514]/15 flex items-center justify-center font-bold text-xs">
                  YT
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate max-w-[200px] text-[#151514]">
                    {currentVideo.title}
                  </div>
                  <div className="text-[10px] opacity-75 font-mono">
                    {formatTime(duration)} · {currentVideo.channelTitle}
                  </div>
                </div>
              </div>

              {/* Video playback indicator line */}
              <div
                className="absolute left-0 top-0 bottom-0 bg-[#D1A4A3]/25 pointer-events-none"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {/* "+ Add video" button: 66px height, 112px width, border 1px dashed #93A571 */}
            <Tooltip label="Add Video" shortcut={{ mac: '/', win: '/' }} position="top">
              <button
                onClick={onOpenVideoSearch}
                className="h-[66px] w-[112px] border border-dashed border-[#93A571] rounded-[6px] bg-transparent text-[#93A571] text-[13px] hover:border-[#D1A4A3] hover:text-[#F5F5F4] hover:bg-[#262422] transition-colors cursor-pointer flex flex-col items-center justify-center gap-1 shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Add video</span>
              </button>
            </Tooltip>
          </div>
        </div>
      </div>
    </div>
  );
};
