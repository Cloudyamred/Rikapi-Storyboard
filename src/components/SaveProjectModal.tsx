import React, { useState, useEffect } from 'react';
import { FileDown, X } from 'lucide-react';

interface Props {
  isOpen: boolean;
  defaultName: string;
  onConfirm: (projectName: string) => void;
  onCancel: () => void;
}

export function sanitizeProjectName(name: string): string {
  // Strip special characters except hyphens and underscores
  return name
    .trim()
    .replace(/[^a-zA-Z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-_]+|[-_]+$/g, '');
}

export const SaveProjectModal: React.FC<Props> = ({
  isOpen,
  defaultName,
  onConfirm,
  onCancel,
}) => {
  const [name, setName] = useState('');

  useEffect(() => {
    if (isOpen) {
      const sanitized = sanitizeProjectName(defaultName) || 'untitled-storyboard';
      setName(sanitized);
    }
  }, [isOpen, defaultName]);

  if (!isOpen) return null;

  const sanitizedCurrent = sanitizeProjectName(name);
  const isValid = sanitizedCurrent.length > 0;

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!isValid) return;
    onConfirm(sanitizedCurrent);
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-[400px] bg-[#1E1D1C]/88 backdrop-blur-2xl border border-white/[0.08] rounded-[20px] p-6 shadow-[0_16px_40px_rgba(0,0,0,0.65)] flex flex-col gap-5 select-none animate-in fade-in zoom-in-95 duration-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#2B2B2B] flex items-center justify-center text-[#93A571]">
              <FileDown className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#F5F5F4]">Save project</h3>
              <p className="text-xs text-[#93A571]">Export project as .rika file</p>
            </div>
          </div>
          <button
            onClick={onCancel}
            className="w-7 h-7 rounded-md flex items-center justify-center text-[#9F9F9F] hover:text-[#D1A4A3] hover:bg-[#2B2B2B] transition-colors"
            title="Cancel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-[#93A571]">File Name</label>
            <div className="flex items-center rounded-lg bg-[#1E1D1C] border border-[#2B2B2B] focus-within:border-[#D1A4A3] overflow-hidden px-3 h-[38px] transition-colors">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="project-name"
                autoFocus
                className="w-full bg-transparent text-sm text-[#F5F5F4] placeholder-[#9F9F9F]"
              />
              <span className="text-xs font-mono font-medium text-[#93A571] bg-[#262422] px-2 py-0.5 rounded shrink-0 ml-2 select-none border border-[#2B2B2B]">
                .rika
              </span>
            </div>
            <p className="text-[11px] text-[#9F9F9F]">
              Only letters, numbers, hyphens, and underscores are kept.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#2B2B2B]">
            <button
              type="button"
              onClick={onCancel}
              className="border border-[#2B2B2B] text-[#F5F5F4] hover:bg-[#2B2B2B] h-9 px-4 rounded-lg text-sm transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isValid}
              className="bg-[#D1A4A3] text-[#151514] hover:bg-[#C4938F] disabled:opacity-40 disabled:pointer-events-none h-9 px-4 rounded-lg text-sm font-medium transition-colors"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
