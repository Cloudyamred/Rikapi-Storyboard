/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef } from 'react';
import {
  Pen,
  Highlighter,
  MoveRight,
  Minus,
  Square,
  Circle,
  Type,
  Palette,
  Check,
} from 'lucide-react';
import { DrawingTool } from '../types';

interface PenIslandProps {
  isOpen: boolean;
  onClose: () => void;
  tool: DrawingTool;
  onSelectTool: (tool: DrawingTool) => void;
  strokeWidth: number;
  onSelectStrokeWidth: (w: number) => void;
  color: string;
  onSelectColor: (color: string) => void;
  pressureEnabled: boolean;
  onTogglePressure: (enabled: boolean) => void;
}

// User-provided Color Hunt Palette + studio essentials
const THEME_PALETTE = [
  { name: 'Dusty Rose', hex: '#D1A4A3' },
  { name: 'Pastel Pink', hex: '#FFDCDC' },
  { name: 'Vanilla Cream', hex: '#FFF9D6' },
  { name: 'Sage Olive', hex: '#93A571' },
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Charcoal', hex: '#151514' },
  { name: 'Crimson Red', hex: '#E87070' },
  { name: 'Sky Blue', hex: '#38BDF8' },
];

const PEN_SIZES = [
  { label: 'Fine', value: 2, dotSize: 4 },
  { label: 'Medium', value: 5, dotSize: 7 },
  { label: 'Thick', value: 10, dotSize: 11 },
  { label: 'Bold', value: 18, dotSize: 16 },
  { label: 'Heavy', value: 28, dotSize: 22 },
];

const SHAPE_OPTIONS: { id: DrawingTool; label: string; icon: React.ReactNode }[] = [
  { id: 'pen', label: 'Pen', icon: <Pen className="w-4 h-4" /> },
  { id: 'highlighter', label: 'Marker', icon: <Highlighter className="w-4 h-4" /> },
  { id: 'arrow', label: 'Arrow', icon: <MoveRight className="w-4 h-4" /> },
  { id: 'line', label: 'Line', icon: <Minus className="w-4 h-4" /> },
  { id: 'rect', label: 'Box', icon: <Square className="w-4 h-4" /> },
  { id: 'circle', label: 'Circle', icon: <Circle className="w-4 h-4" /> },
  { id: 'text', label: 'Text', icon: <Type className="w-4 h-4" /> },
];

