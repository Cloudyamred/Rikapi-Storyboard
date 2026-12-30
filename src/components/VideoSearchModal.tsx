import React, { useState, useEffect } from 'react';
import {
  X,
  Play,
  Link,
  ArrowRight,
  Video,
  Check,
  AlertCircle,
  ClipboardPaste,
} from 'lucide-react';
import { VideoInfo } from '../types';
import { extractYouTubeVideoId, fetchVideoInfo } from '../services/youtube';

interface VideoSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectVideo: (video: VideoInfo) => void;
  accessToken?: string | null;
  currentVideo?: VideoInfo;
}

export const VideoSearchModal: React.FC<VideoSearchModalProps> = ({
  isOpen,
  onClose,
  onSelectVideo,
  currentVideo,
}) => {
  const [urlInput, setUrlInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);

  // Reset or initialize state when opening
  useEffect(() => {
    if (isOpen) {
      setUrlError(null);
      setIsLoading(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handlePasteClipboard = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text) {
          setUrlInput(text.trim());
        }
      }
    } catch {
      // Clipboard access might be restricted by browser permissions
    }
  };

  const handleUrlSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setUrlError(null);

    const id = extractYouTubeVideoId(urlInput);
    if (!id) {
      setUrlError('Please enter a valid YouTube URL or 11-character video ID.');
      return;
    }

    setIsLoading(true);
    try {
      const info = await fetchVideoInfo(id);
      onSelectVideo(info);
      setUrlInput('');
      onClose();
    } catch {
      onSelectVideo({
        id,
        title: `YouTube Video (${id})`,
        channelTitle: 'YouTube Video',
        thumbnail: `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
      });
      setUrlInput('');
      onClose();
    } finally {
      setIsLoading(false);
    }
  };

  const detectedId = extractYouTubeVideoId(urlInput);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm select-none"
      onClick={onClose}
    >
      <div
        className="bg-[#262422] border border-[#2B2B2B] rounded-xl w-full max-w-lg flex flex-col shadow-2xl overflow-hidden p-6 gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#2B2B2B] text-[#93A571] flex items-center justify-center">
              <Video className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#F5F5F4]">
                Add YouTube Video
              </h3>
              <p className="text-xs text-[#93A571]">
                Load video frame into storyboard canvas
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-md flex items-center justify-center text-[#9F9F9F] hover:text-[#D1A4A3] hover:bg-[#2B2B2B] transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleUrlSubmit} className="flex flex-col gap-3.5">
          <div className="flex items-center justify-between text-xs text-[#93A571]">
            <span className="flex items-center gap-1.5 font-medium">
              <Link className="w-3.5 h-3.5" />
              YouTube Video URL or ID
            </span>
            <button
              type="button"
              onClick={handlePasteClipboard}
              className="text-xs text-[#93A571] hover:text-[#F5F5F4] flex items-center gap-1 transition-colors"
            >
              <ClipboardPaste className="w-3 h-3" />
              <span>Paste</span>
            </button>
          </div>

          <div className="relative">
            <input
              type="text"
              autoFocus
              placeholder="https://www.youtube.com/watch?v=... or Video ID"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                if (urlError) setUrlError(null);
              }}
              className="w-full pl-3.5 pr-20 h-[38px] bg-[#1E1D1C] border border-[#2B2B2B] rounded-lg text-sm text-[#F5F5F4] placeholder-[#9F9F9F] focus:border-[#D1A4A3] transition-colors"
            />

            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
              {detectedId && (
                <span className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#93A571]/20 text-[#93A571] text-[10px] font-medium">
                  <Check className="w-3 h-3" />
                  Valid
                </span>
              )}
              {urlInput && (
                <button
                  type="button"
                  onClick={() => {
                    setUrlInput('');
                    setUrlError(null);
                  }}
                  className="w-5 h-5 flex items-center justify-center text-[#9F9F9F] hover:text-[#F5F5F4]"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {urlError && (
            <div className="flex items-start gap-1.5 text-xs text-[#E87070] bg-[#E87070]/10 border border-[#E87070]/20 px-3 py-2 rounded-lg">
              <AlertCircle className="w-4 h-4 shrink-0 text-[#E87070]" />
              <span>{urlError}</span>
            </div>
          )}
        </form>

        {/* Video Preview Card if URL is valid */}
        {detectedId && (
          <div className="p-3 bg-[#1E1D1C] border border-[#2B2B2B] rounded-lg flex items-center gap-3">
            <div className="relative w-24 aspect-video bg-black rounded overflow-hidden shrink-0">
              <img
                src={`https://img.youtube.com/vi/${detectedId}/hqdefault.jpg`}
                alt="Video thumbnail preview"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                <Play className="w-3.5 h-3.5 text-white fill-white" />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs text-[#F5F5F4] font-medium truncate">
                Video ID: <span className="font-mono text-[#D1A4A3]">{detectedId}</span>
              </div>
              <p className="text-[11px] text-[#93A571] mt-0.5 truncate">
                https://www.youtube.com/watch?v={detectedId}
              </p>
            </div>
          </div>
        )}

        {/* Supported Formats */}
        <div className="p-3 bg-[#1E1D1C] border border-[#2B2B2B] rounded-lg text-xs flex flex-col gap-1.5">
          <div className="text-[11px] font-medium text-[#93A571]">
            Supported URLs:
          </div>
          <div className="text-[11px] text-[#9F9F9F] flex flex-wrap gap-x-4 gap-y-1 font-mono">
            <span>youtube.com/watch?v=...</span>
            <span>youtu.be/...</span>
            <span>youtube.com/shorts/...</span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-2 border-t border-[#2B2B2B]">
          <span className="text-xs text-[#93A571] truncate max-w-[200px]">
            {currentVideo ? `Current: ${currentVideo.title}` : ''}
          </span>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="border border-[#2B2B2B] text-[#F5F5F4] hover:bg-[#2B2B2B] h-9 px-4 rounded-lg text-sm transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => handleUrlSubmit()}
              disabled={isLoading || !urlInput.trim()}
              className="flex items-center gap-1.5 bg-[#D1A4A3] text-[#151514] hover:bg-[#C4938F] disabled:opacity-40 disabled:pointer-events-none h-9 px-4 rounded-lg text-sm font-medium transition-colors"
            >
              {isLoading ? (
                <span>Loading...</span>
              ) : (
                <>
                  <span>Load Video</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
