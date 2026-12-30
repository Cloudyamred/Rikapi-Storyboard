import React, { useState, useEffect } from 'react';
import {
  X,
  Download,
  Copy,
  Check,
  Image as ImageIcon,
  Grid,
  Film,
  Video,
  Play,
} from 'lucide-react';
import { CanvasFrame, Layer } from '../types';
import {
  generateHighResPNG,
  generateStoryboardSheet,
  generatePNGSequenceZip,
  generateMP4Video,
} from '../utils/canvasRenderer';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  videoId: string;
  videoTitle: string;
  frames: CanvasFrame[];
  layers?: Layer[];
  activeFrameId: string;
  referenceWidth: number;
  referenceHeight: number;
  currentTime: number;
  projectName?: string;
  projectCreatedAt?: string | null;
  isSaved?: boolean;
}

interface ResolutionPreset {
  label: string;
  width: number;
  height: number;
  desc: string;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  videoId,
  videoTitle,
  frames,
  layers,
  activeFrameId,
  referenceWidth,
  referenceHeight,
  currentTime,
  projectName,
  projectCreatedAt,
  isSaved,
}) => {
  const presets: ResolutionPreset[] = [
    { label: '1080p (YouTube Native)', width: 1920, height: 1080, desc: '' },
    { label: '4K Ultra HD (3840×2160)', width: 3840, height: 2160, desc: '' },
    { label: '720p HD (1280×720)', width: 1280, height: 720, desc: '' },
    { label: 'Player Viewport Match', width: Math.round(referenceWidth), height: Math.round(referenceHeight), desc: '' },
  ];

  // Document save file title: if unsaved/default, titled 'Untitled Storyboard'; otherwise current saved file name
  const storyboardTitle =
    !projectCreatedAt || !projectName || projectName === 'untitled-storyboard'
      ? 'Untitled Storyboard'
      : projectName;

  const [selectedPreset, setSelectedPreset] = useState<ResolutionPreset>(presets[0]);
  const [bgMode, setBgMode] = useState<'video' | 'transparent' | 'dark' | 'white'>('video');
  const [exportScope, setExportScope] = useState<'current' | 'png_sequence' | 'mp4' | 'storyboard'>('current');
  const [selectedFrameId, setSelectedFrameId] = useState<string>(activeFrameId || frames[0]?.id || '');

  // Options for PNG Sequence
  const [sequenceHoldMode, setSequenceHoldMode] = useState<'keyframe_numbered' | 'expanded_fps'>('keyframe_numbered');
  const [sequenceFps, setSequenceFps] = useState<number>(24);

  // Options for MP4
  const [secondsPerKeyframe, setSecondsPerKeyframe] = useState<number>(1.5);
  const [renderedVideoUrl, setRenderedVideoUrl] = useState<string | null>(null);
  const [renderedVideoBlob, setRenderedVideoBlob] = useState<Blob | null>(null);
  const [renderedVideoFilename, setRenderedVideoFilename] = useState<string | null>(null);

  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [batchProgress, setBatchProgress] = useState<string | null>(null);
  const [hasCopied, setHasCopied] = useState(false);

  // Clean up object URLs on unmount/close
  useEffect(() => {
    return () => {
      if (renderedVideoUrl) {
        URL.revokeObjectURL(renderedVideoUrl);
      }
    };
  }, [renderedVideoUrl]);

  // Sync selectedFrameId if activeFrameId changes
  useEffect(() => {
    if (activeFrameId) {
      setSelectedFrameId(activeFrameId);
    }
  }, [activeFrameId]);

  const targetFrame = frames.find((f) => f.id === selectedFrameId) || frames[0] || {
    id: 'default',
    name: 'Canvas',
    timestamp: currentTime,
    formattedTime: '00:00',
    strokes: {},
    createdAt: Date.now(),
  };

  // Generate preview whenever settings change (for images)
  useEffect(() => {
    if (!isOpen) return;
    if (exportScope === 'mp4') return; // MP4 has its own dedicated render trigger

    let isCancelled = false;
    const generate = async () => {
      setIsGenerating(true);
      try {
        const bg =
          bgMode === 'dark'
            ? '#151514'
            : bgMode === 'white'
            ? '#ffffff'
            : 'transparent';

        if (exportScope === 'storyboard') {
          const result = await generateStoryboardSheet({
            videoId,
            title: storyboardTitle,
            videoTitle,
            frames: frames.map((f) => ({
              name: f.name,
              timestamp: f.timestamp,
              formattedTime: f.formattedTime,
              strokes: f.strokes,
            })),
            layers,
            referenceWidth: referenceWidth || 1280,
            referenceHeight: referenceHeight || 720,
            includeVideoBackground: bgMode === 'video',
          });

          if (!isCancelled) {
            setPreviewDataUrl(result.dataUrl);
            setPreviewBlob(result.blob);
          }
        } else {
          // Render single frame preview (or sequence sample preview)
          const result = await generateHighResPNG({
            videoId,
            strokes: targetFrame.strokes,
            layers,
            referenceWidth: referenceWidth || 1280,
            referenceHeight: referenceHeight || 720,
            targetWidth: selectedPreset.width,
            targetHeight: selectedPreset.height,
            includeVideoBackground: bgMode === 'video',
            backgroundColor: bg,
          });

          if (!isCancelled) {
            setPreviewDataUrl(result.dataUrl);
            setPreviewBlob(result.blob);
          }
        }
      } catch (err) {
        console.error('Failed to generate preview:', err);
      } finally {
        if (!isCancelled) setIsGenerating(false);
      }
    };

    generate();

    return () => {
      isCancelled = true;
    };
  }, [
    isOpen,
    videoId,
    videoTitle,
    storyboardTitle,
    selectedFrameId,
    targetFrame.strokes,
    frames,
    referenceWidth,
    referenceHeight,
    selectedPreset.width,
    selectedPreset.height,
    bgMode,
    exportScope,
  ]);

  if (!isOpen) return null;

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return 'Calculating...';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const handleRenderMP4 = async () => {
    setIsGenerating(true);
    setBatchProgress('Starting video generation...');
    try {
      const bg =
        bgMode === 'dark'
          ? '#151514'
          : bgMode === 'white'
          ? '#ffffff'
          : '#151514';

      const res = await generateMP4Video({
        videoId,
        videoTitle,
        frames: frames.map((f) => ({
          name: f.name,
          timestamp: f.timestamp,
          formattedTime: f.formattedTime,
          strokes: f.strokes,
        })),
        layers,
        referenceWidth: referenceWidth || 1280,
        referenceHeight: referenceHeight || 720,
        targetWidth: selectedPreset.width,
        targetHeight: selectedPreset.height,
        includeVideoBackground: bgMode === 'video',
        backgroundColor: bg,
        secondsPerFrame: secondsPerKeyframe,
        onProgress: (p) => setBatchProgress(p),
      });

      setRenderedVideoUrl(res.videoUrl);
      setRenderedVideoBlob(res.blob);
      setRenderedVideoFilename(res.filename);
    } catch (err) {
      console.error('Video generation error:', err);
      alert('Error generating MP4 video. Please try with 720p or 1080p preset.');
    } finally {
      setIsGenerating(false);
      setBatchProgress(null);
    }
  };

  const handleDownload = async () => {
    if (exportScope === 'mp4') {
      if (!renderedVideoUrl || !renderedVideoFilename) {
        await handleRenderMP4();
        return;
      }
      const a = document.createElement('a');
      a.href = renderedVideoUrl;
      a.download = renderedVideoFilename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }

    if (exportScope === 'png_sequence') {
      setIsGenerating(true);
      setBatchProgress('Rendering PNG sequence...');
      try {
        const bg =
          bgMode === 'dark'
            ? '#151514'
            : bgMode === 'white'
            ? '#ffffff'
            : 'transparent';

        const { blob, filename } = await generatePNGSequenceZip({
          videoId,
          videoTitle,
          frames: frames.map((f) => ({
            name: f.name,
            timestamp: f.timestamp,
            formattedTime: f.formattedTime,
            strokes: f.strokes,
          })),
          layers,
          referenceWidth: referenceWidth || 1280,
          referenceHeight: referenceHeight || 720,
          targetWidth: selectedPreset.width,
          targetHeight: selectedPreset.height,
          includeVideoBackground: bgMode === 'video',
          backgroundColor: bg,
          holdMode: sequenceHoldMode,
          fps: sequenceFps,
          onProgress: (msg) => setBatchProgress(msg),
        });

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } catch (err) {
        console.error('PNG Sequence error:', err);
      } finally {
        setIsGenerating(false);
        setBatchProgress(null);
      }
      return;
    }


    if (exportScope === 'storyboard') {
      if (!previewDataUrl) return;
      const safeTitle = (storyboardTitle || 'Untitled_Storyboard')
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 30);
      const a = document.createElement('a');
      a.href = previewDataUrl;
      a.download = `storyboard_${safeTitle}_${frames.length}_panels.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }

    // Single frame export
    if (!previewDataUrl) return;
    const safeTitle = (videoTitle || 'sketch')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 30);
    const cleanFrameName = targetFrame.name.replace(/[^a-zA-Z0-9_-]/g, '_');
    const timeFormatted = Math.floor(targetFrame.timestamp);
    const filename = `vidsketch_${safeTitle}_${cleanFrameName}_t${timeFormatted}s_${selectedPreset.width}x${selectedPreset.height}.png`;

    const a = document.createElement('a');
    a.href = previewDataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleCopyToClipboard = async () => {
    if (!previewBlob) return;
    try {
      if (navigator.clipboard && window.ClipboardItem) {
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': previewBlob }),
        ]);
        setHasCopied(true);
        setTimeout(() => setHasCopied(false), 2500);
      } else {
        alert('Clipboard image copy not supported in this browser context.');
      }
    } catch (err) {
      console.error('Failed to copy to clipboard:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md select-none">
      <div className="bg-[#1E1D1C]/92 backdrop-blur-2xl border border-white/[0.08] rounded-[20px] w-full max-w-[840px] max-h-[92vh] flex flex-col shadow-[0_16px_40px_rgba(0,0,0,0.65)] overflow-hidden animate-in fade-in duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08] bg-transparent">
          <h3 className="text-base font-semibold text-[#F5F5F4]">
            Export as
          </h3>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-md flex items-center justify-center text-[#9F9F9F] hover:text-[#D1A4A3] hover:bg-[#2B2B2B] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Settings Column */}
          <div className="md:col-span-5 flex flex-col gap-5">
            {/* Export Scope Selector Tabs */}
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#8E8A85] block mb-2">
                EXPORT FORMAT
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setExportScope('current')}
                  className={`p-2.5 rounded-xl border text-xs font-medium flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                    exportScope === 'current'
                      ? 'border-[#D1A4A3] bg-[#D1A4A3]/15 text-[#F5F5F4] shadow-sm'
                      : 'border-[#2B2B2B] bg-[#1E1D1C] text-[#A8A49F] hover:text-[#F5F5F4] hover:bg-white/[0.04]'
                  }`}
                >
                  <ImageIcon className="w-4 h-4 text-[#D1A4A3]" />
                  <span>PNG</span>
                </button>

                <button
                  onClick={() => setExportScope('png_sequence')}
                  className={`p-2.5 rounded-xl border text-xs font-medium flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                    exportScope === 'png_sequence'
                      ? 'border-[#D1A4A3] bg-[#D1A4A3]/15 text-[#F5F5F4] shadow-sm'
                      : 'border-[#2B2B2B] bg-[#1E1D1C] text-[#A8A49F] hover:text-[#F5F5F4] hover:bg-white/[0.04]'
                  }`}
                >
                  <Film className="w-4 h-4 text-[#D1A4A3]" />
                  <span>Image Sequence</span>
                </button>

                <button
                  onClick={() => setExportScope('mp4')}
                  className={`p-2.5 rounded-xl border text-xs font-medium flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                    exportScope === 'mp4'
                      ? 'border-[#D1A4A3] bg-[#D1A4A3]/15 text-[#F5F5F4] shadow-sm'
                      : 'border-[#2B2B2B] bg-[#1E1D1C] text-[#A8A49F] hover:text-[#F5F5F4] hover:bg-white/[0.04]'
                  }`}
                >
                  <Video className="w-4 h-4 text-[#D1A4A3]" />
                  <span>Video</span>
                </button>

                <button
                  onClick={() => setExportScope('storyboard')}
                  className={`p-2.5 rounded-xl border text-xs font-medium flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                    exportScope === 'storyboard'
                      ? 'border-[#D1A4A3] bg-[#D1A4A3]/15 text-[#F5F5F4] shadow-sm'
                      : 'border-[#2B2B2B] bg-[#1E1D1C] text-[#A8A49F] hover:text-[#F5F5F4] hover:bg-white/[0.04]'
                  }`}
                >
                  <Grid className="w-4 h-4 text-[#D1A4A3]" />
                  <span>Storyboard</span>
                </button>
              </div>
            </div>

            {/* PNG Sequence specific settings */}
            {exportScope === 'png_sequence' && (
              <div className="bg-[#151514] border border-[#2B2B2B] rounded-xl p-3.5 flex flex-col gap-3">
                <span className="text-xs font-semibold text-[#D1A4A3] uppercase tracking-wider flex items-center gap-1.5">
                  <Film className="w-3.5 h-3.5 text-[#D1A4A3]" />
                  <span>Image Sequence Settings</span>
                </span>
                <div>
                  <label className="text-[11px] text-[#A8A49F] block mb-1.5">Sequence Numbering Mode</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setSequenceHoldMode('keyframe_numbered')}
                      className={`p-2 rounded-lg border text-xs text-left transition-colors cursor-pointer ${
                        sequenceHoldMode === 'keyframe_numbered'
                          ? 'border-[#D1A4A3] bg-[#D1A4A3]/20 text-[#F5F5F4]'
                          : 'border-[#2B2B2B] text-[#A8A49F] hover:text-white'
                      }`}
                    >
                      <div className="font-semibold">Keyframes Only</div>
                      <div className="text-[10px] text-[#8E8A85]">frame_0001, frame_0002...</div>
                    </button>
                    <button
                      onClick={() => setSequenceHoldMode('expanded_fps')}
                      className={`p-2 rounded-lg border text-xs text-left transition-colors cursor-pointer ${
                        sequenceHoldMode === 'expanded_fps'
                          ? 'border-[#D1A4A3] bg-[#D1A4A3]/20 text-[#F5F5F4]'
                          : 'border-[#2B2B2B] text-[#A8A49F] hover:text-white'
                      }`}
                    >
                      <div className="font-semibold">Timeline Holds</div>
                      <div className="text-[10px] text-[#8E8A85]">Holds by video timestamp</div>
                    </button>
                  </div>
                </div>

                {sequenceHoldMode === 'expanded_fps' && (
                  <div>
                    <label className="text-[11px] text-[#A8A49F] block mb-1">FPS Frame Rate</label>
                    <select
                      value={sequenceFps}
                      onChange={(e) => setSequenceFps(parseInt(e.target.value, 10))}
                      className="w-full bg-[#1E1D1C] border border-[#2B2B2B] rounded-lg px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value={12}>12 fps (Classic Animation)</option>
                      <option value={24}>24 fps (Cinema Standard)</option>
                      <option value={30}>30 fps (Web Video)</option>
                    </select>
                  </div>
                )}
              </div>
            )}

            {/* MP4 specific settings */}
            {exportScope === 'mp4' && (
              <div className="bg-[#151514] border border-[#2B2B2B] rounded-xl p-3.5 flex flex-col gap-3">
                <span className="text-xs font-semibold text-[#D1A4A3] uppercase tracking-wider flex items-center gap-1.5">
                  <Video className="w-3.5 h-3.5 text-[#D1A4A3]" />
                  <span>Video Timing</span>
                </span>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] text-[#A8A49F]">Duration Per Keyframe</span>
                    <span className="font-mono text-xs text-[#D1A4A3] font-semibold">{secondsPerKeyframe}s</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={4.0}
                    step={0.5}
                    value={secondsPerKeyframe}
                    onChange={(e) => {
                      setSecondsPerKeyframe(parseFloat(e.target.value));
                      setRenderedVideoUrl(null);
                    }}
                    className="w-full h-1.5 bg-[#2B2B2B] rounded appearance-none cursor-pointer accent-[#D1A4A3]"
                  />
                  <div className="flex justify-between text-[10px] text-[#8E8A85] mt-1 font-mono">
                    <span>Fast (0.5s)</span>
                    <span>Standard (1.5s)</span>
                    <span>Slow (4.0s)</span>
                  </div>
                </div>

                <div className="text-[11px] text-[#A8A49F]">
                  Total Video Duration: <strong className="text-[#F5F5F4] font-mono">{(frames.length * secondsPerKeyframe).toFixed(1)}s</strong> ({frames.length} keyframes)
                </div>
              </div>
            )}

            {/* Frame Picker (when Single Frame is selected) */}
            {exportScope === 'current' && frames.length > 1 && (
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[#8E8A85] block mb-2">
                  SELECT CANVAS FRAME
                </label>
                <select
                  value={selectedFrameId}
                  onChange={(e) => setSelectedFrameId(e.target.value)}
                  className="w-full bg-[#151514] border border-[#2B2B2B] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#D1A4A3] cursor-pointer"
                >
                  {frames.map((f, i) => {
                    const strokeCount = f.strokes
                      ? Array.isArray(f.strokes)
                        ? f.strokes.length
                        : Object.values(f.strokes).flat().length
                      : 0;
                    return (
                      <option key={f.id} value={f.id}>
                        Frame {i + 1}: {f.name} ({f.formattedTime} - {strokeCount} strokes)
                      </option>
                    );
                  })}
                </select>
              </div>
            )}

            {/* Resolution Preset Picker */}
            {exportScope !== 'storyboard' && (
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[#8E8A85] block mb-2">
                  OUTPUT RESOLUTION
                </label>
                <div className="flex flex-col gap-2">
                  {presets.map((preset) => {
                    const isSelected =
                      selectedPreset.width === preset.width &&
                      selectedPreset.height === preset.height;
                    return (
                      <button
                        key={preset.label}
                        onClick={() => {
                          setSelectedPreset(preset);
                          setRenderedVideoUrl(null);
                        }}
                        className={`text-left px-3.5 py-2.5 rounded-xl border text-xs transition-all flex items-center justify-between cursor-pointer ${
                          isSelected
                            ? 'border-[#D1A4A3] bg-[#D1A4A3]/15 text-[#F5F5F4] shadow-sm font-semibold'
                            : 'border-[#2B2B2B] bg-[#1E1D1C] text-[#A8A49F] hover:border-[#3d4a40] hover:text-[#F5F5F4]'
                        }`}
                      >
                        <span className="font-medium text-[13px]">{preset.label}</span>
                        <span className="font-mono text-[#D1A4A3] text-[11px] font-semibold">
                          {preset.width} × {preset.height}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Live Preview Column */}
          <div className="md:col-span-7 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8E8A85] truncate max-w-[280px]">
                {exportScope === 'mp4'
                  ? 'VIDEO PREVIEW'
                  : exportScope === 'png_sequence'
                  ? 'IMAGE SEQUENCE SAMPLE'
                  : exportScope === 'storyboard'
                  ? `STORYBOARD (${storyboardTitle})`
                  : `PREVIEW (${targetFrame.name})`}
              </span>
              <span className="text-[11px] font-mono text-[#D1A4A3] font-semibold shrink-0">
                {exportScope === 'storyboard'
                  ? `${frames.length} Canvases`
                  : `${selectedPreset.width} × ${selectedPreset.height} px`}
              </span>
            </div>

            <div className="relative aspect-video w-full rounded-2xl overflow-hidden border border-[#2B2B2B] bg-black flex items-center justify-center shadow-inner">
              {/* Checkerboard for transparent representation */}
              {bgMode === 'transparent' && exportScope !== 'mp4' && (
                <div
                  className="absolute inset-0 opacity-20"
                  style={{
                    backgroundImage: `linear-gradient(45deg, #334155 25%, transparent 25%), linear-gradient(-45deg, #334155 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #334155 75%), linear-gradient(-45deg, transparent 75%, #334155 75%)`,
                    backgroundSize: '16px 16px',
                    backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                  }}
                />
              )}

              {isGenerating ? (
                <div className="flex flex-col items-center gap-2 text-stone-300 text-xs p-4 text-center">
                  <div className="w-5 h-5 border-2 border-[#D1A4A3] border-t-transparent rounded-full animate-spin" />
                  <span>{batchProgress || `Rendering output at ${selectedPreset.width}×${selectedPreset.height}...`}</span>
                </div>
              ) : exportScope === 'mp4' && renderedVideoUrl ? (
                /* Video Player Preview */
                <video
                  src={renderedVideoUrl}
                  controls
                  autoPlay
                  loop
                  className="w-full h-full object-contain"
                />
              ) : exportScope === 'mp4' ? (
                <div className="flex flex-col items-center gap-3 p-6 text-center">
                  <div className="w-12 h-12 rounded-full bg-[#D1A4A3]/15 border border-[#D1A4A3]/30 flex items-center justify-center text-[#D1A4A3]">
                    <Video className="w-6 h-6" />
                  </div>
                  <div>
                    <h5 className="text-xs font-semibold text-white">Generate Video Animation</h5>
                    <p className="text-[11px] text-[#A8A49F] max-w-xs mt-1">
                      Render all {frames.length} keyframes into a seamless high-definition video at {selectedPreset.width}×{selectedPreset.height}.
                    </p>
                  </div>
                  <button
                    onClick={handleRenderMP4}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#D1A4A3] hover:bg-[#C4938F] text-[#151514] text-xs font-bold shadow-md transition-colors cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Render Video Preview</span>
                  </button>
                </div>
              ) : previewDataUrl ? (
                <img
                  src={previewDataUrl}
                  alt="Export preview"
                  className="w-full h-full object-contain"
                />
              ) : (
                <span className="text-[#8E8A85] text-xs">No preview available</span>
              )}
            </div>

            <p className="text-[11px] text-[#8E8A85] text-center">
              {exportScope === 'mp4'
                ? `Video plays each canvas frame sequentially at ${secondsPerKeyframe}s per keyframe.`
                : exportScope === 'png_sequence'
                ? `ZIP will include numbered PNGs formatted as Image Sequence ready for Premiere Pro, After Effects, and Blender.`
                : exportScope === 'storyboard'
                ? `Contact sheet compiles all ${frames.length} frames into a professional high-res storyboard sheet.`
                : `Drawing vectors are scaled losslessly to ${selectedPreset.width}×${selectedPreset.height} matching video dimensions.`}
            </p>

            {/* Background Mode: Moved under Preview */}
            <div className="pt-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#8E8A85] block mb-2">
                BACKGROUND
              </label>
              <div className="grid grid-cols-4 gap-2">
                <button
                  onClick={() => {
                    setBgMode('video');
                    setRenderedVideoUrl(null);
                  }}
                  className={`py-2 px-1 rounded-xl border text-xs font-medium transition-colors text-center cursor-pointer ${
                    bgMode === 'video'
                      ? 'border-[#D1A4A3] bg-[#D1A4A3]/20 text-[#F5F5F4] font-semibold shadow-sm'
                      : 'border-[#2B2B2B] bg-[#1E1D1C] text-[#A8A49F] hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  Video Frame
                </button>
                <button
                  onClick={() => {
                    setBgMode('transparent');
                    setRenderedVideoUrl(null);
                  }}
                  disabled={exportScope === 'mp4'}
                  className={`py-2 px-1 rounded-xl border text-xs font-medium transition-colors text-center cursor-pointer disabled:opacity-30 disabled:pointer-events-none ${
                    bgMode === 'transparent'
                      ? 'border-[#D1A4A3] bg-[#D1A4A3]/20 text-[#F5F5F4] font-semibold shadow-sm'
                      : 'border-[#2B2B2B] bg-[#1E1D1C] text-[#A8A49F] hover:text-white hover:bg-white/[0.04]'
                  }`}
                  title={exportScope === 'mp4' ? 'Video requires solid/image backdrop' : 'Transparent PNG layer'}
                >
                  Transparent Overlay
                </button>
                <button
                  onClick={() => {
                    setBgMode('dark');
                    setRenderedVideoUrl(null);
                  }}
                  className={`py-2 px-1 rounded-xl border text-xs font-medium transition-colors text-center cursor-pointer ${
                    bgMode === 'dark'
                      ? 'border-[#D1A4A3] bg-[#D1A4A3]/20 text-[#F5F5F4] font-semibold shadow-sm'
                      : 'border-[#2B2B2B] bg-[#1E1D1C] text-[#A8A49F] hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  Dark Slate
                </button>
                <button
                  onClick={() => {
                    setBgMode('white');
                    setRenderedVideoUrl(null);
                  }}
                  className={`py-2 px-1 rounded-xl border text-xs font-medium transition-colors text-center cursor-pointer ${
                    bgMode === 'white'
                      ? 'border-[#D1A4A3] bg-[#D1A4A3]/20 text-[#F5F5F4] font-semibold shadow-sm'
                      : 'border-[#2B2B2B] bg-[#1E1D1C] text-[#A8A49F] hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  White Paper
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-[#2B2B2B] bg-[#1E1D1C] flex items-center justify-between">
          <button
            onClick={onClose}
            className="border border-[#2B2B2B] text-[#F5F5F4] hover:bg-[#2B2B2B] h-9 px-4 rounded-lg text-sm transition-colors"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2.5">
            {exportScope === 'current' && (
              <button
                onClick={handleCopyToClipboard}
                disabled={!previewDataUrl || isGenerating}
                className="flex items-center gap-1.5 border border-[#2B2B2B] text-[#F5F5F4] hover:bg-[#2B2B2B] h-9 px-4 rounded-lg text-sm transition-colors disabled:opacity-40"
              >
                {hasCopied ? (
                  <>
                    <Check className="w-4 h-4 text-[#93A571]" />
                    <span className="text-[#93A571]">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-[#93A571]" />
                    <span>Copy Image</span>
                  </>
                )}
              </button>
            )}

            <button
              onClick={handleDownload}
              disabled={isGenerating}
              className="flex items-center gap-2 bg-[#D1A4A3] text-[#151514] hover:bg-[#C4938F] disabled:opacity-40 disabled:pointer-events-none h-9 px-4 rounded-lg text-sm font-medium transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>
                {exportScope === 'mp4'
                  ? renderedVideoUrl
                    ? 'Download Video'
                    : 'Render & Download Video'
                  : exportScope === 'png_sequence'
                  ? `Download Image Sequence (ZIP)`
                  : exportScope === 'storyboard'
                  ? `Download Storyboard Sheet`
                  : `Download PNG (${selectedPreset.width}×${selectedPreset.height})`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
