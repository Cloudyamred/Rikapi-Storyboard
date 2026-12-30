import React from 'react';
import {
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Copy,
  Plus,
  Settings,
} from 'lucide-react';
import { Tooltip } from './Tooltip';

interface BottomToolbarProps {
  isTimelineOpen: boolean;
  onToggleTimeline: () => void;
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
}

export const BottomToolbar: React.FC<BottomToolbarProps> = ({
  isTimelineOpen,
  onToggleTimeline,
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
}) => {
  return (
    <footer className="fixed bottom-0 left-0 right-0 h-[52px] bg-[#262422] border-t border-[#2B2B2B] px-4 flex items-center justify-between z-40 select-none">
      {/* LEFT: Chevron toggle & Drawing Mode pill */}
      <div className="flex items-center gap-3">
        {/* Chevron toggle — Type A */}
        <Tooltip label="Toggle Timeline" position="top">
          <button
            onClick={onToggleTimeline}
            className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-[#2B2B2B] transition-colors group cursor-pointer"
            aria-label="Toggle timeline panel"
          >
            <ChevronUp
              className={`w-4 h-4 text-[#93A571] group-hover:text-[#A8BE88] transition-transform duration-200 ${
                isTimelineOpen ? 'rotate-180' : ''
              }`}
            />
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
        {/* Frame nav < — Type B */}
        <Tooltip label="Previous Frame" shortcut={{ mac: '[', win: '[' }} position="top">
          <button
            onClick={onPrevFrame}
            className="w-7 h-7 flex items-center justify-center text-[#9F9F9F] hover:text-[#D1A4A3] transition-colors cursor-pointer"
            aria-label="Previous frame"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </Tooltip>

        {/* Play/Pause — Type A */}
        <Tooltip label="Play / Pause" shortcut={{ mac: 'Space', win: 'Space' }} position="top">
          <button
            onClick={onTogglePlay}
            className="w-8 h-8 rounded-lg bg-[#2B2B2B] hover:bg-[#3A3A3A] flex items-center justify-center transition-colors cursor-pointer"
            aria-label={isPlaying ? 'Pause video' : 'Play video'}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 text-[#93A571] fill-[#93A571]" />
            ) : (
              <Play className="w-4 h-4 text-[#93A571] fill-[#93A571] ml-0.5" />
            )}
          </button>
        </Tooltip>

        {/* Frame nav > — Type B */}
        <Tooltip label="Next Frame" shortcut={{ mac: ']', win: ']' }} position="top">
          <button
            onClick={onNextFrame}
            className="w-7 h-7 flex items-center justify-center text-[#9F9F9F] hover:text-[#D1A4A3] transition-colors cursor-pointer"
            aria-label="Next frame"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </Tooltip>

        {/* Undo — Type B */}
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

        {/* Redo — Type B */}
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

        {/* Onion Skin — Type B Special Container */}
        <Tooltip label="Onion Skin" shortcut={{ mac: 'O', win: 'O' }} position="top">
          <button
            onClick={onToggleOnionSkin}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer group ${
              isOnionSkinActive
                ? 'bg-[rgba(209,164,163,0.12)] text-[#D1A4A3]'
                : 'bg-[#2B2B2B] text-[#9F9F9F] hover:text-[#D1A4A3]'
            }`}
            aria-label="Toggle onion skin"
          >
            <Copy className="w-4 h-4 transition-colors" />
          </button>
        </Tooltip>

        {/* + Add Keyframe button */}
        <Tooltip label="Add Keyframe" shortcut={{ mac: 'K', win: 'K' }} position="top">
          <button
            onClick={onAddKeyframe}
            className="h-[30px] px-3 rounded-lg border border-[#93A571] text-[#93A571] text-[13px] font-medium bg-transparent hover:border-[#D1A4A3] hover:text-[#D1A4A3] transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Keyframe</span>
          </button>
        </Tooltip>
      </div>

      {/* RIGHT: Settings gear — Type B */}
      <div className="flex items-center">
        <Tooltip label="Settings" position="top">
          <button
            onClick={onToggleSettings}
            className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
              isSettingsOpen
                ? 'text-[#D1A4A3] bg-[rgba(209,164,163,0.10)]'
                : 'text-[#9F9F9F] hover:text-[#D1A4A3] hover:bg-[#2B2B2B]'
            }`}
            aria-label="Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </Tooltip>
      </div>
    </footer>
  );
};
