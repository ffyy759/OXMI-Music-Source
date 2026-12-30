import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type {
  AudioQuality,
  MusicSong,
  RepeatMode,
  SavedSong,
  SleepTimerMode,
} from '../types/models';
import { fetchLyrics } from '../services/musicApi';
import { resolveFullTrack, resolveViaAudius, type ResolvedCandidate } from '../services/fullTrackResolver';

const MUSIC_KEYS = {
  saved: 'oxmi_music_saved_v1',
  likes: 'oxmi_music_likes_v1',
  recents: 'oxmi_music_recents_v1',
  lyricsCache: 'oxmi_music_lyrics_v1',
  settings: 'oxmi_music_settings_v1',
};

interface MusicSettings {
  audioQuality: AudioQuality;
  autoRadio: boolean;
  sleepMinutes: number;
  wifiOnlyDownload: boolean;
  showLyrics: boolean;
}

const DEFAULT_SETTINGS: MusicSettings = {
  audioQuality: 'auto',
  autoRadio: true,
  sleepMinutes: 30,
  wifiOnlyDownload: false,
  showLyrics: true,
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export type PlaybackSource = 'youtube' | 'audius' | 'preview' | 'offline' | null;

// Minimal YouTube IFrame API typings
interface YTPlayerInstance {
  loadVideoById: (arg: string | { videoId: string; startSeconds?: number }) => void;
  cueVideoById?: (arg: string | { videoId: string; startSeconds?: number }) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getVideoData?: () => { video_id?: string; title?: string };
  destroy: () => void;
}

interface YTGlobal {
  Player: new (
    element: HTMLElement | string,
    options: {
      height?: string | number;
      width?: string | number;
      videoId?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (e: { target: YTPlayerInstance }) => void;
        onStateChange?: (e: { data: number; target: YTPlayerInstance }) => void;
        onError?: (e: { data: number; target: YTPlayerInstance }) => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState: {
    UNSTARTED: number;
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTGlobal;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTGlobal> | null = null;
function loadYouTubeIframeApi(): Promise<YTGlobal> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise<YTGlobal>((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    const timeout = window.setTimeout(() => {
      ytApiPromise = null;
      reject(new Error('YouTube IFrame API load timeout'));
    }, 12000);
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeout);
      prev?.();
      if (window.YT?.Player) resolve(window.YT);
      else {
        ytApiPromise = null;
        reject(new Error('YouTube IFrame API unavailable'));
      }
    };
    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        window.clearTimeout(timeout);
        ytApiPromise = null;
        script.remove();
        reject(new Error('Failed to load YouTube IFrame API script'));
      };
      document.head.appendChild(script);
    }
  });
  return ytApiPromise;
}

export interface YtSlotRegistration {
  slot: HTMLElement;
  scrollContainer?: HTMLElement | null;
  header?: HTMLElement | null;
}

export interface MusicContextValue {
  queue: MusicSong[];
  currentIndex: number;
  currentSong: MusicSong | null;
  playbackSource: PlaybackSource;
  youtubeVideoId: string | null;
  isPlaying: boolean;
  isBuffering: boolean;
  positionSec: number;
  durationSec: number;
  shuffleEnabled: boolean;
  repeatMode: RepeatMode;
  error: string | null;
  playerOpen: boolean;
  setPlayerOpen: (open: boolean) => void;
  registerYtSlot: (reg: YtSlotRegistration | null) => void;

  likedSongs: MusicSong[];
  recentSongs: MusicSong[];
  savedSongs: SavedSong[];
  settings: MusicSettings;
  sleepMode: SleepTimerMode;
  sleepEndsAt: number | null;

  playQueue: (songs: MusicSong[], startIndex: number) => void;
  togglePlay: () => void;
  seek: (seconds: number) => void;
  next: () => void;
  previous: () => void;
  seekToIndex: (index: number) => void;
  setShuffle: (enabled: boolean) => void;
  cycleRepeat: () => void;
  stopAndClear: () => void;

  isLiked: (songId: string) => boolean;
  toggleLike: (song: MusicSong) => void;
  isSaved: (songId: string) => boolean;
  saveSong: (song: MusicSong) => void;
  removeSavedSong: (songId: string) => void;
  clearSavedSongs: () => void;

  setSleepTimer: (mode: SleepTimerMode, minutes?: number) => void;
  updateSettings: (partial: Partial<MusicSettings>) => void;
  getLyricsFor: (song: MusicSong) => Promise<string | null>;
}

