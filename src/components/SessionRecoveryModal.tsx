import React from 'react';
import { Clock, RefreshCw, X } from 'lucide-react';

interface Props {
  isOpen: boolean;
  timestamp: string; // ISO 8601 — display as relative time e.g. "5 minutes ago"
  onRestore: () => void;
  onDiscard: () => void;
}

function relativeTime(iso: string): string {
  try {
    const diff = Date.now() - new Date(iso).getTime();
    if (isNaN(diff) || diff < 0) return 'just now';
    const mins = Math.floor(diff / 60_000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins} minute${mins > 1 ? 's' : ''} ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    return `${Math.floor(hours / 24)} day(s) ago`;
  } catch {
    return 'recently';
  }
}

export const SessionRecoveryModal: React.FC<Props> = ({
  isOpen,
  timestamp,
  onRestore,
  onDiscard,
}) => {
  if (!isOpen) return null;

  const timeFormatted = relativeTime(timestamp);

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onDiscard}
    >
      <div
        className="w-full max-w-[400px] bg-[#262422] border border-[#2B2B2B] rounded-xl p-6 shadow-2xl flex flex-col gap-5 select-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#2B2B2B] flex items-center justify-center text-[#93A571]">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#F5F5F4]">Recover session?</h3>
              <p className="text-xs text-[#93A571]">Autosaved backup detected</p>
            </div>
          </div>
          <button
            onClick={onDiscard}
            className="w-7 h-7 rounded-md flex items-center justify-center text-[#9F9F9F] hover:text-[#D1A4A3] hover:bg-[#2B2B2B] transition-colors"
            title="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-[#93A571] leading-relaxed">
          We found an autosaved session from <span className="text-[#F5F5F4] font-medium">{timeFormatted}</span>. Restore it to continue where you left off?
        </p>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#2B2B2B]">
          <button
            onClick={onDiscard}
            className="border border-[#2B2B2B] text-[#F5F5F4] hover:bg-[#2B2B2B] h-9 px-4 rounded-lg text-sm transition-colors"
          >
            Start Fresh
          </button>
          <button
            onClick={onRestore}
            className="flex items-center gap-1.5 bg-[#D1A4A3] text-[#151514] hover:bg-[#C4938F] h-9 px-4 rounded-lg text-sm font-medium transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Restore Session
          </button>
        </div>
      </div>
    </div>
  );
};
