/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef } from 'react';
import {
  X,
  Upload,
  Eye,
  EyeOff,
  Trash2,
  ChevronUp,
  ChevronDown,
  Check,
  Image as ImageIcon,
} from 'lucide-react';
import { ReferenceImage } from '../types';
import { Tooltip } from './Tooltip';

interface ReferenceManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  references: ReferenceImage[];
  onUpload: (file: File) => void;
  onUpdate: (id: string, updates: Partial<ReferenceImage>) => void;
  onDelete: (id: string) => void;
  onReorder: (sourceIdx: number, destIdx: number) => void;
  onToggleActive: (id: string) => void;
}

export const ReferenceManagerModal: React.FC<ReferenceManagerModalProps> = ({
  isOpen,
  onClose,
  references,
  onUpload,
  onUpdate,
  onDelete,
  onReorder,
  onToggleActive,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [limitNotice, setLimitNotice] = React.useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (references.length >= 20) {
        setLimitNotice('Maximum of 20 reference images reached.');
        setTimeout(() => setLimitNotice(null), 3000);
        return;
      }
      onUpload(file);
      e.target.value = '';
    }
  };

  const isFull = references.length >= 20;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in duration-150 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[540px] bg-[#262422] border border-[#2B2B2B] rounded-xl shadow-[0_24px_48px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden max-h-[85vh] animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="h-[52px] px-5 flex items-center justify-between border-b border-[#2B2B2B] shrink-0">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-[#D1A4A3]" />
            <h2 className="text-base font-semibold text-[#F5F5F4]">Reference Images</h2>
            <span className="text-xs text-[#93A571] font-mono px-2 py-0.5 rounded-full bg-[#1E1D1C]">
              {references.length}/20
            </span>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-md flex items-center justify-center text-[#9F9F9F] hover:text-[#F5F5F4] hover:bg-[#2B2B2B] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Upload Button / Dropzone */}
        <div className="p-4 border-b border-[#2B2B2B] shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            disabled={isFull}
            onClick={() => fileInputRef.current?.click()}
            className={`w-full h-11 border border-dashed rounded-lg flex items-center justify-center gap-2 text-sm font-medium transition-colors cursor-pointer ${
              isFull
                ? 'border-[#3A3836] text-[#9F9F9F] opacity-50 cursor-not-allowed'
                : 'border-[#93A571] text-[#93A571] hover:border-[#D1A4A3] hover:text-[#D1A4A3] hover:bg-[#1E1D1C]'
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>{isFull ? 'Limit Reached (20/20)' : '+ Upload New Reference Image'}</span>
          </button>
          {limitNotice && (
            <p className="mt-2 text-xs text-[#E87070] text-center font-medium bg-[#381B1B] p-2 rounded">
              {limitNotice}
            </p>
          )}
        </div>

        {/* Scrollable list of reference images */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2.5">
          {references.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-center text-[#9F9F9F]">
              <ImageIcon className="w-10 h-10 mb-2 opacity-30 text-[#93A571]" />
              <p className="text-sm">No reference images uploaded yet.</p>
              <p className="text-xs text-[#9F9F9F]/70 mt-1">
                Upload up to 20 images to drag, resize, and trace over the canvas.
              </p>
            </div>
          ) : (
            references.map((item, idx) => (
              <div
                key={item.id}
                className={`p-3 rounded-lg border transition-all flex items-center gap-3 bg-[#1E1D1C] ${
                  item.active
                    ? 'border-[#D1A4A3] shadow-[0_0_0_1px_#D1A4A3]'
                    : 'border-[#2B2B2B] hover:border-[#3A3836]'
                }`}
              >
                {/* Thumbnail */}
                <div className="w-14 h-14 rounded-md overflow-hidden bg-black/40 border border-[#2B2B2B] shrink-0 flex items-center justify-center">
                  <img src={item.url} alt={item.name} className="w-full h-full object-contain" />
                </div>

                {/* Details & Controls */}
                <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-[#F5F5F4] truncate pr-2" title={item.name}>
                      {item.name}
                    </span>
                    <button
                      onClick={() => onToggleActive(item.id)}
                      className={`text-[11px] px-2.5 py-0.5 rounded-full font-medium transition-colors cursor-pointer shrink-0 ${
                        item.active
                          ? 'bg-[#D1A4A3] text-[#151514]'
                          : 'bg-[#2B2B2B] text-[#9F9F9F] hover:text-[#F5F5F4]'
                      }`}
                    >
                      {item.active ? 'Active on Canvas' : 'Activate'}
                    </button>
                  </div>

                  {/* Opacity slider */}
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-[#93A571]">Opacity:</span>
                    <input
                      type="range"
                      min="0.1"
                      max="1"
                      step="0.05"
                      value={item.opacity}
                      onChange={(e) => onUpdate(item.id, { opacity: parseFloat(e.target.value) })}
                      className="w-24 h-1 bg-[#2B2B2B] rounded-lg appearance-none cursor-pointer accent-[#D1A4A3]"
                    />
                    <span className="text-[10px] text-[#9F9F9F] font-mono">
                      {Math.round(item.opacity * 100)}%
                    </span>
                  </div>
                </div>

                {/* Order & Action Buttons */}
                <div className="flex items-center gap-1 shrink-0 border-l border-[#2B2B2B] pl-2">
                  {/* Move Up */}
                  <button
                    disabled={idx === 0}
                    onClick={() => onReorder(idx, idx - 1)}
                    className="p-1 rounded text-[#9F9F9F] hover:text-[#F5F5F4] disabled:opacity-20 disabled:pointer-events-none transition-colors cursor-pointer"
                    title="Move up"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>

                  {/* Move Down */}
                  <button
                    disabled={idx === references.length - 1}
                    onClick={() => onReorder(idx, idx + 1)}
                    className="p-1 rounded text-[#9F9F9F] hover:text-[#F5F5F4] disabled:opacity-20 disabled:pointer-events-none transition-colors cursor-pointer"
                    title="Move down"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>

                  {/* Visibility Eye */}
                  <button
                    onClick={() => onUpdate(item.id, { visible: !item.visible })}
                    className="p-1 rounded text-[#93A571] hover:text-[#D1A4A3] transition-colors cursor-pointer"
                    title={item.visible ? 'Hide' : 'Show'}
                  >
                    {item.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4 text-[#9F9F9F]" />}
                  </button>

                  {/* Delete */}
                  <button
                    onClick={() => onDelete(item.id)}
                    className="p-1 rounded text-[#9F9F9F] hover:text-[#E87070] transition-colors cursor-pointer"
                    title="Delete image"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="h-[48px] px-5 flex items-center justify-end border-t border-[#2B2B2B] shrink-0 bg-[#1E1D1C]">
          <button
            onClick={onClose}
            className="h-8 px-4 rounded-lg bg-[#D1A4A3] hover:bg-[#C4938F] text-[#151514] font-medium text-xs transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