const MusicContext = createContext<MusicContextValue | null>(null);

function parkHostElement(host: HTMLDivElement) {
  host.style.position = 'fixed';
  host.style.left = 'auto';
  host.style.top = 'auto';
  host.style.right = '0';
  host.style.bottom = '0';
  host.style.width = '200px';
  host.style.height = '112px';
  host.style.borderRadius = '0';
  host.style.clipPath = 'none';
  host.style.opacity = '0.001';
  host.style.pointerEvents = 'none';
  host.style.zIndex = '-1';
  host.style.overflow = 'hidden';
}

function getOrCreateYtHost(): HTMLDivElement {
  let host = document.getElementById('oxmi-yt-player-host') as HTMLDivElement | null;
  if (!host) {
    host = document.createElement('div');
    host.id = 'oxmi-yt-player-host';
    parkHostElement(host);
    document.body.appendChild(host);
  }
  return host;
}

export function MusicProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ytHostRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const ytReadyRef = useRef(false);
  const ytCreatingRef = useRef(false);
  const ytPollRef = useRef<number | null>(null);
  const sleepTimerRef = useRef<number | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);

  const resolveSeqRef = useRef(0);
  const handleTrackEndedRef = useRef<() => void>(() => {});
  const currentSongRef = useRef<MusicSong | null>(null);
  const playbackSourceRef = useRef<PlaybackSource>(null);

  // Strict tracking of which videoId SHOULD be playing so a stale iframe can never leak
  const desiredYtVideoIdRef = useRef<string | null>(null);
  const ytCandidatesRef = useRef<ResolvedCandidate[]>([]);
  const ytCandidateIdxRef = useRef(0);
  const shouldPlayRef = useRef(false);
  const ytMismatchFixCountRef = useRef(0);

  const [queue, setQueue] = useState<MusicSong[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [playbackSource, setPlaybackSource] = useState<PlaybackSource>(null);
  const [youtubeVideoId, setYoutubeVideoId] = useState<string | null>(null);
  const [ytVideoConfirmed, setYtVideoConfirmed] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [positionSec, setPositionSec] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [shuffleEnabled, setShuffleEnabled] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('off');
  const [error, setError] = useState<string | null>(null);
  const [playerOpen, setPlayerOpen] = useState(false);
  const [ytSlotReg, setYtSlotReg] = useState<YtSlotRegistration | null>(null);

  const [likedSongs, setLikedSongs] = useState<MusicSong[]>(() => readJson(MUSIC_KEYS.likes, []));
  const [recentSongs, setRecentSongs] = useState<MusicSong[]>(() => readJson(MUSIC_KEYS.recents, []));
  const [savedSongs, setSavedSongs] = useState<SavedSong[]>(() => readJson(MUSIC_KEYS.saved, []));
  const [settings, setSettings] = useState<MusicSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...readJson<Partial<MusicSettings>>(MUSIC_KEYS.settings, {}),
  }));
  const [sleepMode, setSleepMode] = useState<SleepTimerMode>('off');
  const [sleepEndsAt, setSleepEndsAt] = useState<number | null>(null);

  const currentSong = currentIndex >= 0 && currentIndex < queue.length ? queue[currentIndex] : null;
  currentSongRef.current = currentSong;

  useEffect(() => {
    localStorage.setItem(MUSIC_KEYS.likes, JSON.stringify(likedSongs));
  }, [likedSongs]);

  useEffect(() => {
    localStorage.setItem(MUSIC_KEYS.recents, JSON.stringify(recentSongs));
  }, [recentSongs]);

  useEffect(() => {
    localStorage.setItem(MUSIC_KEYS.saved, JSON.stringify(savedSongs));
  }, [savedSongs]);

  useEffect(() => {
    localStorage.setItem(MUSIC_KEYS.settings, JSON.stringify(settings));
  }, [settings]);

  // Position the persistent YouTube iframe OVER the FullPlayerModal slot purely with CSS.
  // CRITICAL: NEVER call appendChild() to re-parent an iframe, because moving an iframe in the
  // DOM destroys its bridge and reloads it back to its original initial src URL!
  useEffect(() => {
    const host = ytHostRef.current ?? (document.getElementById('oxmi-yt-player-host') as HTMLDivElement | null);
    if (!host) return;
    ytHostRef.current = host;

    const shouldDock =
      playerOpen && Boolean(ytSlotReg?.slot) && playbackSource === 'youtube' && Boolean(youtubeVideoId);

    if (!shouldDock || !ytSlotReg?.slot) {
      parkHostElement(host);
      return;
    }

    const { slot, scrollContainer, header } = ytSlotReg;

    const syncRect = () => {
      const rect = slot.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) {
        parkHostElement(host);
        return;
      }

      const containerTop = header
        ? header.getBoundingClientRect().bottom
        : scrollContainer
          ? scrollContainer.getBoundingClientRect().top
          : 0;
      const containerBottom = scrollContainer
        ? scrollContainer.getBoundingClientRect().bottom
        : window.innerHeight;

      const clipTop = Math.max(0, containerTop - rect.top);
      const clipBottom = Math.max(0, rect.bottom - containerBottom);

      // If scrolled out of visible view, park cleanly so it stays alive without covering UI
      if (clipTop + clipBottom >= rect.height - 6) {
        parkHostElement(host);
        return;
      }

      host.style.position = 'fixed';
      host.style.right = 'auto';
      host.style.bottom = 'auto';
      host.style.left = `${rect.left}px`;
      host.style.top = `${rect.top}px`;
      host.style.width = `${rect.width}px`;
      host.style.height = `${rect.height}px`;
      host.style.borderRadius = '24px';
      host.style.overflow = 'hidden';
      host.style.zIndex = '55';
      host.style.clipPath =
        clipTop > 0 || clipBottom > 0
          ? `inset(${clipTop}px 0px ${clipBottom}px 0px round 24px)`
          : 'none';
      // Keep invisible while buffering/switching to a new video so the old thumbnail never flashes
      host.style.opacity = ytVideoConfirmed ? '1' : '0.001';
      host.style.pointerEvents = ytVideoConfirmed ? 'auto' : 'none';
    };

    syncRect();
    const rafId = window.requestAnimationFrame(syncRect);

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncRect) : null;
    ro?.observe(slot);
    if (scrollContainer) ro?.observe(scrollContainer);

    window.addEventListener('resize', syncRect);
    window.addEventListener('scroll', syncRect, true);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', syncRect);
      window.removeEventListener('scroll', syncRect, true);
    };
  }, [playerOpen, ytSlotReg, playbackSource, youtubeVideoId, ytVideoConfirmed]);

  const stopTimers = () => {
    if (fallbackTimerRef.current) {
      window.clearInterval(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    if (ytPollRef.current) {
      window.clearInterval(ytPollRef.current);
      ytPollRef.current = null;
    }
  };

  const pauseAllEngines = useCallback(() => {
    shouldPlayRef.current = false;
    audioRef.current?.pause();
    if (ytReadyRef.current) {
      try {
        ytPlayerRef.current?.pauseVideo();
      } catch {
        // ignore
      }
    }
    stopTimers();
    setIsPlaying(false);
  }, []);

  const addRecent = useCallback((song: MusicSong) => {
    setRecentSongs((prev) => [song, ...prev.filter((s) => s.id !== song.id)].slice(0, 30));
  }, []);

  const playHtmlAudio = useCallback(
    (url: string, source: 'audius' | 'preview', fallbackDuration?: number) => {
      const audio = audioRef.current;
      if (!audio) return;

      desiredYtVideoIdRef.current = null;
      ytCandidatesRef.current = [];
      ytCandidateIdxRef.current = 0;
      setYtVideoConfirmed(false);
      playbackSourceRef.current = source;
      setPlaybackSource(source);
      setYoutubeVideoId(null);

      if (ytReadyRef.current) {
        try {
          ytPlayerRef.current?.pauseVideo();
          ytPlayerRef.current?.stopVideo();
        } catch {
          // ignore
        }
      }

      stopTimers();
      shouldPlayRef.current = true;
      setDurationSec(fallbackDuration ?? 180);
      setIsBuffering(true);
      audio.src = url;
      audio.load();
      audio
        .play()
        .then(() => {
          if (playbackSourceRef.current !== source) return;
          setIsPlaying(true);
          setIsBuffering(false);
        })
        .catch(() => {
          if (playbackSourceRef.current !== source) return;
          setIsBuffering(false);
          setIsPlaying(false);
          setError('Tap play again to start audio in your browser.');
        });
    },
    []
  );

  const loadSpecificVideoId = useCallback((player: YTPlayerInstance, videoId: string) => {
    ytMismatchFixCountRef.current = 0;
    setYtVideoConfirmed(false);
    setYoutubeVideoId(videoId);
    setPositionSec(0);
    setIsBuffering(true);
    try {
      player.loadVideoById({ videoId, startSeconds: 0 });
      if (shouldPlayRef.current) {
        player.playVideo();
      }
    } catch {
      // ignore transient errors; onError handler handles unplayable IDs
    }
  }, []);

  const startYtPolling = useCallback(() => {
    if (ytPollRef.current) window.clearInterval(ytPollRef.current);
    ytPollRef.current = window.setInterval(() => {
      const p = ytPlayerRef.current;
      const desired = desiredYtVideoIdRef.current;
      if (!p || !ytReadyRef.current || !desired || playbackSourceRef.current !== 'youtube') return;
      try {
        const loadedId = p.getVideoData?.()?.video_id;
        if (loadedId && loadedId !== desired && ytMismatchFixCountRef.current < 3) {
          ytMismatchFixCountRef.current += 1;
          p.loadVideoById({ videoId: desired, startSeconds: 0 });
          if (shouldPlayRef.current) p.playVideo();
          return;
        }
        if (loadedId && loadedId === desired) {
          setYtVideoConfirmed(true);
        }
        const ct = p.getCurrentTime();
        const dur = p.getDuration();
        if (Number.isFinite(ct) && ct >= 0) setPositionSec(ct);
        if (Number.isFinite(dur) && dur > 0) setDurationSec(dur);
      } catch {
        // ignore
      }
    }, 350);
  }, []);

  const fallbackAfterYouTubeError = useCallback(() => {
    const nextIdx = ytCandidateIdxRef.current + 1;
    const candidates = ytCandidatesRef.current;
    const desiredNow = desiredYtVideoIdRef.current;

    // Try next candidate videoId for the EXACT SAME song before falling back
    if (desiredNow && nextIdx < candidates.length && ytPlayerRef.current && ytReadyRef.current) {
      ytCandidateIdxRef.current = nextIdx;
      const nextCand = candidates[nextIdx];
      desiredYtVideoIdRef.current = nextCand.videoId;
      if (nextCand.durationSeconds && nextCand.durationSeconds > 30) {
        setDurationSec(nextCand.durationSeconds);
      }
      loadSpecificVideoId(ytPlayerRef.current, nextCand.videoId);
      startYtPolling();
      return;
    }

    setIsBuffering(false);
    setYtVideoConfirmed(false);
    const s = currentSongRef.current;
    const seqNow = resolveSeqRef.current;
    if (s) {
      void resolveViaAudius(s).then((audius) => {
        if (seqNow !== resolveSeqRef.current) return;
        if (audius?.source === 'audius' && audius.streamUrl) {
          playHtmlAudio(audius.streamUrl, 'audius', audius.durationSeconds ?? s.durationSeconds);
        } else if (s.previewUrl) {
          setError('Full embed unavailable for this song — playing 30s preview.');
          playHtmlAudio(s.previewUrl, 'preview', 30);
        } else {
          desiredYtVideoIdRef.current = null;
          playbackSourceRef.current = null;
          setPlaybackSource(null);
          setYoutubeVideoId(null);
          setIsPlaying(false);
          setError('This track could not be played right now.');
        }
      });
    } else {
      desiredYtVideoIdRef.current = null;
      playbackSourceRef.current = null;
      setPlaybackSource(null);
      setYoutubeVideoId(null);
      setIsPlaying(false);
      setError('This track could not be played right now.');
    }
  }, [loadSpecificVideoId, playHtmlAudio, startYtPolling]);

  const fallbackAfterYouTubeErrorRef = useRef(fallbackAfterYouTubeError);
  fallbackAfterYouTubeErrorRef.current = fallbackAfterYouTubeError;

  const ensureYouTubeAndPlay = useCallback(
    async (candidates: ResolvedCandidate[], expectedDuration?: number, seq?: number) => {
      const firstId = candidates[0]?.videoId;
      if (!firstId) return;

      // Stop HTML5 audio immediately so two tracks can never overlap
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.removeAttribute('src');
      }
      stopTimers();

      ytCandidatesRef.current = candidates;
      ytCandidateIdxRef.current = 0;
      desiredYtVideoIdRef.current = firstId;
      shouldPlayRef.current = true;
      ytMismatchFixCountRef.current = 0;

      playbackSourceRef.current = 'youtube';
      setPlaybackSource('youtube');
      setYoutubeVideoId(firstId);
      setYtVideoConfirmed(false);
      setDurationSec(expectedDuration ?? 210);
      setIsBuffering(true);

      let YT: YTGlobal;
      try {
        YT = await loadYouTubeIframeApi();
      } catch {
        if (seq !== undefined && seq !== resolveSeqRef.current) return;
        fallbackAfterYouTubeErrorRef.current();
        return;
      }

      // Abort if user switched songs or stopped while script was loading
      if (
        (seq !== undefined && seq !== resolveSeqRef.current) ||
        desiredYtVideoIdRef.current !== firstId ||
        playbackSourceRef.current !== 'youtube'
      ) {
        return;
      }

      const host = getOrCreateYtHost();
      ytHostRef.current = host;

      // Player already ready — reuse the SAME iframe (never recreate or move it!)
      if (ytPlayerRef.current && ytReadyRef.current) {
        loadSpecificVideoId(ytPlayerRef.current, firstId);
        startYtPolling();
        return;
      }

      // Player is currently initializing — onReady will pick up desiredYtVideoIdRef.current!
      if (ytCreatingRef.current) {
        return;
      }

      ytCreatingRef.current = true;
      const mountTarget = document.createElement('div');
      host.innerHTML = '';
      host.appendChild(mountTarget);

      ytPlayerRef.current = new YT.Player(mountTarget, {
        width: '100%',
        height: '100%',
        videoId: firstId,
        playerVars: {
          autoplay: 1,
          playsinline: 1,
          rel: 0,
          modestbranding: 1,
          enablejsapi: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: (e) => {
            ytReadyRef.current = true;
            ytCreatingRef.current = false;

            const desired = desiredYtVideoIdRef.current;
            if (!desired || playbackSourceRef.current !== 'youtube') {
              try {
                e.target.pauseVideo();
                e.target.stopVideo();
              } catch {
                // ignore
              }
              return;
            }

            const loadedId = e.target.getVideoData?.()?.video_id;
            if (loadedId !== desired) {
              loadSpecificVideoId(e.target, desired);
            } else {
              setYtVideoConfirmed(true);
              if (shouldPlayRef.current) e.target.playVideo();
              else e.target.pauseVideo();
            }
            startYtPolling();
          },
          onStateChange: (e) => {
            const desired = desiredYtVideoIdRef.current;
            if (!desired || playbackSourceRef.current !== 'youtube') {
              if (e.data === YT.PlayerState.PLAYING || e.data === YT.PlayerState.BUFFERING) {
                try {
                  e.target.pauseVideo();
                } catch {
                  // ignore
                }
              }
              return;
            }

            const loadedId = e.target.getVideoData?.()?.video_id;
            if (
              loadedId &&
              loadedId !== desired &&
              (e.data === YT.PlayerState.PLAYING ||
                e.data === YT.PlayerState.BUFFERING ||
                e.data === YT.PlayerState.CUED)
            ) {
              if (ytMismatchFixCountRef.current < 3) {
                ytMismatchFixCountRef.current += 1;
                e.target.loadVideoById({ videoId: desired, startSeconds: 0 });
                if (shouldPlayRef.current) e.target.playVideo();
              }
              return;
            }

            if (e.data === YT.PlayerState.PLAYING) {
              ytMismatchFixCountRef.current = 0;
              setYtVideoConfirmed(true);
              setIsBuffering(false);
              setIsPlaying(true);
              setError(null);
              const d = e.target.getDuration();
              if (Number.isFinite(d) && d > 0) setDurationSec(d);
              startYtPolling();
            } else if (e.data === YT.PlayerState.PAUSED) {
              setIsPlaying(false);
              setIsBuffering(false);
            } else if (e.data === YT.PlayerState.BUFFERING) {
              setIsBuffering(true);
            } else if (e.data === YT.PlayerState.ENDED) {
              setIsPlaying(false);
              setIsBuffering(false);
              handleTrackEndedRef.current();
            }
          },
          onError: () => {
            ytCreatingRef.current = false;
            if (playbackSourceRef.current !== 'youtube') return;
            fallbackAfterYouTubeErrorRef.current();
          },
        },
      });
    },
    [loadSpecificVideoId, startYtPolling]
  );

  const loadAndPlay = useCallback(
    async (song: MusicSong) => {
      const seq = ++resolveSeqRef.current;
      pauseAllEngines();
      desiredYtVideoIdRef.current = null;
      ytCandidatesRef.current = [];
      ytCandidateIdxRef.current = 0;
      playbackSourceRef.current = null;

      setError(null);
      setPositionSec(0);
      setDurationSec(song.durationSeconds ?? 180);
      setIsBuffering(true);
      setPlaybackSource(null);
      setYoutubeVideoId(null);
      setYtVideoConfirmed(false);
      addRecent(song);

      const resolved = await resolveFullTrack(song);
      if (seq !== resolveSeqRef.current) return;

      if (resolved.source === 'youtube' && resolved.videoId) {
        const candidates =
          resolved.candidates && resolved.candidates.length > 0
            ? resolved.candidates
            : [{ videoId: resolved.videoId, durationSeconds: resolved.durationSeconds }];
        await ensureYouTubeAndPlay(candidates, resolved.durationSeconds ?? song.durationSeconds, seq);
      } else if (resolved.source === 'audius' && resolved.streamUrl) {
        playHtmlAudio(resolved.streamUrl, 'audius', resolved.durationSeconds ?? song.durationSeconds);
      } else if (song.previewUrl) {
        setError('Full stream unavailable — playing 30s preview.');
        playHtmlAudio(song.previewUrl, 'preview', 30);
      } else {
        playbackSourceRef.current = 'offline';
        setPlaybackSource('offline');
        setIsBuffering(false);
        setIsPlaying(true);
        setError('Offline track — playback timer simulated');
        fallbackTimerRef.current = window.setInterval(() => {
          setPositionSec((p) => p + 1);
        }, 1000);
      }
    },
    [addRecent, ensureYouTubeAndPlay, pauseAllEngines, playHtmlAudio]
  );

  const handleTrackEnded = useCallback(() => {
    if (sleepMode === 'endOfTrack') {
      pauseAllEngines();
      setSleepMode('off');
      setSleepEndsAt(null);
      return;
    }
    if (repeatMode === 'one' && currentSong) {
      if (playbackSourceRef.current === 'youtube' && ytPlayerRef.current && ytReadyRef.current) {
        shouldPlayRef.current = true;
        ytPlayerRef.current.seekTo(0, true);
        ytPlayerRef.current.playVideo();
      } else {
        void loadAndPlay(currentSong);
      }
      return;
    }
    if (queue.length === 0) return;
    if (shuffleEnabled && queue.length > 1) {
      let nextIdx = currentIndex;
      while (nextIdx === currentIndex) {
        nextIdx = Math.floor(Math.random() * queue.length);
      }
      setCurrentIndex(nextIdx);
      void loadAndPlay(queue[nextIdx]);
      return;
    }
    if (currentIndex < queue.length - 1) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      void loadAndPlay(queue[nextIdx]);
    } else if (repeatMode === 'all') {
      setCurrentIndex(0);
      void loadAndPlay(queue[0]);
    } else {
      pauseAllEngines();
    }
  }, [
    sleepMode,
    repeatMode,
    currentSong,
    queue,
    shuffleEnabled,
    currentIndex,
    loadAndPlay,
    pauseAllEngines,
  ]);

  useEffect(() => {
    handleTrackEndedRef.current = handleTrackEnded;
  }, [handleTrackEnded]);

  // Initialize HTMLAudioElement (used for Audius full tracks & preview fallback)
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audioRef.current = audio;

    const onTimeUpdate = () => {
      if (playbackSourceRef.current !== 'youtube') setPositionSec(audio.currentTime || 0);
    };
    const onLoadedMeta = () => {
      if (
        playbackSourceRef.current !== 'youtube' &&
        Number.isFinite(audio.duration) &&
        audio.duration > 0
      ) {
        setDurationSec(audio.duration);
      }
    };
    const onWaiting = () => {
      if (playbackSourceRef.current !== 'youtube') setIsBuffering(true);
    };
    const onPlaying = () => {
      if (playbackSourceRef.current !== 'youtube') {
        setIsBuffering(false);
        setIsPlaying(true);
      }
    };
    const onPause = () => {
      if (playbackSourceRef.current !== 'youtube') setIsPlaying(false);
    };
    const onError = () => {
      if (playbackSourceRef.current === 'audius' && currentSongRef.current?.previewUrl) {
        setError('Playing 30s preview fallback.');
        playHtmlAudio(currentSongRef.current.previewUrl, 'preview', 30);
      } else if (playbackSourceRef.current !== 'youtube' && playbackSourceRef.current !== null) {
        setIsBuffering(false);
        setIsPlaying(false);
        setError('Could not load audio stream for this track.');
      }
    };
    const onEnded = () => {
      if (playbackSourceRef.current !== 'youtube' && playbackSourceRef.current !== null) {
        handleTrackEndedRef.current();
      }
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMeta);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('error', onError);
    audio.addEventListener('ended', onEnded);

    return () => {
      stopTimers();
      audio.pause();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMeta);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('error', onError);
      audio.removeEventListener('ended', onEnded);
      try {
        ytPlayerRef.current?.destroy();
      } catch {
        // ignore
      }
      ytPlayerRef.current = null;
      ytReadyRef.current = false;
      ytCreatingRef.current = false;
      const host = document.getElementById('oxmi-yt-player-host');
      if (host?.parentElement) host.parentElement.removeChild(host);
    };
  }, [playHtmlAudio]);

  useEffect(() => {
    if (sleepTimerRef.current) {
      window.clearTimeout(sleepTimerRef.current);
      sleepTimerRef.current = null;
    }
    if (sleepMode === 'minutes' && sleepEndsAt) {
      const remaining = Math.max(0, sleepEndsAt - Date.now());
      sleepTimerRef.current = window.setTimeout(() => {
        pauseAllEngines();
        setSleepMode('off');
        setSleepEndsAt(null);
      }, remaining);
    }
    return () => {
      if (sleepTimerRef.current) {
        window.clearTimeout(sleepTimerRef.current);
        sleepTimerRef.current = null;
      }
    };
  }, [sleepMode, sleepEndsAt, pauseAllEngines]);

  const playQueue = useCallback(
    (songs: MusicSong[], startIndex: number) => {
      if (songs.length === 0) return;
      const idx = Math.max(0, Math.min(startIndex, songs.length - 1));
      setQueue(songs);
      setCurrentIndex(idx);
      void loadAndPlay(songs[idx]);
    },
    [loadAndPlay]
  );

  const togglePlay = useCallback(() => {
    if (!currentSong) return;
    if (isPlaying) {
      pauseAllEngines();
    } else if (
      playbackSourceRef.current === 'youtube' &&
      desiredYtVideoIdRef.current &&
      ytPlayerRef.current &&
      ytReadyRef.current
    ) {
      shouldPlayRef.current = true;
      const loadedId = ytPlayerRef.current.getVideoData?.()?.video_id;
      if (loadedId && loadedId !== desiredYtVideoIdRef.current) {
        loadSpecificVideoId(ytPlayerRef.current, desiredYtVideoIdRef.current);
      } else {
        ytPlayerRef.current.playVideo();
      }
      setIsPlaying(true);
      startYtPolling();
    } else if (audioRef.current && audioRef.current.src) {
      shouldPlayRef.current = true;
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => void loadAndPlay(currentSong));
    } else {
      void loadAndPlay(currentSong);
    }
  }, [currentSong, isPlaying, pauseAllEngines, loadSpecificVideoId, startYtPolling, loadAndPlay]);

  const seek = useCallback(
    (seconds: number) => {
      const maxD = durationSec || 30;
      const clamped = Math.max(0, Math.min(seconds, maxD));
      setPositionSec(clamped);
      if (playbackSourceRef.current === 'youtube' && ytPlayerRef.current && ytReadyRef.current) {
        ytPlayerRef.current.seekTo(clamped, true);
      } else if (audioRef.current && audioRef.current.src) {
        audioRef.current.currentTime = clamped;
      }
    },
    [durationSec]
  );

  const next = useCallback(() => {
    if (queue.length === 0) return;
    let nextIdx = (currentIndex + 1) % queue.length;
    if (shuffleEnabled && queue.length > 1) {
      while (nextIdx === currentIndex) {
        nextIdx = Math.floor(Math.random() * queue.length);
      }
    }
    setCurrentIndex(nextIdx);
    void loadAndPlay(queue[nextIdx]);
  }, [queue, shuffleEnabled, currentIndex, loadAndPlay]);

  const previous = useCallback(() => {
    if (queue.length === 0) return;
    if (positionSec > 3) {
      seek(0);
      return;
    }
    const prevIdx = (currentIndex - 1 + queue.length) % queue.length;
    setCurrentIndex(prevIdx);
    void loadAndPlay(queue[prevIdx]);
  }, [queue, positionSec, seek, currentIndex, loadAndPlay]);

  const seekToIndex = useCallback(
    (index: number) => {
      if (index < 0 || index >= queue.length) return;
      setCurrentIndex(index);
      void loadAndPlay(queue[index]);
    },
    [queue, loadAndPlay]
  );

  const cycleRepeat = useCallback(() => {
    setRepeatMode((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  }, []);

  const stopAndClear = useCallback(() => {
    resolveSeqRef.current++;
    desiredYtVideoIdRef.current = null;
    ytCandidatesRef.current = [];
    ytCandidateIdxRef.current = 0;
    playbackSourceRef.current = null;
    pauseAllEngines();
    if (audioRef.current) audioRef.current.removeAttribute('src');
    if (ytReadyRef.current) {
      try {
        ytPlayerRef.current?.stopVideo();
      } catch {
        // ignore
      }
    }
    setQueue([]);
    setCurrentIndex(-1);
    setPlaybackSource(null);
    setYoutubeVideoId(null);
    setYtVideoConfirmed(false);
    setPositionSec(0);
    setDurationSec(0);
    setPlayerOpen(false);
    setError(null);
  }, [pauseAllEngines]);

  const isLiked = useCallback(
    (songId: string) => likedSongs.some((s) => s.id === songId),
    [likedSongs]
  );

  const toggleLike = useCallback((song: MusicSong) => {
    setLikedSongs((prev) =>
      prev.some((s) => s.id === song.id)
        ? prev.filter((s) => s.id !== song.id)
        : [song, ...prev]
    );
  }, []);

  const isSaved = useCallback(
    (songId: string) => savedSongs.some((s) => s.song.id === songId),
    [savedSongs]
  );

  const saveSong = useCallback((song: MusicSong) => {
    setSavedSongs((prev) => {
      const filtered = prev.filter((s) => s.song.id !== song.id);
      return [
        { song, savedAt: new Date().toISOString(), fileSizeBytes: Math.round(3.8 * 1024 * 1024) },
        ...filtered,
      ];
    });
  }, []);

  const removeSavedSong = useCallback((songId: string) => {
    setSavedSongs((prev) => prev.filter((s) => s.song.id !== songId));
  }, []);

  const clearSavedSongs = useCallback(() => setSavedSongs([]), []);

  const setSleepTimer = useCallback((mode: SleepTimerMode, minutes = 30) => {
    setSleepMode(mode);
    if (mode === 'minutes') {
      setSleepEndsAt(Date.now() + minutes * 60 * 1000);
    } else {
      setSleepEndsAt(null);
    }
  }, []);

  const updateSettings = useCallback((partial: Partial<MusicSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const getLyricsFor = useCallback(async (song: MusicSong) => {
    const cache = readJson<Record<string, string>>(MUSIC_KEYS.lyricsCache, {});
    if (cache[song.id]) return cache[song.id];
    const lyrics = await fetchLyrics(song);
    if (lyrics) {
      cache[song.id] = lyrics;
      try {
        localStorage.setItem(MUSIC_KEYS.lyricsCache, JSON.stringify(cache));
      } catch {
        // ignore quota
      }
    }
    return lyrics;
  }, []);

  const registerYtSlot = useCallback((reg: YtSlotRegistration | null) => {
    setYtSlotReg(reg);
  }, []);

  return (
    <MusicContext.Provider
      value={{
        queue,
        currentIndex,
        currentSong,
        playbackSource,
        youtubeVideoId,
        isPlaying,
        isBuffering,
        positionSec,
        durationSec,
        shuffleEnabled,
        repeatMode,
        error,
        playerOpen,
        setPlayerOpen,
        registerYtSlot,
        likedSongs,
        recentSongs,
        savedSongs,
        settings,
        sleepMode,
        sleepEndsAt,
        playQueue,
        togglePlay,
        seek,
        next,
        previous,
        seekToIndex,
        setShuffle: setShuffleEnabled,
        cycleRepeat,
        stopAndClear,
        isLiked,
        toggleLike,
        isSaved,
        saveSong,
        removeSavedSong,
        clearSavedSongs,
        setSleepTimer,
        updateSettings,
        getLyricsFor,
      }}
    >
      {children}
    </MusicContext.Provider>
  );
}

export function useMusic(): MusicContextValue {
  const ctx = useContext(MusicContext);
  if (!ctx) throw new Error('useMusic must be used inside MusicProvider');
  return ctx;
}
