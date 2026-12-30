/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Unlock, Trash2, Plus } from 'lucide-react';
import { Layer } from '../types';
import { Tooltip } from './Tooltip';

interface LayerPanelProps {
  isOpen: boolean;
  layers: Layer[];
  activeLayerId: string;
  onSelectLayer: (layerId: string) => void;
  onAddLayer: () => void;
  onDeleteLayer: (layerId: string) => void;
  onUpdateLayer: (layerId: string, updates: Partial<Layer>) => void;
  bottomOffset?: number;
}

export const LayerPanel: React.FC<LayerPanelProps> = ({
  isOpen,
  layers,
  activeLayerId,
  onSelectLayer,
  onAddLayer,
  onDeleteLayer,
  onUpdateLayer,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  if (!isOpen) return null;

  // Sort top-to-bottom = highest order first
  const sortedLayers = [...layers].sort((a, b) => b.order - a.order);

  const startRename = (layer: Layer, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(layer.id);
    setEditingName(layer.name);
  };

  const saveRename = (layerId: string) => {
    if (editingName.trim()) {
      onUpdateLayer(layerId, { name: editingName.trim() });
    }
    setEditingId(null);
  };

  return (
    <div
      className="fixed right-4 top-[54px] w-[280px] max-h-[calc(100vh-140px)] bg-[#1E1D1C]/88 backdrop-blur-2xl border border-white/[0.08] rounded-[20px] shadow-[0_16px_40px_rgba(0,0,0,0.65)] flex flex-col divide-y divide-white/[0.08] overflow-hidden z-50 select-none animate-in fade-in zoom-in-95 duration-100"
      onClick={(e) => e.stopPropagation()}
      aria-label="Layers popup island"
    >
      {/* Header row */}
      <div className="h-[48px] px-4.5 flex items-center justify-between shrink-0">
        <span className="text-[15px] font-medium text-[#E6E4DF]">Layers</span>
        <button
          onClick={onAddLayer}
          className="text-xs text-[#93A571] hover:text-[#C2D7AF] transition-colors flex items-center gap-1 cursor-pointer font-medium"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Layer</span>
        </button>
      </div>

      {/* Layer rows list */}
      <div className="flex-1 overflow-y-auto flex flex-col divide-y divide-white/[0.08] max-h-[360px]">
        {sortedLayers.map((layer) => {
          const isActive = layer.id === activeLayerId;
          const isEditing = editingId === layer.id;

          return (
            <div
              key={layer.id}
              onClick={() => onSelectLayer(layer.id)}
              className={`flex flex-col transition-colors group cursor-pointer ${
                isActive ? 'bg-white/[0.05]' : 'hover:bg-white/[0.03]'
              }`}
            >
              {/* Row Main Items */}
              <div className="h-[44px] px-4 flex items-center gap-2.5">
                {/* 1. Eye icon (visibility toggle) */}
                <Tooltip label="Show / Hide Layer" position="top">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpdateLayer(layer.id, { visible: !layer.visible });
                    }}
                    className="w-6 h-6 flex items-center justify-center text-[#93A571] hover:text-[#D1A4A3] transition-colors cursor-pointer shrink-0"
                    aria-label={layer.visible ? 'Hide layer' : 'Show layer'}
                  >
                    {layer.visible ? (
                      <Eye className="w-4 h-4 text-[#93A571]" />
                    ) : (
                      <EyeOff className="w-4 h-4 text-[#8E8A85]" />
                    )}
                  </button>
                </Tooltip>

                {/* 2. Layer name / Rename input */}
                <div className="flex-1 min-w-0 pr-1">
                  {isEditing ? (
                    <input
                      type="text"
                      autoFocus
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onBlur={() => saveRename(layer.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveRename(layer.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className="w-full bg-[#151514] border border-white/20 rounded-md px-1.5 py-0.5 text-xs text-[#F5F5F4] focus:border-[#D1A4A3]"
                    />
                  ) : (
                    <span
                      onDoubleClick={(e) => startRename(layer, e)}
                      title="Double-click to rename"
                      className={`text-[15px] truncate block select-none ${
                        isActive ? 'text-[#F5F5F4] font-medium' : 'text-[#A8A49F]'
                      }`}
                    >
                      {layer.name}
                    </span>
                  )}
                </div>

                {/* 3. Lock icon (right-aligned) */}
                <Tooltip label="Lock Layer" position="top">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpdateLayer(layer.id, { locked: !layer.locked });
                    }}
                    className={`w-6 h-6 flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                      layer.locked
                        ? 'text-[#D1A4A3]'
                        : 'text-[#8E8A85] hover:text-[#D1A4A3]'
                    }`}
                    aria-label={layer.locked ? 'Unlock layer' : 'Lock layer'}
                  >
                    {layer.locked ? (
                      <Lock className="w-3.5 h-3.5" />
                    ) : (
                      <Unlock className="w-3.5 h-3.5 opacity-50 group-hover:opacity-100" />
                    )}
                  </button>
                </Tooltip>

                {/* 4. Delete icon (hover of row, disabled if only 1 layer) */}
                <Tooltip label="Delete Layer" position="top">
                  <button
                    disabled={layers.length <= 1}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (layers.length > 1) {
                        onDeleteLayer(layer.id);
                      }
                    }}
                    className={`w-6 h-6 flex items-center justify-center text-[#8E8A85] hover:text-[#E87070] transition-colors cursor-pointer shrink-0 ${
                      layers.length <= 1
                        ? 'opacity-20 pointer-events-none'
                        : 'opacity-0 group-hover:opacity-100'
                    }`}
                    aria-label="Delete layer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </Tooltip>
              </div>

              {/* Opacity slider: shown when layer is selected */}
              {isActive && (
                <div
                  className="px-4 pb-3 pt-0.5 flex items-center gap-2.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="text-xs text-[#8E8A85] shrink-0">Opacity</span>
                  <div className="relative flex-1 h-[8px] bg-[#141413] rounded-full overflow-hidden flex items-center cursor-pointer">
                    <div
                      className="h-full bg-[#D1A4A3] rounded-full transition-all duration-75"
                      style={{ width: `${Math.round(layer.opacity * 100)}%` }}
                    />
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(layer.opacity * 100)}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10) / 100;
                        onUpdateLayer(layer.id, { opacity: val });
                      }}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-[#93A571] w-[32px] text-right shrink-0">
                    {Math.round(layer.opacity * 100)}%
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
