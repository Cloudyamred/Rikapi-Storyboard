import React from 'react';
import { User, HardDrive, ShieldCheck, X, CheckCircle2 } from 'lucide-react';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectName: string;
  isSaved: boolean;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  onClose,
  projectName,
  isSaved,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[420px] bg-[#262422] border border-[#2B2B2B] rounded-xl p-6 shadow-2xl flex flex-col gap-5 select-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#2B2B2B] flex items-center justify-center text-[#93A571]">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#F5F5F4]">Account & Storage</h3>
              <p className="text-xs text-[#93A571]">Desktop Local Workspace</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-md flex items-center justify-center text-[#9F9F9F] hover:text-[#D1A4A3] hover:bg-[#2B2B2B] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex flex-col gap-3 text-sm">
          <div className="p-3.5 rounded-lg bg-[#1E1D1C] border border-[#2B2B2B] flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#93A571]">License</span>
              <span className="text-xs font-medium text-[#F5F5F4] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#93A571]" />
                Rikapi Storyboard Desktop
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#93A571]">Current Project</span>
              <span className="text-xs font-mono text-[#F5F5F4] truncate max-w-[180px]">
                {projectName}.rika
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#93A571]">Sync State</span>
              <span className={`text-xs font-medium ${isSaved ? 'text-[#93A571]' : 'text-[#D1A4A3]'}`}>
                {isSaved ? 'Saved to local file' : 'Unsaved changes in session'}
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-[#1E1D1C] border border-[#2B2B2B] flex flex-col gap-2 text-xs">
            <div className="flex items-center gap-2 text-[#93A571]">
              <HardDrive className="w-4 h-4 text-[#93A571]" />
              <span className="font-medium text-[#F5F5F4]">Offline & Privacy First</span>
            </div>
            <p className="text-[#93A571] leading-relaxed">
              Your drawings, keyframes, and video storyboards stay completely on your computer in native <span className="text-[#F5F5F4] font-mono">.rika</span> format. No cloud uploads or credentials required.
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end pt-2">
          <button
            onClick={onClose}
            className="bg-[#D1A4A3] text-[#151514] hover:bg-[#C4938F] h-9 px-5 rounded-lg text-sm font-medium transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
