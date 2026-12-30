import React, { useState } from 'react';
import {
  X,
  FolderOpen,
  ChevronRight,
  ChevronDown,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { extractYouTubeVideoId, fetchVideoInfo, CURATED_VIDEOS } from '../services/youtube';
import { VideoInfo } from '../types';

interface WelcomeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartNewStoryboard: (name: string, video: VideoInfo) => void;
  onOpenProject: () => void;
  onStartTour: () => void;
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({
  isOpen,
  onClose,
  onStartNewStoryboard,
  onOpenProject,
  onStartTour,
}) => {
  const [isNewExpanded, setIsNewExpanded] = useState(true);
  const [storyboardName, setStoryboardName] = useState('Untitled Storyboard');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [isLoadingVideo, setIsLoadingVideo] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCreateStoryboard = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMessage(null);
    setIsLoadingVideo(true);

    const cleanName = storyboardName.trim() || 'Untitled Storyboard';
    const trimmedUrl = youtubeUrl.trim();

    try {
      if (!trimmedUrl) {
        // Fallback to default sample video if left blank
        onStartNewStoryboard(cleanName, CURATED_VIDEOS[0]);
        return;
      }

      const videoId = extractYouTubeVideoId(trimmedUrl);
      if (!videoId) {
        setErrorMessage('Invalid YouTube URL or ID. Please check the link and try again.');
        setIsLoadingVideo(false);
        return;
      }

      const info = await fetchVideoInfo(videoId);
      onStartNewStoryboard(cleanName, info);
    } catch {
      setErrorMessage('Could not load video metadata. Starting with standard canvas.');
      onStartNewStoryboard(cleanName, CURATED_VIDEOS[0]);
    } finally {
      setIsLoadingVideo(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md select-none animate-in fade-in duration-200">
      <div className="bg-[#1C1B1A]/95 backdrop-blur-2xl border border-white/[0.08] rounded-[22px] w-full max-w-[800px] shadow-[0_20px_50px_rgba(0,0,0,0.7)] overflow-hidden flex flex-col relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full flex items-center justify-center text-[#9F9F9F] hover:text-[#F5F5F4] hover:bg-white/[0.06] transition-colors cursor-pointer"
          aria-label="Close welcome banner"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Two-Column Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 min-h-[460px]">
          {/* Left Column: Fixed Artwork Box - no border and no effect for the image */}
          <div className="md:col-span-5 bg-[#151514] border-b md:border-b-0 md:border-r border-[#2B2B2B]/70 p-6 flex items-center justify-center relative overflow-hidden">
            <img
              src="/assets/aistudio/BannerImage_16875408.webp"
              alt="Rikapi Storyboard Welcome Banner"
              className="max-h-[380px] w-auto max-w-full object-contain select-none"
            />
          </div>

          {/* Right Column: Actions & Typography */}
          <div className="md:col-span-7 p-7 flex flex-col justify-between">
            <div>
              {/* Standardized Title & Subtitle */}
              <div>
                <h2 className="text-xl font-semibold text-[#F5F5F4] tracking-tight">
                  Welcome to Rikapi Storyboard!
                </h2>
                <p className="text-xs text-[#A8A49F] mt-1">
                  Keyframe sketch & animation studio
                </p>
              </div>

              {/* Subtle Divider */}
              <div className="border-t border-[#2B2B2B]/70 my-5" />

              {/* Action 1: Start new storyboard (Expandable inline) */}
              <div className="border border-[#2B2B2B] rounded-xl overflow-hidden bg-[#151514] mb-3">
                <button
                  type="button"
                  onClick={() => setIsNewExpanded((prev) => !prev)}
                  className="w-full px-4 py-3 flex items-center justify-between text-left text-sm font-medium text-[#F5F5F4] hover:bg-white/[0.03] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#D1A4A3]" />
                    <span>Start new storyboard</span>
                  </span>
                  {isNewExpanded ? (
                    <ChevronDown className="w-4 h-4 text-[#A8A49F]" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-[#A8A49F]" />
                  )}
                </button>

                {isNewExpanded && (
                  <form
                    onSubmit={handleCreateStoryboard}
                    className="p-4 pt-1 border-t border-[#2B2B2B]/60 flex flex-col gap-3 animate-in fade-in duration-150"
                  >
                    <div>
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-[#8E8A85] block mb-1.5">
                        Storyboard Name
                      </label>
                      <input
                        type="text"
                        value={storyboardName}
                        onChange={(e) => setStoryboardName(e.target.value)}
                        placeholder="Untitled Storyboard"
                        className="w-full bg-[#1C1B1A] border border-[#2B2B2B] rounded-xl px-3.5 py-2 text-xs text-[#F5F5F4] placeholder-[#666360] focus:outline-none focus:border-[#D1A4A3] transition-colors"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-[#8E8A85] block mb-1.5">
                        YouTube Link
                      </label>
                      <input
                        type="text"
                        value={youtubeUrl}
                        onChange={(e) => {
                          setYoutubeUrl(e.target.value);
                          setErrorMessage(null);
                        }}
                        placeholder="https://www.youtube.com/watch?v=... or Video ID"
                        className="w-full bg-[#1C1B1A] border border-[#2B2B2B] rounded-xl px-3.5 py-2 text-xs text-[#F5F5F4] placeholder-[#666360] focus:outline-none focus:border-[#D1A4A3] transition-colors"
                      />
                    </div>

                    {errorMessage && (
                      <div className="text-[11px] text-[#E87070] bg-[#E87070]/10 border border-[#E87070]/30 rounded-lg px-3 py-1.5">
                        {errorMessage}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-[#8E8A85]">
                        Leave blank to start with sample video
                      </span>
                      <button
                        type="submit"
                        disabled={isLoadingVideo}
                        className="bg-[#D1A4A3] text-[#151514] hover:bg-[#C4938F] font-semibold text-xs px-4 py-2 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {isLoadingVideo ? (
                          <span>Loading...</span>
                        ) : (
                          <>
                            <span>Create Storyboard</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Action 2: Open project */}
              <button
                type="button"
                onClick={onOpenProject}
                className="w-full px-4 py-3 rounded-xl border border-[#2B2B2B] bg-[#151514] hover:bg-white/[0.04] hover:border-[#D1A4A3]/50 transition-colors flex items-center justify-between text-left cursor-pointer group"
              >
                <div className="flex items-center gap-2.5">
                  <FolderOpen className="w-4 h-4 text-[#A8A49F] group-hover:text-[#D1A4A3] transition-colors" />
                  <span className="text-sm font-medium text-[#F5F5F4] group-hover:text-[#D1A4A3] transition-colors">
                    Open project
                  </span>
                </div>
                <span className="text-[11px] font-mono text-[#8E8A85]">.rika</span>
              </button>
            </div>

            {/* Bottom Row: Tour Link */}
            <div className="pt-4 border-t border-[#2B2B2B]/70 mt-4 flex items-center justify-between">
              <button
                type="button"
                onClick={onStartTour}
                className="text-xs text-[#93A571] hover:text-[#D1A4A3] transition-colors cursor-pointer flex items-center gap-1.5 font-medium group"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#93A571] group-hover:text-[#D1A4A3] transition-colors" />
                <span>New to here? Take tour with me!</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="text-xs text-[#8E8A85] hover:text-[#F5F5F4] transition-colors cursor-pointer"
              >
                Skip to Canvas
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
