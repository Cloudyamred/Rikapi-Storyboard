/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import { Volume2, VolumeX, Sliders, Gauge, ChevronDown, Check } from 'lucide-react';

interface SettingsPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  volume: number;
  onVolumeChange: (vol: number) => void;
  quality: string;
  onQualityChange: (quality: string) => void;
  playbackSpeed: number;
  onPlaybackSpeedChange: (speed: number) => void;
  bottomOffset?: number;
}

export const SettingsPopover: React.FC<SettingsPopoverProps> = ({
  isOpen,
  volume,
  onVolumeChange,
  quality,
  onQualityChange,
  playbackSpeed,
  onPlaybackSpeedChange,
  bottomOffset = 90,
}) => {
  const [isQualityMenuOpen, setIsQualityMenuOpen] = useState(false);
  const [isSpeedMenuOpen, setIsSpeedMenuOpen] = useState(false);
  const volumeTrackRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const qualityOptions = [
    { label: '1080p', value: '1080p HD' },
    { label: '720p', value: '720p' },
    { label: '480p', value: '480p' },
    { label: 'Auto', value: 'Auto' },
  ];

  const speedOptions = [
    { label: '0.25x', value: 0.25 },
    { label: '0.5x', value: 0.5 },
    { label: '0.75x', value: 0.75 },
    { label: '1.0x', value: 1.0 },
    { label: '1.25x', value: 1.25 },
    { label: '1.5x', value: 1.5 },
    { label: '2.0x', value: 2.0 },
  ];

  const volumePercent = Math.max(0, Math.min(100, volume));

  // Handle direct click / dragging on volume pill bar
  const handleVolumeSeek = (clientX: number) => {
    if (!volumeTrackRef.current) return;
    const rect = volumeTrackRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    onVolumeChange(Math.round(ratio * 100));
  };

  const handleVolumePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    handleVolumeSeek(e.clientX);

    const onPointerMove = (ev: PointerEvent) => {
      handleVolumeSeek(ev.clientX);
    };

    const onPointerUp = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  // Display label for quality (strip ' HD' suffix if needed to match screenshot '1080p')
  const currentQualityLabel = quality.replace(' HD', '');

  return (
    <div
      className="fixed right-4 w-[290px] bg-[#1E1D1C]/88 backdrop-blur-2xl border border-white/[0.08] rounded-[20px] shadow-[0_16px_40px_rgba(0,0,0,0.65)] flex flex-col divide-y divide-white/[0.08] overflow-visible z-50 select-none animate-in fade-in zoom-in-95 duration-100"
      style={{ bottom: `${bottomOffset}px` }}
      onClick={(e) => {
        e.stopPropagation();
        setIsQualityMenuOpen(false);
        setIsSpeedMenuOpen(false);
      }}
    >
      {/* 1. Volume Row: Speaker Icon + Full Pink Capsule Bar */}
      <div className="h-[52px] px-4.5 flex items-center gap-3.5">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onVolumeChange(volume === 0 ? 80 : 0);
          }}
          className="text-[#8E8A85] hover:text-[#F5F5F4] transition-colors cursor-pointer shrink-0"
          title={volume === 0 ? 'Unmute' : 'Mute'}
        >
          {volume === 0 ? (
            <VolumeX className="w-5 h-5 shrink-0" />
          ) : (
            <Volume2 className="w-5 h-5 shrink-0" />
          )}
        </button>

        {/* Capsule Volume Slider with Pink Fill */}
        <div
          ref={volumeTrackRef}
          onPointerDown={handleVolumePointerDown}
          className="relative flex-1 h-[10px] bg-[#141413] rounded-full overflow-hidden flex items-center cursor-pointer group py-2 -my-2"
          title={`Volume: ${volume}%`}
        >
          <div className="w-full h-[10px] bg-[#141413] rounded-full overflow-hidden relative">
            <div
              className="h-full bg-[#D1A4A3] rounded-full transition-all duration-75 group-hover:bg-[#DCACA9]"
              style={{ width: `${volumePercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* 2. Quality Row: Sliders Icon + 'Quality' + Olive Green Pill Selector */}
      <div className="h-[52px] px-4.5 flex items-center justify-between relative">
        <div className="flex items-center gap-3 text-[#A8A49F]">
          <Sliders className="w-5 h-5 text-[#8E8A85] shrink-0" />
          <span className="text-[15px] font-normal text-[#A8A49F]">Quality</span>
        </div>

        <div className="relative">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsQualityMenuOpen((prev) => !prev);
              setIsSpeedMenuOpen(false);
            }}
            className="border-2 border-[#93A571] rounded-xl px-3 py-1 flex items-center gap-1.5 text-[#93A571] font-medium text-[15px] bg-[#1E1D1C]/40 hover:bg-[#93A571]/10 transition-colors cursor-pointer"
          >
            <span>{currentQualityLabel}</span>
            <ChevronDown
              className={`w-4 h-4 text-[#93A571] transition-transform duration-150 ${
                isQualityMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {/* Quality Dropdown Menu */}
          {isQualityMenuOpen && (
            <div className="absolute right-0 bottom-full mb-2 w-32 bg-[#1E1D1C]/95 backdrop-blur-2xl border border-white/[0.08] rounded-xl shadow-2xl py-1 z-50 flex flex-col divide-y divide-white/[0.06]">
              {qualityOptions.map((opt) => {
                const isSelected = quality === opt.value || currentQualityLabel === opt.label;
                return (
                  <button
                    key={opt.value}
                    onClick={(e) => {
                      e.stopPropagation();
                      onQualityChange(opt.value);
                      setIsQualityMenuOpen(false);
                    }}
                    className={`px-3 py-1.5 text-xs text-left flex items-center justify-between transition-colors cursor-pointer ${
                      isSelected
                        ? 'text-[#93A571] font-semibold bg-white/[0.04]'
                        : 'text-[#E6E4DF] hover:bg-white/[0.06]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {isSelected && <Check className="w-3 h-3 text-[#93A571]" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 3. Playback Speed Row: Gauge Icon + 'Playback speed' + Olive Green Pill Selector */}
      <div className="h-[52px] px-4.5 flex items-center justify-between relative">
        <div className="flex items-center gap-3 text-[#A8A49F]">
          <Gauge className="w-5 h-5 text-[#8E8A85] shrink-0" />
          <span className="text-[15px] font-normal text-[#A8A49F]">Playback speed</span>
        </div>

        <div className="relative">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsSpeedMenuOpen((prev) => !prev);
              setIsQualityMenuOpen(false);
            }}
            className="border-2 border-[#93A571] rounded-xl px-3 py-1 flex items-center gap-1.5 text-[#93A571] font-medium text-[15px] bg-[#1E1D1C]/40 hover:bg-[#93A571]/10 transition-colors cursor-pointer"
          >
            <span>{playbackSpeed.toFixed(1)}x</span>
            <ChevronDown
              className={`w-4 h-4 text-[#93A571] transition-transform duration-150 ${
                isSpeedMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {/* Speed Dropdown Menu */}
          {isSpeedMenuOpen && (
            <div className="absolute right-0 bottom-full mb-2 w-32 bg-[#1E1D1C]/95 backdrop-blur-2xl border border-white/[0.08] rounded-xl shadow-2xl py-1 z-50 flex flex-col divide-y divide-white/[0.06]">
              {speedOptions.map((opt) => {
                const isSelected = playbackSpeed === opt.value;
                return (
                  <button
                    key={opt.label}
                    onClick={(e) => {
                      e.stopPropagation();
                      onPlaybackSpeedChange(opt.value);
                      setIsSpeedMenuOpen(false);
                    }}
                    className={`px-3 py-1.5 text-xs text-left flex items-center justify-between transition-colors cursor-pointer ${
                      isSelected
                        ? 'text-[#93A571] font-semibold bg-white/[0.04]'
                        : 'text-[#E6E4DF] hover:bg-white/[0.06]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {isSelected && <Check className="w-3 h-3 text-[#93A571]" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
