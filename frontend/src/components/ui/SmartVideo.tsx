import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';

export interface SmartVideoProps {
  src: string;
  poster: string;
  alt: string;
  className?: string;
  aspectClassName?: string;
  mode?: 'hero-ambient' | 'interactive';
  autoPlay?: boolean;
  loop?: boolean;
  muted?: boolean;
}

export function SmartVideo({
  src,
  poster,
  alt,
  className = '',
  aspectClassName = 'aspect-video',
  mode = 'interactive',
  autoPlay = false,
  loop = true,
  muted = true,
}: SmartVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [playing, setPlaying] = useState(autoPlay);
  const [isMuted, setIsMuted] = useState(muted);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion || videoFailed) return;
    const el = videoRef.current;
    if (!el) return;
    if (autoPlay && typeof el.play === 'function') {
      try {
        const res = el.play();
        if (res && typeof res.then === 'function') {
          res.then(() => setPlaying(true)).catch(() => setPlaying(false));
        }
      } catch {
        setPlaying(false);
      }
    }
  }, [autoPlay, reducedMotion, videoFailed, src]);

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      if (typeof el.play === 'function') {
        try {
          const res = el.play();
          if (res && typeof res.then === 'function') {
            res.then(() => setPlaying(true)).catch(() => setVideoFailed(true));
          } else {
            setPlaying(true);
          }
        } catch {
          setVideoFailed(true);
        }
      }
    } else {
      el.pause?.();
      setPlaying(false);
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const el = videoRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setIsMuted(el.muted);
  };

  if (videoFailed || reducedMotion) {
    return (
      <div className={`relative overflow-hidden bg-[var(--sk-bg-dark)] ${aspectClassName} ${className}`}>
        <img
          src={poster}
          alt={alt}
          className="h-full w-full object-cover"
          loading={mode === 'hero-ambient' ? 'eager' : 'lazy'}
        />
      </div>
    );
  }

  return (
    <div
      className={`group relative overflow-hidden bg-[var(--sk-bg-dark)] ${aspectClassName} ${className}`}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        autoPlay={autoPlay}
        loop={loop}
        muted={isMuted}
        playsInline
        preload={mode === 'hero-ambient' ? 'metadata' : 'none'}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setVideoFailed(true)}
        aria-label={alt}
        className="h-full w-full object-cover"
      />

      {mode === 'interactive' && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/75 via-black/30 to-transparent px-3 pb-3 pt-8">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? 'Pause demonstration video' : 'Play demonstration video'}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-[#18181B] shadow-sm transition-transform hover:scale-105"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'Unmute video' : 'Mute video'}
            className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/75"
          >
            {isMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      )}
    </div>
  );
}
