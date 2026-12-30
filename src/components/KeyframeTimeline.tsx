import React, { useState } from 'react';
import {
  Layers,
  Clock,
  Trash2,
  Plus,
  Copy,
  ChevronUp,
  ChevronDown,
  Eye,
  EyeOff,
  Edit2,
  Check,
  Download,
  X,
} from 'lucide-react';
import { CanvasFrame } from '../types';

interface KeyframeTimelineProps {
  frames: CanvasFrame[];
  activeFrameId: string;
  onSelectFrame: (id: string) => void;
  onAddNewFrame: () => void;
  onDuplicateFrame: (id: string) => void;
  onDeleteFrame: (id: string) => void;
  onRenameFrame: (id: string, newName: string) => void;
  onMoveFrame: (id: string, direction: 'left' | 'right') => void;
  onSeek: (seconds: number) => void;
  isOnionSkinActive: boolean;
  onToggleOnionSkin: () => void;
  onQuickExportFrame: (frame: CanvasFrame) => void;
  onBatchExportAll: () => void;
  onCloseSidebar?: () => void;
}

export const KeyframeTimeline: React.FC<KeyframeTimelineProps> = ({
  frames,
  activeFrameId,
  onSelectFrame,
  onAddNewFrame,
  onDuplicateFrame,
  onDeleteFrame,
  onRenameFrame,
  onMoveFrame,
  onSeek,
  isOnionSkinActive,
  onToggleOnionSkin,
  onQuickExportFrame,
  onBatchExportAll,
  onCloseSidebar,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const startEditing = (frame: CanvasFrame, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(frame.id);
    setEditingName(frame.name);
  };

  const handleSaveRename = (id: string, e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (editingName.trim()) {
      onRenameFrame(id, editingName.trim());
    }
    setEditingId(null);
  };

  return (
    <div className="h-full flex flex-col bg-[#181f1a] border-l border-[#2c382f] shadow-2xl">
      {/* Top Header of Sidebar */}
      <div className="p-3.5 border-b border-[#2c382f] flex items-center justify-between gap-2 shrink-0 bg-[#181f1a]/95 backdrop-blur-md">
        <div className="flex items-center gap-2 min-w-0">
          <div className="p-1.5 rounded-lg bg-[#8ea66b]/20 text-[#8ea66b] border border-[#8ea66b]/30 shrink-0">
            <Layers className="w-3.5 h-3.5" />
          </div>
          <div className="truncate">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <span>Canvas Layers</span>
              <span className="px-1.5 py-0.2 rounded bg-[#202922] text-[#fff9d6] font-mono text-[10px] border border-[#2c382f]">
                {frames.length}
              </span>
            </h4>
          </div>
        </div>

        {/* Global Controls */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Onion Skin */}
          <button
            onClick={onToggleOnionSkin}
            className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium border transition-colors ${
              isOnionSkinActive
                ? 'bg-[#ffdcdc]/20 text-[#ffdcdc] border-[#ffdcdc]/50'
                : 'bg-[#121614] text-stone-300 border-[#28332b] hover:text-white hover:bg-[#202922]'
            }`}
            title="Toggle Onion Skinning (O)"
          >
            {isOnionSkinActive ? <Eye className="w-3 h-3 text-[#ffdcdc]" /> : <EyeOff className="w-3 h-3" />}
            <span className="text-[11px]">Onion</span>
          </button>

          {/* New Canvas Button */}
          <button
            onClick={onAddNewFrame}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#8ea66b] hover:bg-[#7d945c] text-[#121614] text-xs font-bold shadow-sm transition-all"
            title="Add New Canvas Frame (N)"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="text-[11px]">Add</span>
          </button>

          {/* Close Sidebar button if collapsible */}
          {onCloseSidebar && (
            <button
              onClick={onCloseSidebar}
              className="p-1 rounded-lg text-stone-400 hover:text-white hover:bg-[#242f26] transition-colors ml-1"
              title="Close Layers Panel"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Vertical Keyframe Stack Cards */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {frames.map((frame, index) => {
          const isActive = frame.id === activeFrameId;
          const isEditing = editingId === frame.id;

          return (
            <div
              key={frame.id}
              onClick={() => {
                onSelectFrame(frame.id);
                onSeek(frame.timestamp);
              }}
              className={`group relative w-full p-3 rounded-xl border text-xs cursor-pointer transition-all flex flex-col gap-2 select-none ${
                isActive
                  ? 'border-[#d8a2a2] bg-[#d8a2a2]/15 text-white shadow-lg shadow-[#d8a2a2]/10'
                  : 'border-[#28332b] bg-[#121614] text-stone-300 hover:border-[#3d4a40] hover:bg-[#151a17]'
              }`}
            >
              {/* Header inside card: Index, Timestamp, Reorder Controls */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#fff9d6] font-semibold">
                  <span
                    className={`w-5 h-5 rounded-full border flex items-center justify-center text-[10px] ${
                      isActive
                        ? 'bg-[#d8a2a2] text-[#121614] border-[#d8a2a2] font-bold'
                        : 'bg-[#202922] border-[#2c382f] text-[#ffdcdc]'
                    }`}
                  >
                    {index + 1}
                  </span>
                  <div className="flex items-center gap-1 text-stone-300">
                    <Clock className="w-3 h-3 text-[#8ea66b]" />
                    <span>{frame.formattedTime}</span>
                  </div>
                </div>

                <div className="flex items-center gap-0.5 opacity-60 group-hover:opacity-100 transition-opacity">
                  <button
                    disabled={index === 0}
                    onClick={(e) => {
                      e.stopPropagation();
                      onMoveFrame(frame.id, 'left'); // left corresponds to up in list
                    }}
                    className="p-1 rounded text-stone-400 hover:text-white hover:bg-[#202922] disabled:opacity-20"
                    title="Move Layer Up"
                  >
                    <ChevronUp className="w-3 h-3" />
                  </button>
                  <button
                    disabled={index === frames.length - 1}
                    onClick={(e) => {
                      e.stopPropagation();
                      onMoveFrame(frame.id, 'right'); // right corresponds to down in list
                    }}
                    className="p-1 rounded text-stone-400 hover:text-white hover:bg-[#202922] disabled:opacity-20"
                    title="Move Layer Down"
                  >
                    <ChevronDown className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Title / Name editing */}
              <div className="flex items-center justify-between gap-1">
                {isEditing ? (
                  <form
                    onSubmit={(e) => handleSaveRename(frame.id, e)}
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-center gap-1 w-full"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onBlur={() => handleSaveRename(frame.id)}
                      className="w-full px-2 py-0.5 bg-[#121614] border border-[#d8a2a2] rounded text-xs text-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="p-1 text-[#8ea66b] hover:text-[#fff9d6]"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center justify-between w-full group/title">
                    <p className="font-semibold text-white truncate text-xs">
                      {frame.name}
                    </p>
                    <button
                      onClick={(e) => startEditing(frame, e)}
                      className="opacity-0 group-hover/title:opacity-100 p-0.5 text-stone-400 hover:text-white transition-opacity"
                      title="Rename layer"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>

              {/* Footer: Stroke count & frame actions */}
              <div className="text-[11px] text-stone-400 flex items-center justify-between border-t border-[#28332b] pt-2">
                <span>
                  {(() => {
                    const count = Array.isArray(frame.strokes)
                      ? frame.strokes.length
                      : Object.values(frame.strokes || {}).reduce(
                          (acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0),
                          0
                        );
                    return `${count} ${count === 1 ? 'stroke' : 'strokes'}`;
                  })()}
                </span>
                <div className="flex items-center gap-1">
                  {/* Quick Export Frame */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onQuickExportFrame(frame);
                    }}
                    className="p-1 text-stone-400 hover:text-[#d8a2a2] hover:bg-[#202922] rounded transition-colors"
                    title="Export PNG"
                  >
                    <Download className="w-3 h-3" />
                  </button>

                  {/* Duplicate Frame */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDuplicateFrame(frame.id);
                    }}
                    className="p-1 text-stone-400 hover:text-white hover:bg-[#202922] rounded transition-colors"
                    title="Duplicate frame"
                  >
                    <Copy className="w-3 h-3" />
                  </button>

                  {/* Delete Frame */}
                  {frames.length > 1 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteFrame(frame.id);
                      }}
                      className="p-1 text-stone-500 hover:text-red-400 hover:bg-[#202922] rounded transition-colors"
                      title="Delete canvas layer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Quick Add Keyframe Dashed Card */}
        <button
          onClick={onAddNewFrame}
          className="w-full border-2 border-dashed border-[#28332b] hover:border-[#8ea66b] rounded-xl flex items-center justify-center gap-2 text-stone-400 hover:text-white transition-all bg-[#121614]/50 hover:bg-[#8ea66b]/10 p-3"
          title="Add another canvas keyframe at current playback time"
        >
          <div className="w-6 h-6 rounded-full bg-[#202922] flex items-center justify-center text-[#8ea66b]">
            <Plus className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-medium">Add Keyframe [N]</span>
        </button>
      </div>

      {/* Sidebar Footer */}
      <div className="p-3 border-t border-[#2c382f] bg-[#121614]/70 flex items-center justify-between text-xs text-stone-400 shrink-0">
        <span className="font-mono text-[10px] text-stone-500">Auto-saved to cloud</span>
        {frames.length > 1 && (
          <button
            onClick={onBatchExportAll}
            className="text-[11px] text-[#d8a2a2] hover:text-white hover:underline flex items-center gap-1"
          >
            <Download className="w-3 h-3" />
            <span>Export All</span>
          </button>
        )}
      </div>
    </div>
  );
};
