import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { formatShortcut } from '../utils/platform';

interface TooltipProps {
  label: string;
  shortcut?: { mac: string; win: string };
  children: React.ReactNode;
  position?: 'top' | 'bottom';
}

// Track last active tooltip time across the app for responsive hover switching
let lastGlobalTooltipTime = 0;

export const Tooltip: React.FC<TooltipProps> = ({
  label,
  shortcut,
  children,
  position = 'top',
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [coords, setCoords] = useState<{ x: number; y: number } | null>(null);
  const [actualPosition, setActualPosition] = useState<'top' | 'bottom'>(position);
  const timerRef = useRef<number | null>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const mousePosRef = useRef<{ x: number; y: number } | null>(null);
  const isTouchRef = useRef(false);

  // Check touch devices to suppress tooltips
  const handleTouchStart = () => {
    isTouchRef.current = true;
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsVisible(false);
  };

  const calculatePosition = () => {
    if (!triggerRef.current) return;

    // Resolve the actual rendered target element (e.g., <button>)
    const target =
      (triggerRef.current.firstElementChild as HTMLElement) ||
      triggerRef.current;
    const rect = target.getBoundingClientRect();

    // Fallback if target has no layout size
    if (rect.width === 0 && rect.height === 0) {
      if (mousePosRef.current) {
        setCoords({ x: mousePosRef.current.x, y: mousePosRef.current.y - 10 });
      }
      return;
    }

    // Horizontal positioning: align to mouse cursor if hovering over icon, or icon center
    let targetX = rect.left + rect.width / 2;
    if (mousePosRef.current) {
      const mx = mousePosRef.current.x;
      // If mouse is within or directly adjacent to target element bounds
      if (mx >= rect.left - 4 && mx <= rect.right + 4) {
        targetX = mx;
      }
    }

    // Vertical positioning with automatic viewport boundary detection
    let effPosition = position;
    const estimatedHeight = 32;
    const gap = 8;

    if (effPosition === 'top' && rect.top - estimatedHeight - gap < 6) {
      // Not enough space above, flip to bottom
      effPosition = 'bottom';
    } else if (effPosition === 'bottom' && rect.bottom + estimatedHeight + gap > window.innerHeight - 6) {
      // Not enough space below, flip to top
      effPosition = 'top';
    }

    const targetY = effPosition === 'bottom' ? rect.bottom + gap : rect.top - gap;

    // Clamp horizontal coordinates to ensure tooltip never overflows viewport edges
    const screenWidth = typeof window !== 'undefined' ? window.innerWidth : 1200;
    const clampedX = Math.max(64, Math.min(screenWidth - 64, targetX));

    setActualPosition(effPosition);
    setCoords({ x: clampedX, y: targetY });
  };

  const handleMouseEnter = (e: React.MouseEvent) => {
    if (isTouchRef.current) return;
    mousePosRef.current = { x: e.clientX, y: e.clientY };
    if (timerRef.current) window.clearTimeout(timerRef.current);

    const now = Date.now();
    // Warm-up group behavior: if user recently hovered another tooltip (<350ms ago), show quickly
    const delay = now - lastGlobalTooltipTime < 350 ? 40 : 250;

    timerRef.current = window.setTimeout(() => {
      calculatePosition();
      setIsVisible(true);
      lastGlobalTooltipTime = Date.now();
    }, delay);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    mousePosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseLeave = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (isVisible) {
      lastGlobalTooltipTime = Date.now();
    }
    setIsVisible(false);
    setCoords(null);
  };

  // Close tooltip on any scroll or window resize
  useEffect(() => {
    const handleDismiss = () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setIsVisible(false);
      setCoords(null);
    };

    window.addEventListener('scroll', handleDismiss, true);
    window.addEventListener('resize', handleDismiss);
    return () => {
      window.removeEventListener('scroll', handleDismiss, true);
      window.removeEventListener('resize', handleDismiss);
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const shortcutText = shortcut ? formatShortcut(shortcut) : null;

  return (
    <div
      ref={triggerRef}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      className="inline-flex items-center justify-center"
    >
      {children}

      {isVisible &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="tooltip"
            className="fixed pointer-events-none select-none z-[9999] flex items-center gap-1.5 whitespace-nowrap bg-[#151514] border border-[#2B2B2B] rounded-[6px] px-2.5 py-1 text-[12px] text-[#F5F5F4] shadow-[0_4px_12px_rgba(0,0,0,0.5)] font-sans animate-in fade-in duration-100"
            style={{
              left: `${coords.x}px`,
              top: `${coords.y}px`,
              transform: actualPosition === 'bottom' ? 'translate(-50%, 0)' : 'translate(-50%, -100%)',
            }}
          >
            <span className="font-medium">{label}</span>
            {shortcutText && (
              <span className="bg-[#262422] border border-[#2B2B2B] rounded-[4px] px-1.5 py-0.5 text-[10px] font-mono text-[#93A571]">
                {shortcutText}
              </span>
            )}
          </div>,
          document.body
        )}
    </div>
  );
};
