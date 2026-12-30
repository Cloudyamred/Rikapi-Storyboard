/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Eraser, MousePointerClick, Trash2, Check } from 'lucide-react';
import { EraserMode } from '../types';

interface EraserIslandProps {
  isOpen: boolean;
  onClose: () => void;
  eraserMode: EraserMode;
  onSelectEraserMode: (mode: EraserMode) => void;
  eraserSize: number;
  onSelectEraserSize: (size: number) => void;
  onClearCanvas: () => void;
}

const BRUSH_ERASER_SIZES = [
  { label: 'Fine', value: 6, dotSize: 5 },
  { label: 'Medium', value: 14, dotSize: 9 },
  { label: 'Thick', value: 28, dotSize: 15 },
  { label: 'Heavy', value: 54, dotSize: 22 },
];

export const EraserIsland: React.FC<EraserIslandProps> = ({
  isOpen,
  eraserMode,
  onSelectEraserMode,
  eraserSize,
  onSelectEraserSize,
  onClearCanvas,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed right-12 top-[54px] w-[270px] bg-[#1E1D1C]/88 backdrop-blur-2xl border border-white/[0.08] rounded-[20px] shadow-[0_16px_40px_rgba(0,0,0,0.65)] flex flex-col divide-y divide-white/[0.08] overflow-hidden z-50 select-none animate-in fade-in zoom-in-95 duration-100"
      onClick={(e) => e.stopPropagation()}
      aria-label="Eraser options island"
    >
      {/* 1. Brush Eraser Section (Bit-by-Bit) with Size Templates */}
      <div className="p-4 flex flex-col gap-2.5">
        <button
          onClick={() => onSelectEraserMode('brush')}
          className={`flex items-center justify-between text-left p-2.5 rounded-xl transition-all cursor-pointer ${
            eraserMode === 'brush'
              ? 'bg-white/[0.08] text-[#D1A4A3] font-medium border border-[#D1A4A3]/40'
              : 'hover:bg-white/[0.04] text-[#E6E4DF]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Eraser className="w-4 h-4 shrink-0 text-[#D1A4A3]" />
            <span className="text-[13px] font-medium leading-tight">Brush Eraser</span>
          </div>
          {eraserMode === 'brush' && <Check className="w-3.5 h-3.5 text-[#D1A4A3]" />}
        </button>

        {/* Size Templates for Brush Eraser */}
        <div className="flex flex-col gap-1.5 pt-1">
          <span className="text-[11px] font-medium text-[#8E8A85] px-1">Brush Sizes</span>
          <div className="grid grid-cols-4 gap-1.5">
            {BRUSH_ERASER_SIZES.map((sz) => {
              const isSelected = eraserMode === 'brush' && eraserSize === sz.value;
              return (
                <button
                  key={sz.value}
                  onClick={() => {
                    onSelectEraserMode('brush');
                    onSelectEraserSize(sz.value);
                  }}
                  className={`py-1.5 px-1 rounded-xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#D1A4A3] text-[#151514] font-semibold shadow-sm'
                      : 'bg-white/[0.04] text-[#A8A49F] hover:text-[#F5F5F4] hover:bg-white/[0.08]'
                  }`}
                  title={`${sz.label} (${sz.value}px)`}
                >
                  <div
                    className="rounded-full bg-current shrink-0"
                    style={{ width: `${sz.dotSize}px`, height: `${sz.dotSize}px` }}
                  />
                  <span className="text-[10px]">{sz.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. Object Eraser Section (Entire Stroke Removal) */}
      <div className="p-4 flex flex-col gap-2">
        <button
          onClick={() => onSelectEraserMode('object')}
          className={`flex items-center justify-between text-left p-2.5 rounded-xl transition-all cursor-pointer ${
            eraserMode === 'object'
              ? 'bg-white/[0.08] text-[#93A571] font-medium border border-[#93A571]/50'
              : 'hover:bg-white/[0.04] text-[#E6E4DF]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <MousePointerClick className="w-4 h-4 shrink-0 text-[#93A571]" />
            <span className="text-[13px] font-medium leading-tight">Object Eraser</span>
          </div>
          {eraserMode === 'object' && <Check className="w-3.5 h-3.5 text-[#93A571]" />}
        </button>
      </div>

      {/* 3. Quick Action: Clear Active Canvas Frame */}
      <div className="p-3">
        <button
          onClick={onClearCanvas}
          className="w-full h-[36px] px-3 rounded-xl flex items-center justify-center gap-2 text-xs font-medium text-[#E87070] hover:bg-[#E87070]/15 transition-colors cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear Canvas Frame</span>
        </button>
      </div>
    </div>
  );
};
