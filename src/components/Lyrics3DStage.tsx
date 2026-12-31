import React, { useMemo } from 'react';
import {
  Loader2,
  Maximize2,
  Minimize2,
  Music2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Sparkles,
} from 'lucide-react';
import type { LyricsAlign, LyricsScale, MusicSong } from '../types/models';
import { DateFormatter } from '../utils/helpers';

export interface LyricLineItem {
  timeMs: number | null;
  text: string;
}

interface Lyrics3DStageProps {
  song: MusicSong;
  lines: LyricLineItem[];
  hasTiming: boolean;
  activeLineIdx: number;
  loading: boolean;
  isPlaying: boolean;
  positionSec: number;
  durationSec: number;
  fullscreen?: boolean;
  fontScale?: LyricsScale;
  textAlign?: LyricsAlign;
  onToggleFullscreen?: () => void;
  onSeek: (sec: number) => void;
  onTogglePlay?: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onCloseFullscreen?: () => void;
  onRetry?: () => void;
}

export function Lyrics3DStage({
  song,
  lines,
  hasTiming,
  activeLineIdx,
  loading,
  isPlaying,
  positionSec,
  durationSec,
  fullscreen = false,
  fontScale = 'normal',
  textAlign = 'center',
  onToggleFullscreen,
  onSeek,
  onTogglePlay,
  onPrev,
  onNext,
  onCloseFullscreen,
  onRetry,
}: Lyrics3DStageProps) {
  const effectiveIdx = useMemo(() => {
    if (lines.length === 0) return -1;
    if (hasTiming) {
      return activeLineIdx >= 0 ? activeLineIdx : 0;
    }
    const safeDur = Math.max(durationSec || song.durationSeconds || 180, 1);
    const ratio = Math.max(0, Math.min(0.999, positionSec / safeDur));
    return Math.min(lines.length - 1, Math.floor(ratio * lines.length));
  }, [lines.length, hasTiming, activeLineIdx, positionSec, durationSec, song.durationSeconds]);

  const progressRatio = useMemo(() => {
    const safeDur = Math.max(durationSec || 30, 1);
    return Math.max(0, Math.min(100, (positionSec / safeDur) * 100));
  }, [positionSec, durationSec]);

  const windowRadius = fullscreen ? 5 : 4;

  const visibleLines = useMemo(() => {
    if (lines.length === 0) return [];
    const center = Math.max(0, effectiveIdx);
    const out: Array<{ line: LyricLineItem; idx: number; offset: number }> = [];
    for (let i = center - windowRadius; i <= center + windowRadius; i++) {
      if (i >= 0 && i < lines.length) {
        out.push({ line: lines[i], idx: i, offset: i - center });
      }
    }
    return out;
  }, [lines, effectiveIdx, windowRadius]);

  const scaleBoost =
    fontScale === 'compact' ? 0.86 : fontScale === 'large' ? 1.12 : fontScale === 'xl' ? 1.24 : 1;
  const lineSpacing = Math.round((fullscreen ? 68 : 54) * scaleBoost);
  const alignClass = textAlign === 'left' ? 'text-left' : 'text-center';
  const activeSizeClass = fullscreen
    ? fontScale === 'compact'
      ? 'text-2xl sm:text-3xl'
      : fontScale === 'large'
        ? 'text-[2.1rem] sm:text-[2.6rem]'
        : fontScale === 'xl'
          ? 'text-[2.35rem] sm:text-[2.95rem]'
          : 'text-3xl sm:text-4xl'
    : fontScale === 'compact'
      ? 'text-lg sm:text-xl'
      : fontScale === 'large'
        ? 'text-[1.6rem] sm:text-[1.75rem]'
        : fontScale === 'xl'
          ? 'text-[1.75rem] sm:text-[1.95rem]'
          : 'text-[1.4rem] sm:text-2xl';
  const inactiveSizeClass = fullscreen
    ? fontScale === 'compact'
      ? 'text-lg sm:text-xl'
      : fontScale === 'large'
        ? 'text-2xl sm:text-[1.65rem]'
        : fontScale === 'xl'
          ? 'text-[1.65rem] sm:text-[1.85rem]'
          : 'text-xl sm:text-2xl'
    : fontScale === 'compact'
      ? 'text-sm sm:text-base'
      : fontScale === 'large'
        ? 'text-[1.1rem] sm:text-xl'
        : fontScale === 'xl'
          ? 'text-lg sm:text-[1.3rem]'
          : 'text-base sm:text-lg';

  const containerClass = fullscreen
    ? 'fixed inset-0 z-[60] flex flex-col overflow-hidden bg-[#050711] text-white'
    : 'relative h-[23rem] w-full overflow-hidden rounded-3xl border border-white/10 bg-[#050711] text-white shadow-2xl shadow-[#7C3AED]/20';

  return (
    <div className={containerClass}>
      {/* Ambient blurred artwork backdrop */}
      {song.thumbnailUrl && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-12 scale-125 bg-cover bg-center opacity-40 blur-3xl transition-all duration-700"
          style={{ backgroundImage: `url(${song.thumbnailUrl})` }}
        />
      )}

      {/* Drifting aurora lights */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#7C3AED]/45 blur-[84px] oxmi-lyrics-aurora-a ${
          !isPlaying ? 'oxmi-lyrics-paused' : ''
        }`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#2563EB]/45 blur-[92px] oxmi-lyrics-aurora-b ${
          !isPlaying ? 'oxmi-lyrics-paused' : ''
        }`}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.08)_0%,rgba(5,7,17,0.72)_62%,rgba(5,7,17,0.92)_100%)]"
      />

      {/* Top HUD */}
      <div
        className={`relative z-20 flex items-center justify-between px-4 ${
          fullscreen ? 'pt-6 pb-3' : 'pt-3.5 pb-2'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-6 items-end gap-[2.5px] rounded-full border border-white/15 bg-white/10 px-2 py-1 backdrop-blur-md">
            {[0.65, 1, 0.55, 0.85].map((_, i) => (
              <span
                key={i}
                className={`block h-3 w-[2.5px] rounded-full bg-gradient-to-t from-[#7C3AED] to-[#38BDF8] oxmi-eq-bar ${
                  !isPlaying ? 'oxmi-lyrics-paused opacity-50' : ''
                }`}
              />
            ))}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.2em] text-[#BAE6FD]">
              <Sparkles className="h-3 w-3 text-[#C4B5FD]" />
              <span>{hasTiming ? '3D SYNC' : '3D LYRICS'}</span>
            </div>
            {fullscreen && (
              <p className="truncate text-xs font-medium text-white/80">
                {song.title} · {song.artist}
              </p>
            )}
          </div>
        </div>

        {(onToggleFullscreen || onCloseFullscreen) && (
          <button
            type="button"
            onClick={fullscreen && onCloseFullscreen ? onCloseFullscreen : onToggleFullscreen}
            aria-label={fullscreen ? 'Exit fullscreen lyrics' : 'Fullscreen 3D lyrics'}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white/90 backdrop-blur-md transition hover:bg-white/20 active:scale-95"
          >
            {fullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {/* 3D Perspective Stage */}
      <div className="oxmi-lyrics-stage relative z-10 flex flex-1 items-center justify-center overflow-hidden px-5">
        {/* Top & bottom cinema fade masks */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-20 h-16 bg-gradient-to-b from-[#050711] via-[#050711]/55 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-16 bg-gradient-to-t from-[#050711] via-[#050711]/55 to-transparent"
        />

        {loading ? (
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/10 backdrop-blur-md">
              <Loader2 className="h-6 w-6 animate-spin text-[#C4B5FD]" />
            </div>
            <p className="text-xs font-medium tracking-wide text-white/70">
              Syncing 3D lyrics…
            </p>
          </div>
        ) : lines.length === 0 ? (
          <div className="flex flex-col items-center gap-2.5 px-4 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-[#93C5FD]">
              <Music2 className="h-6 w-6" />
            </div>
            <p className="font-display text-sm font-bold text-white/90">
              No lyrics found for this track
            </p>
            <p className="max-w-xs text-xs text-white/55">
              Instrumental or new release — enjoy the beat!
            </p>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="mt-1 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/20 active:scale-95"
              >
                Retry lyrics
              </button>
            )}
          </div>
        ) : (
          <div className="oxmi-lyrics-plane relative flex h-full w-full items-center justify-center">
            {/* Subtle focal spotlight halo behind active line */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute h-16 w-[86%] rounded-full bg-gradient-to-r from-[#7C3AED]/20 via-[#38BDF8]/18 to-[#2563EB]/20 blur-2xl"
            />

            {visibleLines.map(({ line, idx, offset }) => {
              const abs = Math.abs(offset);
              const isActive = offset === 0;
              const rotateX = -offset * (fullscreen ? 16 : 19);
              const translateY = offset * lineSpacing;
              const translateZ = isActive ? (fullscreen ? 64 : 46) : -abs * 48;
              const scale = isActive ? 1.04 : Math.max(0.76, 1 - abs * 0.08);
              const opacity = isActive
                ? 1
                : abs === 1
                  ? 0.58
                  : abs === 2
                    ? 0.32
                    : 0.14;
              const blurPx = isActive ? 0 : Math.min(3.2, abs * 0.9);
              const canSeek = line.timeMs !== null;

              return (
                <button
                  key={`${idx}-${line.text.slice(0, 12)}`}
                  type="button"
                  disabled={!canSeek}
                  onClick={() => {
                    if (line.timeMs !== null) {
                      onSeek(line.timeMs / 1000);
                    }
                  }}
                  style={{
                    transform: `translate3d(0, ${translateY}px, ${translateZ}px) rotateX(${rotateX}deg) scale(${scale})`,
                    opacity,
                    filter: blurPx > 0 ? `blur(${blurPx}px)` : undefined,
                    transition:
                      'transform 540ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease, filter 420ms ease',
                    zIndex: 20 - abs,
                  }}
                  className={`absolute w-full max-w-lg px-2 ${alignClass} font-display leading-tight tracking-tight focus:outline-none ${
                    canSeek ? 'cursor-pointer' : 'cursor-default'
                  }`}
                >
                  <span
                    className={`inline-block ${
                      isActive
                        ? `${activeSizeClass} font-extrabold oxmi-lyrics-active-shimmer oxmi-lyrics-line-pop`
                        : `${inactiveSizeClass} font-semibold text-white/85`
                    }`}
                  >
                    {line.text || '♪'}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom controls (only in fullscreen cinema mode) or subtle tip */}
      {fullscreen ? (
        <div className="relative z-20 mx-auto w-full max-w-md px-6 pb-8 pt-3 pb-safe">
          <input
            type="range"
            min={0}
            max={durationSec || 30}
            step={0.1}
            value={Math.min(positionSec, durationSec || 30)}
            onChange={(e) => onSeek(parseFloat(e.target.value))}
            className="oxmi-slider w-full"
            style={{
              background: `linear-gradient(to right, #38BDF8 ${progressRatio}%, rgba(255,255,255,0.22) ${progressRatio}%)`,
              height: '4px',
              borderRadius: '9999px',
            }}
          />
          <div className="mt-1.5 flex justify-between tabular-nums text-[11px] text-white/65">
            <span>{DateFormatter.formatSeconds(positionSec)}</span>
            <span>{DateFormatter.formatSeconds(durationSec)}</span>
          </div>
          {onTogglePlay && (
            <div className="mt-4 flex items-center justify-center gap-8">
              <button
                type="button"
                onClick={onPrev}
                aria-label="Previous"
                className="p-2 text-white/85 transition hover:text-white active:scale-95"
              >
                <SkipBack className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="flex h-14 w-14 items-center justify-center rounded-full oxmi-brand-gradient text-white shadow-lg shadow-[#7C3AED]/45 transition active:scale-95"
              >
                {isPlaying ? (
                  <Pause className="h-6 w-6" />
                ) : (
                  <Play className="ml-0.5 h-6 w-6" />
                )}
              </button>
              <button
                type="button"
                onClick={onNext}
                aria-label="Next"
                className="p-2 text-white/85 transition hover:text-white active:scale-95"
              >
                <SkipForward className="h-6 w-6" />
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="relative z-20 flex items-center justify-between px-4 pb-2.5 pt-1">
          <span className="text-[10px] font-medium text-white/45">
            {hasTiming ? 'Tap any line to jump' : lines.length > 0 ? 'Auto-flow lyrics' : ''}
          </span>
          <div className="h-[2px] w-20 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] to-[#38BDF8] transition-all duration-300"
              style={{ width: `${progressRatio}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