export const PenIsland: React.FC<PenIslandProps> = ({
  isOpen,
  tool,
  onSelectTool,
  strokeWidth,
  onSelectStrokeWidth,
  color,
  onSelectColor,
  pressureEnabled,
  onTogglePressure,
}) => {
  const customColorInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  return (
    <div
      className="fixed right-20 top-[54px] w-[300px] max-h-[calc(100vh-140px)] bg-[#1E1D1C]/88 backdrop-blur-2xl border border-white/[0.08] rounded-[20px] shadow-[0_16px_40px_rgba(0,0,0,0.65)] flex flex-col divide-y divide-white/[0.08] overflow-y-auto no-scrollbar z-50 select-none animate-in fade-in zoom-in-95 duration-100"
      onClick={(e) => e.stopPropagation()}
      aria-label="Pen settings island"
    >
      {/* 1. Header & Size Templates */}
      <div className="p-4 flex flex-col gap-2.5">
        <div className="flex items-center justify-between text-[13px]">
          <span className="font-medium text-[#E6E4DF]">Stroke Sizes</span>
          <span className="text-[12px] font-mono text-[#D1A4A3] font-semibold">{strokeWidth}px</span>
        </div>

        {/* Template Buttons */}
        <div className="grid grid-cols-5 gap-1.5">
          {PEN_SIZES.map((sz) => {
            const isSelected = strokeWidth === sz.value && tool === 'pen';
            return (
              <button
                key={sz.value}
                onClick={() => {
                  onSelectStrokeWidth(sz.value);
                  onSelectTool('pen');
                }}
                className={`py-1.5 px-1 rounded-xl flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#D1A4A3] text-[#151514] shadow-md font-semibold'
                    : 'bg-white/[0.04] text-[#A8A49F] hover:text-[#F5F5F4] hover:bg-white/[0.08]'
                }`}
                title={`${sz.label} (${sz.value}px)`}
              >
                <div
                  className="rounded-full shrink-0"
                  style={{
                    width: `${sz.dotSize}px`,
                    height: `${sz.dotSize}px`,
                    backgroundColor: isSelected ? '#151514' : color,
                  }}
                />
                <span className="text-[10px] truncate max-w-full">{sz.label}</span>
              </button>
            );
          })}
        </div>

        {/* Fine-Tuning Slider */}
        <div className="flex items-center gap-2 pt-1">
          <input
            type="range"
            min={1}
            max={40}
            value={strokeWidth}
            onChange={(e) => {
              onSelectStrokeWidth(parseInt(e.target.value, 10));
              onSelectTool('pen');
            }}
            className="w-full h-[6px] bg-[#141413] rounded-full appearance-none cursor-pointer accent-[#D1A4A3]"
          />
        </div>
      </div>

      {/* 2. Shape / Tool Templates */}
      <div className="p-4 flex flex-col gap-2">
        <span className="text-[13px] font-medium text-[#E6E4DF]">Shapes & Options</span>
        <div className="grid grid-cols-4 gap-1.5">
          {SHAPE_OPTIONS.map((opt) => {
            const isSelected = tool === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => onSelectTool(opt.id)}
                className={`py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-1 text-xs transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-white/[0.12] text-[#D1A4A3] border border-[#D1A4A3]/50 font-medium'
                    : 'bg-white/[0.03] text-[#A8A49F] hover:text-[#F5F5F4] hover:bg-white/[0.07] border border-transparent'
                }`}
              >
                {opt.icon}
                <span className="text-[10px]">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Color Palette & Custom Picker */}
      <div className="p-4 flex flex-col gap-2.5">
        <div className="flex items-center justify-between text-[13px]">
          <span className="font-medium text-[#E6E4DF]">Color</span>
          {/* Custom color trigger button */}
          <button
            onClick={() => customColorInputRef.current?.click()}
            className="text-[11px] text-[#93A571] hover:text-[#C2D7AF] flex items-center gap-1 transition-colors cursor-pointer font-medium"
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Custom</span>
          </button>
          <input
            ref={customColorInputRef}
            type="color"
            value={color}
            onChange={(e) => onSelectColor(e.target.value)}
            className="sr-only"
          />
        </div>

        {/* Preset Swatches Grid */}
        <div className="grid grid-cols-4 gap-2">
          {THEME_PALETTE.map((c) => {
            const isSelected = color.toLowerCase() === c.hex.toLowerCase();
            return (
              <button
                key={c.hex}
                onClick={() => onSelectColor(c.hex)}
                className={`h-8 rounded-xl flex items-center justify-center transition-all border cursor-pointer ${
                  isSelected
                    ? 'scale-105 border-white shadow-md ring-2 ring-white/30'
                    : 'border-white/10 opacity-90 hover:opacity-100 hover:scale-105'
                }`}
                style={{ backgroundColor: c.hex }}
                title={c.name}
              >
                {isSelected && (
                  <Check
                    className={`w-4 h-4 ${
                      c.hex === '#FFFFFF' || c.hex === '#FFF9D6' || c.hex === '#FFDCDC'
                        ? 'text-[#151514]'
                        : 'text-white'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Stylus Pressure Sensitivity */}
      <div className="px-4 py-3 flex items-center justify-between">
        <div className="flex flex-col">
          <span className="text-[13px] font-medium text-[#E6E4DF]">Stylus Pressure</span>
          <span className="text-[11px] text-[#8E8A85]">Dynamic stroke width for tablets</span>
        </div>

        {/* Toggle switch */}
        <button
          onClick={() => {
            onTogglePressure(!pressureEnabled);
            onSelectTool('pen');
          }}
          className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer flex items-center ${
            pressureEnabled ? 'bg-[#D1A4A3]' : 'bg-[#141413]'
          }`}
          title={pressureEnabled ? 'Disable pen tablet pressure' : 'Enable pen tablet pressure'}
        >
          <div
            className={`w-5 h-5 rounded-full bg-white shadow-md transition-transform ${
              pressureEnabled ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>
    </div>
  );
};
