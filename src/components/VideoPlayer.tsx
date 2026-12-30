import React, { useEffect, useRef, useState, useCallback } from 'react';

// Declare YouTube IFrame API on window
declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

interface VideoPlayerProps {
  videoId: string;
  isDrawMode: boolean;
  onToggleDrawMode: () => void;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  onSeekRequested?: (seekFn: (time: number) => void) => void;
  onTogglePlayRequested?: (toggleFn: () => void) => void;
  onStepTimeRequested?: (stepFn: (delta: number) => void) => void;
  onPlayStateChange?: (isPlaying: boolean) => void;
  volume?: number;
  playbackRate?: number;
  isVideoHidden?: boolean;
  children?: React.ReactNode;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  videoId,
  isDrawMode,
  onToggleDrawMode,
  onTimeUpdate,
  onSeekRequested,
  onTogglePlayRequested,
  onStepTimeRequested,
  onPlayStateChange,
  volume = 80,
  playbackRate = 1.0,
  isVideoHidden = false,
  children,
}) => {
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const playerInstanceRef = useRef<any>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const durationRef = useRef(0);
  const isPlayingRef = useRef(false);
  isPlayingRef.current = isPlaying;

  const onTimeUpdateRef = useRef(onTimeUpdate);
  onTimeUpdateRef.current = onTimeUpdate;

  const onPlayStateChangeRef = useRef(onPlayStateChange);
  onPlayStateChangeRef.current = onPlayStateChange;

  // Seek handler exposed to parents
  const seekTo = useCallback((timeInSeconds: number) => {
    if (playerInstanceRef.current && typeof playerInstanceRef.current.seekTo === 'function') {
      try {
        playerInstanceRef.current.seekTo(timeInSeconds, true);
      } catch (err) {
        console.warn('Seek error:', err);
      }
    }
    setCurrentTime(timeInSeconds);
    onTimeUpdateRef.current?.(timeInSeconds, durationRef.current);
  }, []);

  const togglePlay = useCallback(() => {
    if (!playerInstanceRef.current) return;
    try {
      if (isPlayingRef.current) {
        playerInstanceRef.current.pauseVideo();
      } else {
        playerInstanceRef.current.playVideo();
      }
    } catch (e) {
      console.warn(e);
    }
  }, []);

  const stepTime = useCallback((deltaSeconds: number) => {
    if (!playerInstanceRef.current) return;
    try {
      const cur = playerInstanceRef.current.getCurrentTime?.() ?? currentTime;
      const curDur = durationRef.current > 0 ? durationRef.current : 99999;
      const targetTime = Math.max(0, Math.min(curDur, cur + deltaSeconds));
      seekTo(targetTime);
    } catch (e) {
      console.warn(e);
    }
  }, [currentTime, seekTo]);

  // Expose control handlers to parent
  const onSeekRequestedRef = useRef(onSeekRequested);
  onSeekRequestedRef.current = onSeekRequested;
  useEffect(() => {
    onSeekRequestedRef.current?.(seekTo);
  }, [seekTo]);

  const onTogglePlayRequestedRef = useRef(onTogglePlayRequested);
  onTogglePlayRequestedRef.current = onTogglePlayRequested;
  useEffect(() => {
    onTogglePlayRequestedRef.current?.(togglePlay);
  }, [togglePlay]);

  const onStepTimeRequestedRef = useRef(onStepTimeRequested);
  onStepTimeRequestedRef.current = onStepTimeRequested;
  useEffect(() => {
    onStepTimeRequestedRef.current?.(stepTime);
  }, [stepTime]);

  // Sync volume with player
  useEffect(() => {
    if (playerInstanceRef.current && typeof playerInstanceRef.current.setVolume === 'function') {
      try {
        playerInstanceRef.current.setVolume(volume);
        if (volume > 0 && playerInstanceRef.current.isMuted?.()) {
          playerInstanceRef.current.unMute();
        }
      } catch (e) {
        console.warn(e);
      }
    }
  }, [volume]);

  // Sync playback rate with player
  useEffect(() => {
    if (playerInstanceRef.current && typeof playerInstanceRef.current.setPlaybackRate === 'function') {
      try {
        playerInstanceRef.current.setPlaybackRate(playbackRate);
      } catch (e) {
        console.warn(e);
      }
    }
  }, [playbackRate]);

  // Load YouTube IFrame API script once safely
  useEffect(() => {
    if (!window.YT) {
      const existingScript = document.getElementById('youtube-iframe-api');
      if (!existingScript) {
        const tag = document.createElement('script');
        tag.id = 'youtube-iframe-api';
        tag.src = 'https://www.youtube.com/iframe_api';
        const firstScriptTag = document.getElementsByTagName('script')[0];
        firstScriptTag?.parentNode?.insertBefore(tag, firstScriptTag);
      }
    }
  }, []);

  // Initialize or re-create YouTube Player when videoId changes
  useEffect(() => {
    let checkInterval: any = null;
    let isCancelled = false;

    const initPlayer = () => {
      if (isCancelled) return false;
      if (!window.YT || !window.YT.Player) {
        return false;
      }
      if (!playerContainerRef.current) return false;

      if (playerInstanceRef.current) {
        try {
          playerInstanceRef.current.destroy();
        } catch {
          // Ignore
        }
        playerInstanceRef.current = null;
      }

      // Re-create pristine target element inside container
      playerContainerRef.current.innerHTML = '';
      const playerDiv = document.createElement('div');
      playerDiv.className = 'w-full h-full';
      playerContainerRef.current.appendChild(playerDiv);

      try {
        playerInstanceRef.current = new window.YT.Player(playerDiv, {
          videoId: videoId,
          playerVars: {
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            enablejsapi: 1,
            origin: typeof window !== 'undefined' ? window.location.origin : '',
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            rel: 0,
            playsinline: 1,
          },
          events: {
            onReady: (event: any) => {
              if (isCancelled) return;
              try {
                const dur = event.target.getDuration();
                if (typeof dur === 'number' && !isNaN(dur) && dur > 0) {
                  setDuration(dur);
                  durationRef.current = dur;
                  onTimeUpdateRef.current?.(0, dur);
                }
                event.target.setVolume(volume);
                event.target.setPlaybackRate(playbackRate);
              } catch (e) {
                console.warn(e);
              }
            },
            onStateChange: (event: any) => {
              if (isCancelled) return;
              // YT.PlayerState: 1 = PLAYING, 2 = PAUSED, 0 = ENDED, 3 = BUFFERING
              const playing = event.data === 1;
              setIsPlaying(playing);
              onPlayStateChangeRef.current?.(playing);

              try {
                const dur = event.target.getDuration();
                if (typeof dur === 'number' && !isNaN(dur) && dur > 0) {
                  durationRef.current = dur;
                  setDuration(dur);
                }
              } catch {}
            },
            onError: (event: any) => {
              console.warn('YouTube Player Event Error:', event.data);
            },
          },
        });
      } catch (err) {
        console.warn('Failed to construct YT.Player:', err);
        return false;
      }

      return true;
    };

    if (window.YT && window.YT.Player) {
      initPlayer();
    } else {
      checkInterval = setInterval(() => {
        if (window.YT && window.YT.Player) {
          const success = initPlayer();
          if (success) clearInterval(checkInterval);
        }
      }, 100);
    }

    return () => {
      isCancelled = true;
      if (checkInterval) clearInterval(checkInterval);
      if (playerInstanceRef.current) {
        try {
          playerInstanceRef.current.destroy();
        } catch {
          // Ignore
        }
        playerInstanceRef.current = null;
      }
    };
  }, [videoId]);

  // Real-time playback polling
  useEffect(() => {
    const updatePlaybackTime = () => {
      if (!playerInstanceRef.current) return;

      try {
        if (typeof playerInstanceRef.current.getCurrentTime === 'function') {
          const cur = playerInstanceRef.current.getCurrentTime();
          const dur = playerInstanceRef.current.getDuration();

          if (typeof cur === 'number' && !isNaN(cur)) {
            setCurrentTime(cur);

            let validDur = durationRef.current;
            if (typeof dur === 'number' && !isNaN(dur) && dur > 0) {
              if (dur !== durationRef.current) {
                durationRef.current = dur;
                setDuration(dur);
              }
              validDur = dur;
            }

            onTimeUpdateRef.current?.(cur, validDur);
          }
        }
      } catch {
        // Player transitioning
      }
    };

    updatePlaybackTime();
    const pollInterval = setInterval(updatePlaybackTime, isPlaying ? 100 : 300);

    return () => {
      clearInterval(pollInterval);
    };
  }, [isPlaying]);

  return (
    <div className="relative w-full aspect-video bg-[#444240] rounded-xl overflow-hidden border border-[#2B2B2B] shadow-2xl flex items-center justify-center">
      {/* YouTube iframe container */}
      <div
        ref={playerContainerRef}
        className={`absolute inset-0 w-full h-full pointer-events-auto transition-opacity duration-150 ${
          isVideoHidden ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      />

      {/* Solid Medium-Contrast Gray Canvas Watermark / Guide when video is hidden */}
      {isVideoHidden && (
        <div className="absolute inset-0 w-full h-full bg-[#444240] flex items-center justify-center select-none pointer-events-none z-[5]">
          <div className="flex flex-col items-center gap-1.5 opacity-30 text-[#F5F5F4]">
            <span className="text-xs font-medium tracking-wide">Video Hidden · Sketch Canvas</span>
          </div>
        </div>
      )}

      {/* Embedded Drawing Canvas & Reference Images Overlay */}
      {children}

      {/* Click-to-Play/Pause Hit Target when not drawing */}
      {!isDrawMode && (
        <div
          onClick={togglePlay}
          className="absolute inset-0 z-10 cursor-pointer select-none"
          title={isPlaying ? 'Click to pause' : 'Click to play'}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault();
              togglePlay();
            }
          }}
          aria-label={isPlaying ? 'Pause video' : 'Play video'}
        />
      )}
    </div>
  );
};
