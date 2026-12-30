import React, { useState, useEffect, useCallback, useRef } from 'react';
import { X, ChevronLeft, ChevronRight, Check, Sparkles } from 'lucide-react';

interface SpotlightTourProps {
  isOpen: boolean;
  onClose: () => void;
}

interface TourStep {
  title: string;
  description: string;
  targetArea: string;
  selector: string;
  cardPlacement: 'below' | 'above' | 'canvas-bottom' | 'below-left';
  padding: number;
}

const TOUR_STEPS: TourStep[] = [
  {
    title: 'Drawing Tools & Pressure',
    description:
      'Select the Pen for custom stroke sizes and stylus pressure sensitivity, switch between Brush and Object Eraser modes, or open the sliding Layer panel.',
    targetArea: 'Top Bar & Drawing Tools',
    selector: '[data-tour="drawing-tools"]',
    cardPlacement: 'below',
    padding: 8,
  },
  {
    title: 'Live Video Canvas',
    description:
      'Scrub through any YouTube video frame and draw vector strokes directly on top. Reference images can be uploaded and freely scaled, rotated, or repositioned.',
    targetArea: 'Main Canvas Viewport',
    selector: '[data-tour="canvas"]',
    cardPlacement: 'canvas-bottom',
    padding: 8,
  },
  {
    title: 'Keyframe Timeline & Onion Skin',
    description:
      'Pin keyframe snapshot cards to video timestamps, scrub smoothly, toggle Onion Skinning to trace movement between frames, and step forward or backward.',
    targetArea: 'Keyframe Scroller & Timeline',
    selector: '[data-tour="timeline"]',
    cardPlacement: 'above',
    padding: 6,
  },
  {
    title: 'Export Studio',
    description:
      'Open the File menu to export high-resolution drawings as single PNGs, numbered Image Sequences for Premiere/After Effects, animated MP4 videos, or multi-panel Storyboards.',
    targetArea: 'File Menu > Export',
    selector: '[data-tour="file-menu"]',
    cardPlacement: 'below-left',
    padding: 8,
  },
];

interface RectState {
  top: number;
  left: number;
  width: number;
  height: number;
}

