import React, { useState } from 'react';
import { Type, X, Check } from 'lucide-react';
import { Point } from '../types';

interface TextInputModalProps {
  isOpen: boolean;
  onClose: () => void;
  position: Point | null;
  onAddText: (text: string, position: Point) => void;
}

export const TextInputModal: React.FC<TextInputModalProps> = ({
  isOpen,
  onClose,
  position,
  onAddText,
}) => {
  const [text, setText] = useState('');

  if (!isOpen || !position) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim()) {
      onAddText(text.trim(), position);
      setText('');
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[400px] bg-[#262422] border border-[#2B2B2B] rounded-xl p-6 shadow-2xl flex flex-col gap-4 select-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#2B2B2B] flex items-center justify-center text-[#93A571]">
              <Type className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#F5F5F4]">Add text note</h3>
              <p className="text-xs text-[#93A571]">Canvas label at click position</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-md flex items-center justify-center text-[#9F9F9F] hover:text-[#D1A4A3] hover:bg-[#2B2B2B] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            type="text"
            autoFocus
            placeholder="Type your note or mark..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full px-3 h-[38px] bg-[#1E1D1C] border border-[#2B2B2B] rounded-lg text-sm text-[#F5F5F4] placeholder-[#9F9F9F] focus:border-[#D1A4A3] transition-colors"
          />

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#2B2B2B]">
            <button
              type="button"
              onClick={onClose}
              className="border border-[#2B2B2B] text-[#F5F5F4] hover:bg-[#2B2B2B] h-9 px-4 rounded-lg text-sm transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!text.trim()}
              className="flex items-center gap-1.5 bg-[#D1A4A3] text-[#151514] hover:bg-[#C4938F] disabled:opacity-40 disabled:pointer-events-none h-9 px-4 rounded-lg text-sm font-medium transition-colors"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Place Note</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
