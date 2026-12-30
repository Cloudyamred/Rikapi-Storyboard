import React, { useState, useRef, useEffect } from 'react';
import {
  Pen,
  Highlighter,
  MoveRight,
  Minus,
  Square,
  Circle,
  Type,
  Eraser,
  Undo2,
  Redo2,
  Trash2,
  Palette,
  ChevronDown,
  Layers,
  Download,
} from 'lucide-react';
import { DrawingTool } from '../types';

interface ToolbarProps {
  tool: DrawingTool;
  onSelectTool: (tool: DrawingTool) => void;
  color: string;
  onSelectColor: (color: string) => void;
  strokeWidth: number;
  onSelectStrokeWidth: (w: number) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
  onSaveKeyframe: () => void;
  currentFrameIndex: number;
  totalFrames: number;
  onPrevFrame: () => void;
  onNextFrame: () => void;
  onAddNewCanvas: () => void;
  isSidebarOpen?: boolean;
  onToggleSidebar?: () => void;
  onOpenExport?: () => void;
}

// User-provided Color Hunt Palette: #d8a2a2, #ffdcdc, #fff9d6, #8ea66b
const THEME_PALETTE = [
  { name: 'Dusty Rose (Theme)', hex: '#d8a2a2' },
  { name: 'Pastel Pink (Theme)', hex: '#ffdcdc' },
  { name: 'Vanilla Cream (Theme)', hex: '#fff9d6' },
  { name: 'Sage Olive (Theme)', hex: '#8ea66b' },
  { name: 'White', hex: '#ffffff' },
  { name: 'Charcoal', hex: '#121614' },
  { name: 'Vivid Red', hex: '#ef4444' },
  { name: 'Cyan Sky', hex: '#38bdf8' },
];

const STROKE_WIDTHS = [
  { label: 'Fine', value: 2 },
  { label: 'Medium', value: 5 },
  { label: 'Thick', value: 10 },
  { label: 'Bold', value: 18 },
  { label: 'Heavy', value: 28 },
];