export const SpotlightTour: React.FC<SpotlightTourProps> = ({ isOpen, onClose }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [highlightRect, setHighlightRect] = useState<RectState | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const measureTarget = useCallback(() => {
    if (!isOpen) return;
    const step = TOUR_STEPS[currentStep];
    const el = document.querySelector(step.selector) as HTMLElement | null;

    if (el) {
      const rect = el.getBoundingClientRect();
      const pad = step.padding;
      setHighlightRect({
        top: Math.max(0, rect.top - pad),
        left: Math.max(0, rect.left - pad),
        width: rect.width + pad * 2,
        height: rect.height + pad * 2,
      });
    } else {
      // Fallback center box
      setHighlightRect({
        top: window.innerHeight * 0.25,
        left: window.innerWidth * 0.25,
        width: window.innerWidth * 0.5,
        height: window.innerHeight * 0.5,
      });
    }
  }, [isOpen, currentStep]);

  // Update spotlight rect when step changes or on resize/scroll
  useEffect(() => {
    if (!isOpen) return;

    measureTarget();

    const handleResizeOrScroll = () => {
      measureTarget();
    };

    window.addEventListener('resize', handleResizeOrScroll);
    window.addEventListener('scroll', handleResizeOrScroll, true);

    // Minor delay to let any active panel animations settle
    const timer = setTimeout(measureTarget, 80);

    return () => {
      window.removeEventListener('resize', handleResizeOrScroll);
      window.removeEventListener('scroll', handleResizeOrScroll, true);
      clearTimeout(timer);
    };
  }, [isOpen, currentStep, measureTarget]);

  // Keyboard navigation (Escape, ArrowLeft, ArrowRight)
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' || e.key === 'Enter') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, currentStep]);

  if (!isOpen) return null;

  const step = TOUR_STEPS[currentStep];

  const handleNext = () => {
    if (currentStep < TOUR_STEPS.length - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      onClose();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  // Compute smart popover card position relative to spotlight target
  const getCardPositionStyle = (): React.CSSProperties => {
    const cardWidth = 460;
    const cardHeight = 220;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1200;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;

    if (!highlightRect) {
      return {
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
      };
    }

    if (step.cardPlacement === 'below') {
      const top = highlightRect.top + highlightRect.height + 16;
      const targetCenter = highlightRect.left + highlightRect.width / 2;
      const left = Math.max(16, Math.min(vw - cardWidth - 16, targetCenter - cardWidth / 2));
      return { top: `${top}px`, left: `${left}px` };
    }

    if (step.cardPlacement === 'below-left') {
      const top = highlightRect.top + highlightRect.height + 16;
      const left = Math.max(16, Math.min(vw - cardWidth - 16, highlightRect.left));
      return { top: `${top}px`, left: `${left}px` };
    }

    if (step.cardPlacement === 'above') {
      const top = Math.max(16, highlightRect.top - cardHeight - 16);
      const targetCenter = highlightRect.left + highlightRect.width / 2;
      const left = Math.max(16, Math.min(vw - cardWidth - 16, targetCenter - cardWidth / 2));
      return { top: `${top}px`, left: `${left}px` };
    }

    if (step.cardPlacement === 'canvas-bottom') {
      // Anchored inside or along the bottom of the canvas
      const top = Math.max(
        16,
        Math.min(vh - cardHeight - 110, highlightRect.top + highlightRect.height - cardHeight - 24)
      );
      const targetCenter = highlightRect.left + highlightRect.width / 2;
      const left = Math.max(16, Math.min(vw - cardWidth - 16, targetCenter - cardWidth / 2));
      return { top: `${top}px`, left: `${left}px` };
    }

    return {
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
    };
  };

  return (
    <div className="fixed inset-0 z-50 pointer-events-auto select-none">
      {/* 1. Animated Spotlight Cutout (Hole with 9999px dark overlay) */}
      {highlightRect && (
        <div
          className="fixed pointer-events-none z-[9998] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] rounded-xl"
          style={{
            top: `${highlightRect.top}px`,
            left: `${highlightRect.left}px`,
            width: `${highlightRect.width}px`,
            height: `${highlightRect.height}px`,
            boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.72)',
          }}
        >
          {/* Animated Glowing Ring with subtle pulsing border */}
          <div className="absolute inset-0 rounded-xl border-2 border-[#D1A4A3] shadow-[0_0_24px_rgba(209,164,163,0.55),inset_0_0_12px_rgba(209,164,163,0.25)] animate-pulse" />

          {/* Viewfinder Corner Accents */}
          <div className="absolute -top-1 -left-1 w-3 h-3 border-t-2 border-l-2 border-[#93A571]" />
          <div className="absolute -top-1 -right-1 w-3 h-3 border-t-2 border-r-2 border-[#93A571]" />
          <div className="absolute -bottom-1 -left-1 w-3 h-3 border-b-2 border-l-2 border-[#93A571]" />
          <div className="absolute -bottom-1 -right-1 w-3 h-3 border-b-2 border-r-2 border-[#93A571]" />

          {/* Target area focus tag floating above highlight */}
          <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-[#1C1B1A] border border-[#D1A4A3]/80 rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#D1A4A3] uppercase shadow-[0_0_12px_rgba(209,164,163,0.4)] whitespace-nowrap flex items-center gap-1.5 animate-in fade-in duration-200">
            <span className="w-1.5 h-1.5 rounded-full bg-[#93A571] animate-ping" />
            <span>{step.targetArea}</span>
          </div>
        </div>
      )}

      {/* 2. Floating Tour Card Positioned Near Highlight */}
      <div
        ref={cardRef}
        className="fixed z-[9999] w-[460px] max-w-[calc(100vw-32px)] bg-[#1C1B1A]/95 backdrop-blur-2xl border border-white/[0.08] rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.75)] p-5.5 flex flex-col transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] animate-in fade-in zoom-in-95"
        style={getCardPositionStyle()}
      >
        {/* Header Row */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#93A571]" />
            <span className="text-xs font-semibold uppercase tracking-wider text-[#93A571]">
              Quick Tour · Step {currentStep + 1} of {TOUR_STEPS.length}
            </span>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-md flex items-center justify-center text-[#9F9F9F] hover:text-[#D1A4A3] hover:bg-[#2B2B2B] transition-colors cursor-pointer"
            aria-label="Close tour"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Title */}
        <h3 className="text-base font-semibold text-[#F5F5F4] mb-1.5">
          {step.title}
        </h3>

        {/* Description */}
        <p className="text-xs text-[#A8A49F] leading-relaxed mb-5">
          {step.description}
        </p>

        {/* Footer: Step dots & Navigation */}
        <div className="flex items-center justify-between pt-3.5 border-t border-[#2B2B2B]/70">
          <div className="flex items-center gap-1.5">
            {TOUR_STEPS.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentStep(i)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  i === currentStep
                    ? 'w-6 bg-[#D1A4A3]'
                    : 'w-1.5 bg-[#3A3836] hover:bg-[#8E8A85]'
                }`}
                aria-label={`Go to step ${i + 1}`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {currentStep > 0 && (
              <button
                onClick={handlePrev}
                className="px-3 py-1.5 rounded-lg border border-[#2B2B2B] text-xs text-[#A8A49F] hover:text-[#F5F5F4] hover:bg-white/[0.04] transition-colors flex items-center gap-1 cursor-pointer font-medium"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            )}

            <button
              onClick={handleNext}
              className="px-4 py-1.5 rounded-lg bg-[#D1A4A3] text-[#151514] hover:bg-[#C4938F] text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              {currentStep === TOUR_STEPS.length - 1 ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Get Started</span>
                </>
              ) : (
                <>
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
