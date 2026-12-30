import React from 'react';
import { X, Keyboard, Youtube, Instagram } from 'lucide-react';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const TikTokIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.29 0 .58.04.86.12V9.42a6.34 6.34 0 0 0-.86-.06A6.33 6.33 0 0 0 3 15.69a6.33 6.33 0 0 0 8.05 6.07 6.27 6.27 0 0 0 4.62-5.77V8.58a8.28 8.28 0 0 0 4.84 1.56V6.69h-.92z" />
  </svg>
);

export const AboutModal: React.FC<AboutModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const shortcuts = [
    { key: 'Space', desc: 'Play / Pause Video' },
    { key: 'D', desc: 'Toggle Drawing Mode' },
    { key: 'P / E', desc: 'Pen / Eraser' },
    { key: 'O', desc: 'Toggle Onion Skinning' },
    { key: '[ / ]', desc: 'Previous / Next Keyframe' },
    { key: 'N', desc: 'Add New Keyframe' },
    { key: '⌘Z / Ctrl+Z', desc: 'Undo' },
    { key: '⌘⇧Z / Ctrl+Y', desc: 'Redo' },
    { key: '⌘S / Ctrl+S', desc: 'Quick Save (.rika)' },
    { key: '/', desc: 'Search YouTube Videos' },
  ];

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[480px] bg-[#1E1D1C]/92 backdrop-blur-2xl border border-white/[0.08] rounded-[20px] p-6 shadow-[0_16px_40px_rgba(0,0,0,0.65)] flex flex-col gap-5 select-none animate-in fade-in zoom-in-95 duration-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-[#2B2B2B] flex items-center justify-center overflow-hidden border border-white/10 shadow-sm shrink-0">
              <img src="/favicon.webp" alt="Rikapi" className="w-full h-full object-cover" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-[#F5F5F4] leading-tight tracking-tight">
                <span className="text-[#D1A4A3]">Rikapi</span> Storyboard
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9F9F9F] hover:text-[#D1A4A3] hover:bg-white/5 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Description */}
        <p className="text-xs text-[#9F9F9F] leading-relaxed">
          This app was made to make storyboarding easier for Ayarikapi by letting them sketch directly over YouTube videos and reference images.
        </p>

        {/* Shortcuts Cheat Sheet */}
        <div className="p-3.5 rounded-lg bg-[#1E1D1C] border border-[#2B2B2B] flex flex-col gap-2.5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#F5F5F4]">
            <Keyboard className="w-4 h-4 text-[#93A571]" />
            <span>Keyboard Shortcuts</span>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
            {shortcuts.map((sc) => (
              <div key={sc.key} className="flex items-center justify-between">
                <kbd className="px-1.5 py-0.5 rounded bg-[#262422] border border-[#2B2B2B] text-[#F5F5F4] font-mono text-[11px]">
                  {sc.key}
                </kbd>
                <span className="text-[#93A571] text-[11px] truncate ml-2">{sc.desc}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Social Links & Footer */}
        <div className="flex flex-col items-center gap-3 pt-1">
          <div className="flex items-center justify-center gap-4">
            <a
              href="https://www.youtube.com/@ayarikapi"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="YouTube"
              className="text-[#9F9F9F] hover:text-[#D1A4A3] active:text-[#D1A4A3] transition-colors p-2 rounded-lg hover:bg-white/5"
            >
              <Youtube className="w-5 h-5" />
            </a>
            <a
              href="https://www.instagram.com/ayarikapi/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="text-[#9F9F9F] hover:text-[#D1A4A3] active:text-[#D1A4A3] transition-colors p-2 rounded-lg hover:bg-white/5"
            >
              <Instagram className="w-5 h-5" />
            </a>
            <a
              href="https://www.tiktok.com/@ayarikapi"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="TikTok"
              className="text-[#9F9F9F] hover:text-[#D1A4A3] active:text-[#D1A4A3] transition-colors p-2 rounded-lg hover:bg-white/5"
            >
              <TikTokIcon className="w-5 h-5" />
            </a>
          </div>

          <p className="text-[11px] text-[#7A7A7A] text-center select-text">
            ❤️ Made with love by{' '}
            <a
              href="https://www.instagram.com/renaldyder/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#9F9F9F] hover:text-[#D1A4A3] active:text-[#D1A4A3] underline underline-offset-2 transition-colors font-medium"
            >
              cloudyamred
            </a>
            , and obviously Gemini
          </p>
        </div>
      </div>
    </div>
  );
};
