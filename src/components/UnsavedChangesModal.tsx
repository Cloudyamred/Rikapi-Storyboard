import React from 'react';
import { AlertCircle, Save, X } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onSave: () => void; // triggers Save flow, then continues
  onDiscard: () => void; // continues without saving
  onCancel: () => void; // abort the action entirely
}

export const UnsavedChangesModal: React.FC<Props> = ({
  isOpen,
  onSave,
  onDiscard,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-[400px] bg-[#262422] border border-[#2B2B2B] rounded-xl p-6 shadow-2xl flex flex-col gap-5 select-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#2B2B2B] flex items-center justify-center text-[#D1A4A3]">
              <AlertCircle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#F5F5F4]">Unsaved changes</h3>
              <p className="text-xs text-[#93A571]">Project has modifications</p>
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

        <p className="text-sm text-[#93A571] leading-relaxed">
          You have unsaved changes. Save your project before continuing?
        </p>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#2B2B2B]">
          <button
            onClick={onCancel}
            className="border border-[#2B2B2B] text-[#F5F5F4] hover:bg-[#2B2B2B] h-9 px-4 rounded-lg text-sm transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onDiscard}
            className="border border-[#E87070] text-[#E87070] hover:bg-[#E87070]/10 h-9 px-4 rounded-lg text-sm transition-colors"
          >
            Discard
          </button>
          <button
            onClick={onSave}
            className="flex items-center gap-1.5 bg-[#D1A4A3] text-[#151514] hover:bg-[#C4938F] h-9 px-4 rounded-lg text-sm font-medium transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            Save
          </button>
        </div>
      </div>
    </div>
  );
};