export const Toolbar: React.FC<ToolbarProps> = ({
  tool,
  onSelectTool,
  color,
  onSelectColor,
  strokeWidth,
  onSelectStrokeWidth,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onClear,
  totalFrames,
  isSidebarOpen,
  onToggleSidebar,
  onOpenExport,
}) => {
  // Popover state
  const [isToolPickerOpen, setIsToolPickerOpen] = useState(false);
  const [isColorPickerOpen, setIsColorPickerOpen] = useState(false);
  const [isSizePickerOpen, setIsSizePickerOpen] = useState(false);

  const toolPickerRef = useRef<HTMLDivElement>(null);
  const colorPickerRef = useRef<HTMLDivElement>(null);
  const sizePickerRef = useRef<HTMLDivElement>(null);

  // Close popup cards when clicked outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        toolPickerRef.current &&
        !toolPickerRef.current.contains(target) &&
        colorPickerRef.current &&
        !colorPickerRef.current.contains(target) &&
        sizePickerRef.current &&
        !sizePickerRef.current.contains(target)
      ) {
        setIsToolPickerOpen(false);
        setIsColorPickerOpen(false);
        setIsSizePickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const tools: { id: DrawingTool; label: string; icon: React.ReactNode; shortcut: string }[] = [
    { id: 'pen', label: 'Pen', icon: <Pen className="w-4 h-4" />, shortcut: 'P' },
    { id: 'highlighter', label: 'Marker', icon: <Highlighter className="w-4 h-4" />, shortcut: 'H' },
    { id: 'arrow', label: 'Arrow', icon: <MoveRight className="w-4 h-4" />, shortcut: 'A' },
    { id: 'line', label: 'Line', icon: <Minus className="w-4 h-4" />, shortcut: 'L' },
    { id: 'rect', label: 'Box', icon: <Square className="w-4 h-4" />, shortcut: 'R' },
    { id: 'circle', label: 'Circle', icon: <Circle className="w-4 h-4" />, shortcut: 'C' },
    { id: 'text', label: 'Text', icon: <Type className="w-4 h-4" />, shortcut: 'T' },
  ];

  const currentToolObj = tools.find((t) => t.id === tool) || {
    id: 'eraser',
    label: 'Eraser',
    icon: <Eraser className="w-4 h-4" />,
    shortcut: 'E',
  };

  const isAnyPopupOpen = isToolPickerOpen || isColorPickerOpen || isSizePickerOpen;

  return (
    <div className="w-full flex flex-col items-center select-none relative">
      {/* Backdrop overlay to close popups on tap/click anywhere */}
      {isAnyPopupOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/10 backdrop-blur-[0.5px]"
          onClick={() => {
            setIsToolPickerOpen(false);
            setIsColorPickerOpen(false);
            setIsSizePickerOpen(false);
          }}
          aria-hidden="true"
        />
      )}

      {/* ============================================================ */}
      {/* 1. EXPANDABLE POPUP CARDS (Rendered with z-50 above everything) */}
      {/* ============================================================ */}

      {/* Drawing Tools Popup Card */}
      {isToolPickerOpen && (
        <div
          ref={toolPickerRef}
          className="fixed bottom-16 sm:bottom-20 left-1/2 -translate-x-1/2 z-50 p-3 rounded-[20px] bg-[#1E1D1C]/90 backdrop-blur-2xl border border-white/[0.08] shadow-[0_16px_40px_rgba(0,0,0,0.65)] w-60 sm:w-64 max-w-[calc(100vw-24px)] grid grid-cols-2 gap-1.5 animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="col-span-2 px-2 py-1 text-[10px] uppercase font-bold tracking-wider text-[#93A571] border-b border-white/[0.08] mb-1 flex items-center justify-between">
            <span>Drawing Tools</span>
            <span className="text-[10px] text-[#8E8A85] font-normal">Choose tool</span>
          </div>
          {tools.map((t) => {
            const isActive = tool === t.id;
            return (
              <button
                key={t.id}
                onClick={() => {
                  onSelectTool(t.id);
                  setIsToolPickerOpen(false);
                }}
                className={`flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-[#d8a2a2] text-[#121614] font-bold shadow-xs'
                    : 'text-stone-300 hover:text-white hover:bg-[#202922]'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
                <span className="ml-auto text-[9px] font-mono opacity-50">{t.shortcut}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Color Palette Popup Card */}
      {isColorPickerOpen && (
        <div
          ref={colorPickerRef}
          className="fixed bottom-16 sm:bottom-20 left-1/2 -translate-x-1/2 z-50 p-4 rounded-[20px] bg-[#1E1D1C]/90 backdrop-blur-2xl border border-white/[0.08] shadow-[0_16px_40px_rgba(0,0,0,0.65)] w-64 max-w-[calc(100vw-24px)] animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/[0.08] text-[10px] uppercase font-bold tracking-wider text-[#93A571]">
            <span>Palette Colors</span>
            <label className="flex items-center gap-1 cursor-pointer text-[#ffdcdc] hover:text-white transition-colors">
              <Palette className="w-3.5 h-3.5" />
              <span className="text-[10px] font-medium">Custom</span>
              <input
                type="color"
                value={color}
                onChange={(e) => {
                  onSelectColor(e.target.value);
                  if (tool === 'eraser') onSelectTool('pen');
                }}
                className="sr-only"
              />
            </label>
          </div>

          {/* Preset swatches grid */}
          <div className="grid grid-cols-4 gap-2">
            {THEME_PALETTE.map((c) => {
              const isSelected = color.toLowerCase() === c.hex.toLowerCase();
              return (
                <button
                  key={c.hex}
                  onClick={() => {
                    onSelectColor(c.hex);
                    if (tool === 'eraser') onSelectTool('pen');
                    setIsColorPickerOpen(false);
                  }}
                  className={`h-8 rounded-xl flex items-center justify-center transition-all border ${
                    isSelected
                      ? 'scale-105 border-white shadow-md ring-2 ring-white/30'
                      : 'border-white/10 opacity-90 hover:opacity-100 hover:scale-105'
                  }`}
                  style={{ backgroundColor: c.hex }}
                  title={c.name}
                >
                  {isSelected && <span className="w-2 h-2 rounded-full bg-white shadow-xs" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Brush Size Popup Card */}
      {isSizePickerOpen && (
        <div
          ref={sizePickerRef}
          className="fixed bottom-16 sm:bottom-20 left-1/2 -translate-x-1/2 z-50 p-3 rounded-[20px] bg-[#1E1D1C]/90 backdrop-blur-2xl border border-white/[0.08] shadow-[0_16px_40px_rgba(0,0,0,0.65)] w-48 max-w-[calc(100vw-24px)] flex flex-col gap-1.5 animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="px-2 py-1 text-[10px] uppercase font-bold tracking-wider text-[#93A571] border-b border-white/[0.08] mb-0.5">
            Stroke Thickness
          </div>
          {STROKE_WIDTHS.map((sw) => {
            const isSelected = strokeWidth === sw.value;
            return (
              <button
                key={sw.value}
                onClick={() => {
                  onSelectStrokeWidth(sw.value);
                  setIsSizePickerOpen(false);
                }}
                className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition-colors ${
                  isSelected
                    ? 'bg-[#d8a2a2] text-[#121614] font-bold shadow-xs'
                    : 'text-stone-300 hover:text-white hover:bg-[#202922]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span
                    className={`rounded-full shrink-0 ${isSelected ? 'bg-[#121614]' : 'bg-stone-300'}`}
                    style={{
                      width: `${Math.min(Math.max(sw.value, 4), 14)}px`,
                      height: `${Math.min(Math.max(sw.value, 4), 14)}px`,
                    }}
                  />
                  <span>{sw.label}</span>
                </span>
                <span className="font-mono text-[11px] opacity-75">{sw.value}px</span>
              </button>
            );
          })}
        </div>
      )}

      {/* ============================================================ */}
      {/* 2. ANCHORED DOCK CONTAINER WITH SCROLL SUPPORT               */}
      {/* ============================================================ */}
      <div className="w-full flex items-center justify-center">
        {/* Horizontal scroll wrapper if screen width is narrow */}
        <div className="max-w-full overflow-x-auto no-scrollbar py-0.5 px-1 flex items-center justify-start sm:justify-center">
          <div className="inline-flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-1.5 rounded-2xl bg-[#181f1a] border border-[#2c382f] shadow-xl shrink-0">
            
            {/* 1. TOOL PICKER TRIGGER */}
            <button
              onClick={() => {
                setIsToolPickerOpen((prev) => !prev);
                setIsColorPickerOpen(false);
                setIsSizePickerOpen(false);
              }}
              className={`h-9 flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 rounded-xl text-xs font-semibold transition-all shrink-0 ${
                tool === 'eraser'
                  ? 'bg-[#202922] text-stone-300 hover:text-white'
                  : 'bg-[#d8a2a2] text-[#121614] shadow-xs'
              }`}
              title="Select Drawing Tool"
            >
              {currentToolObj.icon}
              <span className="font-semibold text-xs tracking-tight">
                {tool === 'eraser' ? 'Pen' : currentToolObj.label}
              </span>
              <ChevronDown
                className={`w-3 h-3 transition-transform duration-200 ${
                  isToolPickerOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* 2. QUICK ERASER TOGGLE */}
            <button
              onClick={() => onSelectTool(tool === 'eraser' ? 'pen' : 'eraser')}
              className={`h-9 flex items-center gap-1 px-2.5 rounded-xl text-xs font-medium border transition-all shrink-0 ${
                tool === 'eraser'
                  ? 'bg-[#8ea66b] text-[#121614] border-[#8ea66b] font-bold shadow-md'
                  : 'bg-[#121614] text-stone-300 border-[#28332b] hover:text-white hover:bg-[#202922]'
              }`}
              title="Toggle Eraser (E)"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span className="hidden min-[420px]:inline">Eraser</span>
            </button>

            {/* Separator */}
            <div className="h-5 w-px bg-[#2c382f] shrink-0 mx-0.5" />

            {/* 3. COLOR PICKER TRIGGER */}
            <button
              onClick={() => {
                setIsColorPickerOpen((prev) => !prev);
                setIsToolPickerOpen(false);
                setIsSizePickerOpen(false);
              }}
              className="h-9 flex items-center gap-1.5 px-2.5 rounded-xl bg-[#121614] border border-[#28332b] hover:border-[#8ea66b] transition-all shrink-0"
              title="Color Palette"
            >
              <span
                className="w-4 h-4 rounded-full border border-white/60 shadow-xs shrink-0"
                style={{ backgroundColor: color }}
              />
              <ChevronDown
                className={`w-3 h-3 text-stone-400 transition-transform ${
                  isColorPickerOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* 4. STROKE SIZE TRIGGER */}
            <button
              onClick={() => {
                setIsSizePickerOpen((prev) => !prev);
                setIsToolPickerOpen(false);
                setIsColorPickerOpen(false);
              }}
              className="h-9 flex items-center gap-1.5 px-2.5 rounded-xl bg-[#121614] border border-[#28332b] hover:border-[#8ea66b] text-xs font-mono text-stone-200 transition-all shrink-0"
              title="Brush Size"
            >
              <span
                className="rounded-full bg-[#d8a2a2] shrink-0"
                style={{
                  width: `${Math.min(Math.max(strokeWidth, 4), 10)}px`,
                  height: `${Math.min(Math.max(strokeWidth, 4), 10)}px`,
                }}
              />
              <span className="font-semibold text-xs">{strokeWidth}px</span>
              <ChevronDown
                className={`w-3 h-3 text-stone-400 transition-transform ${
                  isSizePickerOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* Separator */}
            <div className="h-5 w-px bg-[#2c382f] shrink-0 mx-0.5" />

            {/* 5. HISTORY & CLEAR ACTIONS (Undo, Redo, Clear) */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={onUndo}
                disabled={!canUndo}
                className={`h-9 w-9 flex items-center justify-center rounded-xl text-xs border border-transparent transition-colors shrink-0 ${
                  canUndo
                    ? 'bg-[#121614] text-[#fff9d6] hover:text-white hover:border-[#2c382f] hover:bg-[#202922]'
                    : 'text-stone-600 cursor-not-allowed opacity-50'
                }`}
                title="Undo (Ctrl+Z)"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={onRedo}
                disabled={!canRedo}
                className={`h-9 w-9 flex items-center justify-center rounded-xl text-xs border border-transparent transition-colors shrink-0 ${
                  canRedo
                    ? 'bg-[#121614] text-stone-300 hover:text-white hover:border-[#2c382f] hover:bg-[#202922]'
                    : 'text-stone-600 cursor-not-allowed opacity-50'
                }`}
                title="Redo (Ctrl+Y)"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={onClear}
                className="h-9 w-9 flex items-center justify-center rounded-xl text-stone-400 hover:text-[#d8a2a2] hover:bg-red-500/10 transition-colors shrink-0"
                title="Wipe Current Canvas"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Separator */}
            <div className="h-5 w-px bg-[#2c382f] shrink-0 mx-0.5" />

            {/* 6. PROJECT ACTIONS: LAYERS & EXPORT (Moved to toolbar) */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              {/* Layers Sidebar/Drawer Toggle */}
              <button
                onClick={onToggleSidebar}
                className={`h-9 flex items-center gap-1.5 px-2.5 rounded-xl border text-xs font-medium transition-colors shrink-0 ${
                  isSidebarOpen
                    ? 'bg-[#202922] border-[#8ea66b]/50 text-[#fff9d6]'
                    : 'bg-[#121614] border-[#28332b] text-stone-300 hover:text-white hover:bg-[#202922]'
                }`}
                title="Canvas Layers & Storyboard Keyframes"
              >
                <Layers className="w-3.5 h-3.5 text-[#8ea66b]" />
                <span className="hidden min-[480px]:inline">Layers</span>
                <span className="px-1.5 py-0.2 text-[10px] font-mono rounded bg-[#181f1a] border border-[#2c382f] text-[#ffdcdc]">
                  {totalFrames}
                </span>
              </button>

              {/* Export CTA Button */}
              <button
                onClick={onOpenExport}
                className="h-9 flex items-center gap-1.5 px-2.5 sm:px-3 rounded-xl bg-[#d8a2a2] hover:bg-[#c99393] text-[#121614] text-xs font-bold shadow-md shadow-[#d8a2a2]/20 transition-all shrink-0"
                title="Export Storyboard Annotations (PNG, ZIP)"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden min-[480px]:inline">Export</span>
              </button>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};
