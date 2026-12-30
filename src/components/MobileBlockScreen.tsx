import React, { useState } from 'react';
import { Youtube, Instagram, Copy, Check } from 'lucide-react';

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

export const MobileBlockScreen: React.FC = () => {
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] md:hidden bg-[#151514] flex flex-col items-center justify-between p-6 sm:p-8 select-none text-center overflow-y-auto">
      {/* Brand Header */}
      <div className="pt-2">
        <h1 className="text-lg font-bold tracking-tight text-[#F5F5F4]">
          <span className="text-[#D1A4A3]">Rikapi</span> Storyboard
        </h1>
      </div>

      {/* Center Illustration & Message */}
      <div className="flex flex-col items-center max-w-[340px] my-auto py-6">
        {/* Big Illustration */}
        <div className="w-48 h-48 sm:w-56 sm:h-56 mb-5 flex items-center justify-center">
          <img
            src="/assets/aistudio/Big_Icon_3af0941f.webp"
            alt="Rikapi Mascot"
            className="w-full h-full object-contain pointer-events-none drop-shadow-[0_12px_24px_rgba(0,0,0,0.5)]"
          />
        </div>

        {/* Headline */}
        <h2 className="text-lg sm:text-xl font-semibold text-[#F5F5F4] mb-2 leading-snug">
          Sowwy! Desktop Experience only!🥺
        </h2>

        {/* Description */}
        <p className="text-sm text-[#9F9F9F] leading-relaxed mb-6 px-2">
          Sorry, this web app is not available on mobile devices. Please open this link on a desktop browser to use Rikapi Storyboard.
        </p>

        {/* Copy Link Button */}
        <button
          onClick={handleCopyLink}
          className="h-10 px-4 rounded-xl bg-[#262422] border border-[#3A3836] hover:border-[#D1A4A3] text-xs font-medium text-[#F5F5F4] flex items-center gap-2 transition-colors cursor-pointer active:scale-95 shadow-sm"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 text-[#93A571]" />
              <span className="text-[#93A571]">Link Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4 text-[#D1A4A3]" />
              <span>Copy Link for Desktop</span>
            </>
          )}
        </button>
      </div>

      {/* Footer: Social Icons & Credits */}
      <div className="w-full flex flex-col items-center gap-3 pt-4 border-t border-white/[0.06]">
        {/* Clickable Social Icons */}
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

        {/* Credit */}
        <p className="text-xs text-[#7A7A7A] select-text">
          ❤️ Made with love by{' '}
          <a
            href="https://www.instagram.com/renaldyder/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#9F9F9F] hover:text-[#D1A4A3] active:text-[#D1A4A3] underline underline-offset-2 transition-colors font-medium"
          >
            cloudyamred
          </a>
        </p>
      </div>
    </div>
  );
};
