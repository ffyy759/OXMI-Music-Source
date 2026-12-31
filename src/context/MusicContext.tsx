import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  EQUALIZER_PRESETS,
  type AudioLabSettings,
  type AudioQuality,
  type DownloadQueueItem,
  type EqualizerPresetId,
  type EqualizerSettings,
  type LyricsAlign,
  type LyricsScale,
  type MusicListeningStats,
  type MusicSong,
  type MusicStartupTab,
  type OfflinePlaylist,
  type OfflineSortOption,
  type PlayerThemeStyle,
  type RepeatMode,
  type SavedSong,
  type SleepTimerMode,
  type StorageBreakdown,
} from '../types/models';
import { createReverbImpulse, triggerHaptic } from '../services/echoAudioLab';
import { fetchLyrics, searchMusicSongs } from '../services/musicApi';
import {
  buildRecommendationQueries,
  exportTasteProfileJson as serializeTasteProfile,
  loadTasteProfile,
  recordTasteSignal,
  resetTasteProfile as clearTasteProfileStorage,
  scoreAndRankSongs,
  type RankedRecommendation,
  type TasteAction,
  type TasteProfile,
} from '../services/recommendationEngine';
import {
  getAudioDownloadProxyUrl,
  resolveDownloadableAudioCandidates,
  resolveFullTrack,
  resolveViaAudius,
  resolveYoutubeTrackCandidates,
  type ResolvedCandidate,
} from '../services/fullTrackResolver';
import {
  cacheArtworkFromUrl,
  clearAllLocalFiles,
  clearArtworkCache as idbClearArtworkCache,
  clearOfflineAudioByCategory,
  clearOfflineLyrics as idbClearLyricsCache,
  clearOrphanedCache,
  deleteLocalFile,
  deleteOfflineAudio,
  enforceArtworkCacheLimit,
  enforceAudioCacheLimit,
  fetchBlobWithProgress,
  getAllAudioMeta,
  getAllLyricsRecords,
  getLocalFile,
  getOfflineArtworkBlob,
  getOfflineAudio,
  getOfflineLyrics,
  getStorageBreakdown,
  isWifiConnection,
  listLocalSongs,
  probeMediaDuration,
  putLocalFile,
  putOfflineAudio,
  putOfflineLyrics,
  touchOfflineAudio,
  updateLocalSongMeta,
  updateLyricsOffset as idbUpdateLyricsOffset,
} from '../services/offlineStore';

const MUSIC_KEYS = {
  saved: 'oxmi_music_saved_v1',
  likes: 'oxmi_music_likes_v1',
  recents: 'oxmi_music_recents_v1',
  lyricsCache: 'oxmi_music_lyrics_v1',
  lyricsOffsets: 'oxmi_music_lyrics_offsets_v1',
  settings: 'oxmi_music_settings_v1',
  downloadQueue: 'oxmi_music_dl_queue_v1',
  playlists: 'oxmi_music_playlists_v1',
  stats: 'oxmi_music_stats_v1',
  equalizer: 'oxmi_music_eq_v1',
  backupSnapshot: 'oxmi_music_backup_snap_v1',
  lastBackupAt: 'oxmi_music_last_backup_v1',
  audioLab: 'oxmi_music_audiolab_v1',
};

export interface MusicSettings {
  audioQuality: AudioQuality;
  autoRadio: boolean;
  sleepMinutes: number;
  wifiOnlyDownload: boolean;
  showLyrics: boolean;
  // Meld offline features
  offlineMode: boolean;
  autoDownloadLiked: boolean;
  autoCachePlayed: boolean;
  autoCacheLyrics: boolean;
  maxSongCacheMb: number; // -1 unlimited
  maxArtworkCacheMb: number; // -1 unlimited
  includeLocalVideos: boolean;
  playbackSpeed: number; // 0.5..2.0
  preservePitch: boolean;
  skipSilence: boolean;
  defaultOfflineSort: OfflineSortOption;
  // Echo Music local utilities & appearance
  quickSeekSeconds: number; // 5 | 10 | 15 | 30
  pauseOnDeviceDisconnect: boolean;
  keepScreenAwake: boolean;
  hapticFeedback: boolean;
  swipeGestures: boolean;
  playerTheme: PlayerThemeStyle;
  lyricsScale: LyricsScale;
  lyricsAlign: LyricsAlign;
  startupTab: MusicStartupTab;
}

const DEFAULT_SETTINGS: MusicSettings = {
  audioQuality: 'auto',
  autoRadio: true,
  sleepMinutes: 30,
  wifiOnlyDownload: false,
  showLyrics: true,
  offlineMode: false,
  autoDownloadLiked: false,
  autoCachePlayed: true,
  autoCacheLyrics: true,
  maxSongCacheMb: 500,
  maxArtworkCacheMb: 100,
  includeLocalVideos: false,
  playbackSpeed: 1,
  preservePitch: true,
  skipSilence: false,
  defaultOfflineSort: 'recent',
  quickSeekSeconds: 10,
  pauseOnDeviceDisconnect: true,
  keepScreenAwake: false,
  hapticFeedback: true,
  swipeGestures: true,
  playerTheme: 'default',
  lyricsScale: 'normal',
  lyricsAlign: 'center',
  startupTab: 'discover',
};

const DEFAULT_EQ: EqualizerSettings = {
  enabled: false,
  preset: 'flat',
  bands: [0, 0, 0, 0, 0],
  preampDb: 0,
  normalizeVolume: false,
};

const DEFAULT_AUDIO_LAB: AudioLabSettings = {
  balance: 0,
  mono: false,
  reverbPreset: 'off',
  reverbMix: 0.28,
  spatial8D: false,
  spatial8DSpeedSec: 8,
  limiterEnabled: true,
  fadeMs: 280,
  sleepFadeOut: true,
};

const DEFAULT_STATS: MusicListeningStats = {
  totalPlays: 0,
  totalSeconds: 0,
  tracks: {},
};

const EMPTY_STORAGE: StorageBreakdown = {
  downloadsCount: 0,
  downloadsBytes: 0,
  cacheCount: 0,
  cacheBytes: 0,
  localCount: 0,
  localBytes: 0,
  artworkCount: 0,
  artworkBytes: 0,
  lyricsCount: 0,
  lyricsBytes: 0,
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export type SaveSongResult =
  | 'queued'
  | 'already_saved'
  | 'already_queued'
  | 'offline'
  | 'wifi_only'
  | 'local';

export type PlaybackSource =
  | 'youtube'
  | 'jiosaavn'
  | 'audius'
  | 'preview'
  | 'offline_download'
  | 'offline_cache'
  | 'local'
  | 'offline'
  | null;

// Minimal YouTube IFrame API typings
interface YTPlayerInstance {
  loadVideoById: (arg: string | { videoId: string; startSeconds?: number }) => void;
  cueVideoById?: (arg: string | { videoId: string; startSeconds?: number }) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  setPlaybackRate?: (rate: number) => void;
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

export interface BackupRestoreResult {
  playlists: number;
  likes: number;
  recents: number;
  lyrics: number;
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

  // Network / Offline state
  isOnline: boolean;
  effectiveOffline: boolean;

  likedSongs: MusicSong[];
  recentSongs: MusicSong[];
  savedSongs: SavedSong[];
  localSongs: MusicSong[];
  playlists: OfflinePlaylist[];
  downloadQueue: DownloadQueueItem[];
  storageBreakdown: StorageBreakdown;
  stats: MusicListeningStats;
  equalizer: EqualizerSettings;
  settings: MusicSettings;
  sleepMode: SleepTimerMode;
  sleepEndsAt: number | null;
  lastBackupAt: number | null;

  playQueue: (songs: MusicSong[], startIndex: number) => void;
  playWithRadio: (song: MusicSong) => void;
  playNext: (song: MusicSong) => void;
  addToQueue: (song: MusicSong) => void;
  togglePlay: () => void;
  seek: (seconds: number) => void;
  next: () => void;
  previous: () => void;
  seekToIndex: (index: number) => void;
  setShuffle: (enabled: boolean) => void;
  cycleRepeat: () => void;
  stopAndClear: () => void;

  // Likes & Offline Downloads Queue
  isLiked: (songId: string) => boolean;
  toggleLike: (song: MusicSong) => void;
  isSaved: (songId: string) => boolean;
  getSavedSong: (songId: string) => SavedSong | undefined;
  saveSong: (song: MusicSong) => SaveSongResult;
  enqueueManyDownloads: (songs: MusicSong[]) => number;
  pauseDownload: (songId: string) => void;
  resumeDownload: (songId: string) => void;
  retryDownload: (songId: string) => void;
  removeFromDownloadQueue: (songId: string) => void;
  pauseAllDownloads: () => void;
  resumeAllDownloads: () => void;
  retryFailedDownloads: () => void;
  clearCompletedDownloads: () => void;
  clearDownloadQueue: () => void;
  removeSavedSong: (songId: string) => void;
  clearSavedSongs: () => Promise<void>;

  // Local device files
  importLocalFiles: (files: FileList | File[]) => Promise<number>;
  updateLocalSong: (
    songId: string,
    patch: Partial<Pick<MusicSong, 'title' | 'artist' | 'album' | 'thumbnailUrl'>>
  ) => Promise<void>;
  removeLocalSong: (songId: string) => Promise<void>;
  clearLocalSongs: () => Promise<void>;

  // Offline Playlists
  createPlaylist: (name: string, description?: string, initialSongs?: MusicSong[]) => OfflinePlaylist;
  renamePlaylist: (id: string, name: string) => void;
  deletePlaylist: (id: string) => void;
  addSongToPlaylist: (playlistId: string, song: MusicSong) => void;
  addSongsToPlaylist: (playlistId: string, songs: MusicSong[]) => number;
  removeSongFromPlaylist: (playlistId: string, songId: string) => void;
  togglePinPlaylist: (id: string) => void;
  downloadPlaylist: (id: string) => number;

  // On-device YouTube/Instagram-style Recommendations
  tasteProfile: TasteProfile;
  forYouSongs: RankedRecommendation[];
  forYouLoading: boolean;
  refreshForYou: (seedSong?: MusicSong | null) => Promise<void>;
  markNotInterested: (song: MusicSong) => void;
  exportTasteProfileJson: () => string;
  resetTasteProfile: () => void;

  // Equalizer & Audio Controls
  setEqualizerEnabled: (enabled: boolean) => void;
  setEqualizerPreset: (preset: EqualizerPresetId) => void;
  setEqualizerBand: (index: number, gainDb: number) => void;
  setEqualizerPreamp: (gainDb: number) => void;
  setNormalizeVolume: (enabled: boolean) => void;
  setPlaybackSpeed: (speed: number) => void;

  // Echo Audio Lab (Real Web Audio DSP) & Troubleshoot
  audioLab: AudioLabSettings;
  updateAudioLab: (partial: Partial<AudioLabSettings>) => void;
  resetAudioLab: () => void;
  resetAudioEngine: () => string;
  clearTempPlaybackCache: () => number;
  verifyOfflineIntegrity: () => Promise<{ healthy: number; repaired: number; totalBytes: number }>;

  // Storage Maintenance
  refreshStorageBreakdown: () => Promise<void>;
  clearAudioCache: () => Promise<void>;
  clearArtworkCache: () => Promise<void>;
  clearLyricsCache: () => Promise<void>;
  clearOrphanedStorage: () => Promise<number>;

  // Lyrics Offline + Offset + Editor
  getLyricsFor: (song: MusicSong, forceOnline?: boolean) => Promise<string | null>;
  saveCustomLyrics: (songId: string, text: string) => Promise<void>;
  getLyricsOffset: (songId: string) => number;
  setLyricsOffset: (songId: string, offsetMs: number) => void;

  // Offline Artwork helper
  getCachedArtworkUrl: (songId: string) => Promise<string | null>;

  // Backup / Restore & Stats
  exportBackupJson: () => Promise<string>;
  importBackupJson: (raw: string, mode: 'merge' | 'replace') => Promise<BackupRestoreResult>;
  saveBackupSnapshot: () => Promise<void>;
  restoreBackupSnapshot: () => Promise<BackupRestoreResult | null>;
  resetStats: () => void;

  setSleepTimer: (mode: SleepTimerMode, minutes?: number) => void;
  setSleepTimerAt: (timestampMs: number) => void;
  updateSettings: (partial: Partial<MusicSettings>) => void;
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

const EQ_FREQS = [60, 230, 910, 3600, 14000];

export function MusicProvider({ children }: { children: React.ReactNode }) {
  // Plain HTML5 audio for non-CORS preview streams (never silenced by Web Audio!)
  const plainAudioRef = useRef<HTMLAudioElement | null>(null);
  // CORS-safe / Blob HTML5 audio routed through 5-band Web Audio EQ + GainNode
  const eqAudioRef = useRef<HTMLAudioElement | null>(null);
  const usingEqAudioRef = useRef(false);
  const eqBrokenRef = useRef(false);
  const activeObjectUrlRef = useRef<string | null>(null);
  const activePlaybackUrlRef = useRef<string | null>(null);

  // Web Audio graph refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const eqFiltersRef = useRef<BiquadFilterNode[]>([]);
  const preampGainRef = useRef<GainNode | null>(null);
  const convolverRef = useRef<ConvolverNode | null>(null);
  const dryGainRef = useRef<GainNode | null>(null);
  const wetGainRef = useRef<GainNode | null>(null);
  const pannerRef = useRef<StereoPannerNode | null>(null);
  const monoGainRef = useRef<GainNode | null>(null);
  const limiterRef = useRef<DynamicsCompressorNode | null>(null);
  const fadeGainRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const silenceSkipTickRef = useRef<number | null>(null);
  const silenceFramesRef = useRef(0);
  const spatialTimerRef = useRef<number | null>(null);
  const spatialPhaseRef = useRef(0);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const sleepFadeIntervalRef = useRef<number | null>(null);
  const lastAudioOutputCountRef = useRef<number | null>(null);

  const ytHostRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const ytReadyRef = useRef(false);
  const ytCreatingRef = useRef(false);
  const ytPollRef = useRef<number | null>(null);
  const sleepTimerRef = useRef<number | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);
  const statsTimerRef = useRef<number | null>(null);

  const resolveSeqRef = useRef(0);
  const handleTrackEndedRef = useRef<() => void>(() => {});
  const currentSongRef = useRef<MusicSong | null>(null);
  const playbackSourceRef = useRef<PlaybackSource>(null);

  const desiredYtVideoIdRef = useRef<string | null>(null);
  const ytCandidatesRef = useRef<ResolvedCandidate[]>([]);
  const ytCandidateIdxRef = useRef(0);
  const failedYtIdsRef = useRef<Set<string>>(new Set());
  const ytBackupSearchedRef = useRef(false);
  const shouldPlayRef = useRef(false);
  const ytMismatchFixCountRef = useRef(0);
  const audioFallbackTriedRef = useRef<Set<string>>(new Set());
  const radioSeedRef = useRef<MusicSong | null>(null);
  const queueRef = useRef<MusicSong[]>([]);
  const currentIndexRef = useRef(0);
  const repeatModeRef = useRef<RepeatMode>('off');
  const shuffleEnabledRef = useRef(false);

  // Download worker refs
  const dlWorkerActiveRef = useRef(false);
  const dlAbortRef = useRef<{ songId: string; controller: AbortController } | null>(null);

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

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
  const [localSongs, setLocalSongs] = useState<MusicSong[]>([]);
  const [playlists, setPlaylists] = useState<OfflinePlaylist[]>(() =>
    readJson(MUSIC_KEYS.playlists, [])
  );
  const [downloadQueue, setDownloadQueue] = useState<DownloadQueueItem[]>(() => {
    const raw = readJson<DownloadQueueItem[]>(MUSIC_KEYS.downloadQueue, []);
    // Reset interrupted running tasks cleanly back to queued on boot
    return raw.map((it) => (it.state === 'running' ? { ...it, state: 'queued' } : it));
  });
  const [storageBreakdown, setStorageBreakdown] = useState<StorageBreakdown>(EMPTY_STORAGE);
  const [stats, setStats] = useState<MusicListeningStats>(() =>
    readJson(MUSIC_KEYS.stats, DEFAULT_STATS)
  );
  const [equalizer, setEqualizer] = useState<EqualizerSettings>(() => ({
    ...DEFAULT_EQ,
    ...readJson<Partial<EqualizerSettings>>(MUSIC_KEYS.equalizer, {}),
  }));
  const [audioLab, setAudioLab] = useState<AudioLabSettings>(() => ({
    ...DEFAULT_AUDIO_LAB,
    ...readJson<Partial<AudioLabSettings>>(MUSIC_KEYS.audioLab, {}),
  }));
  const [lyricsOffsets, setLyricsOffsets] = useState<Record<string, number>>(() =>
    readJson(MUSIC_KEYS.lyricsOffsets, {})
  );
  const [lastBackupAt, setLastBackupAt] = useState<number | null>(() => {
    const v = Number(localStorage.getItem(MUSIC_KEYS.lastBackupAt) || 0);
    return v > 0 ? v : null;
  });

  const [settings, setSettings] = useState<MusicSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...readJson<Partial<MusicSettings>>(MUSIC_KEYS.settings, {}),
  }));
  const [sleepMode, setSleepMode] = useState<SleepTimerMode>('off');
  const [sleepEndsAt, setSleepEndsAt] = useState<number | null>(null);

  const [tasteProfile, setTasteProfile] = useState<TasteProfile>(() => loadTasteProfile());
  const [forYouPool, setForYouPool] = useState<MusicSong[]>([]);
  const [forYouSongs, setForYouSongs] = useState<RankedRecommendation[]>([]);
  const [forYouLoading, setForYouLoading] = useState(false);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const equalizerRef = useRef(equalizer);
  equalizerRef.current = equalizer;
  const audioLabRef = useRef(audioLab);
  audioLabRef.current = audioLab;
  const isOnlineRef = useRef(isOnline);
  isOnlineRef.current = isOnline;
  const dlQueueRef = useRef(downloadQueue);
  dlQueueRef.current = downloadQueue;
  const tasteProfileRef = useRef(tasteProfile);
  tasteProfileRef.current = tasteProfile;
  const forYouSongsRef = useRef(forYouSongs);
  forYouSongsRef.current = forYouSongs;
  const positionSecRef = useRef(positionSec);
  positionSecRef.current = positionSec;
  const durationSecRef = useRef(durationSec);
  durationSecRef.current = durationSec;
  const autoRadioBusyRef = useRef(false);
  const forYouLoadedOnceRef = useRef(false);
  const tryFullAudioFallbackRef = useRef<() => boolean>(() => false);

  const canonicalCoreTitle = useCallback((rawTitle: string): string => {
    const first = rawTitle.split(/\s*(?:\||•|\/\/)\s*/)[0] ?? rawTitle;
    return first
      .toLowerCase()
      .replace(/[\(\[][^\)\]]*[\)\]]/g, ' ')
      .replace(/\b(official|music|video|audio|lyric|lyrics|lyrical|full|song|4k|hd|uhd|mv|film version|unplugged|slowed|reverb|sped up|remix|cover|live|karaoke|8d|new song|latest song)\b/gi, ' ')
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }, []);

  const effectiveOffline = settings.offlineMode || !isOnline;

  const trackTaste = useCallback((song: MusicSong, action: TasteAction) => {
    setTasteProfile((prev) => {
      const next = recordTasteSignal(prev, song, action);
      tasteProfileRef.current = next;
      return next;
    });
  }, []);

  const rebuildForYouRanking = useCallback(
    (pool: MusicSong[], profile: TasteProfile, exclude?: Set<string>) => {
      const excludeIds = new Set<string>(exclude);
      if (currentSongRef.current?.id) excludeIds.add(currentSongRef.current.id);
      const ranked = scoreAndRankSongs(pool, profile, excludeIds, Date.now(), 2).slice(0, 14);
      setForYouSongs(ranked);
      forYouSongsRef.current = ranked;
    },
    []
  );

  // Re-rank existing pool immediately whenever taste changes (e.g., Not interested / Like / Skip)
  useEffect(() => {
    if (forYouPool.length > 0) {
      rebuildForYouRanking(forYouPool, tasteProfile);
    }
  }, [forYouPool, tasteProfile, rebuildForYouRanking]);

  const refreshForYou = useCallback(
    async (seedSong?: MusicSong | null) => {
      if (!isOnlineRef.current || settingsRef.current.offlineMode) {
        // Offline fallback: rank saved, local, liked & recent songs using the local taste file
        const offlinePool: MusicSong[] = [];
        const seen = new Set<string>();
        for (const s of [...likedSongs, ...savedSongs.map((x) => x.song), ...localSongs, ...recentSongs]) {
          if (!seen.has(s.id)) {
            seen.add(s.id);
            offlinePool.push(s);
          }
        }
        setForYouPool(offlinePool);
        rebuildForYouRanking(offlinePool, tasteProfileRef.current);
        return;
      }

      setForYouLoading(true);
      try {
        const queries = buildRecommendationQueries(
          tasteProfileRef.current,
          seedSong ?? currentSongRef.current ?? recentSongs[0] ?? null
        );
        const settled = await Promise.allSettled(queries.map((q) => searchMusicSongs(q, 10)));
        const merged: MusicSong[] = [];
        const seen = new Set<string>();
        for (const res of settled) {
          if (res.status !== 'fulfilled') continue;
          for (const song of res.value) {
            if (!song?.id || seen.has(song.id)) continue;
            seen.add(song.id);
            merged.push(song);
          }
        }
        if (merged.length > 0) {
          setForYouPool(merged);
          rebuildForYouRanking(merged, tasteProfileRef.current);
        } else {
          // Fallback to offline pool if search returns empty
          const fallbackPool = [...likedSongs, ...savedSongs.map((x) => x.song), ...recentSongs];
          if (fallbackPool.length > 0) {
            setForYouPool(fallbackPool);
            rebuildForYouRanking(fallbackPool, tasteProfileRef.current);
          }
        }
      } finally {
        setForYouLoading(false);
      }
    },
    [likedSongs, localSongs, recentSongs, savedSongs, rebuildForYouRanking]
  );

  useEffect(() => {
    if (forYouLoadedOnceRef.current) return;
    forYouLoadedOnceRef.current = true;
    void refreshForYou();
  }, [refreshForYou]);

  const markNotInterested = useCallback(
    (song: MusicSong) => {
      trackTaste(song, 'not_interested');
      setForYouSongs((prev) => prev.filter((item) => item.song.id !== song.id));
    },
    [trackTaste]
  );

  const exportTasteProfileJson = useCallback(
    () => serializeTasteProfile(tasteProfileRef.current),
    []
  );

  const resetTasteProfile = useCallback(() => {
    const empty = clearTasteProfileStorage();
    tasteProfileRef.current = empty;
    setTasteProfile(empty);
    setForYouSongs([]);
    void refreshForYou(null);
  }, [refreshForYou]);
  const effectiveOfflineRef = useRef(effectiveOffline);
  effectiveOfflineRef.current = effectiveOffline;

  const currentSong = currentIndex >= 0 && currentIndex < queue.length ? queue[currentIndex] : null;
  currentSongRef.current = currentSong;

  const getActiveAudio = useCallback((): HTMLAudioElement | null => {
    return usingEqAudioRef.current ? eqAudioRef.current : plainAudioRef.current;
  }, []);

  const revokeObjectUrl = useCallback(() => {
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }
  }, []);

  // Online / Offline event listeners
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Persist states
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
    localStorage.setItem(MUSIC_KEYS.playlists, JSON.stringify(playlists));
  }, [playlists]);

  useEffect(() => {
    localStorage.setItem(MUSIC_KEYS.downloadQueue, JSON.stringify(downloadQueue));
  }, [downloadQueue]);

  useEffect(() => {
    localStorage.setItem(MUSIC_KEYS.stats, JSON.stringify(stats));
  }, [stats]);

  useEffect(() => {
    localStorage.setItem(MUSIC_KEYS.equalizer, JSON.stringify(equalizer));
  }, [equalizer]);

  useEffect(() => {
    localStorage.setItem(MUSIC_KEYS.audioLab, JSON.stringify(audioLab));
  }, [audioLab]);

  useEffect(() => {
    localStorage.setItem(MUSIC_KEYS.lyricsOffsets, JSON.stringify(lyricsOffsets));
  }, [lyricsOffsets]);

  useEffect(() => {
    localStorage.setItem(MUSIC_KEYS.settings, JSON.stringify(settings));
  }, [settings]);

  const refreshStorageBreakdown = useCallback(async () => {
    const b = await getStorageBreakdown();
    setStorageBreakdown(b);
  }, []);

  const updateQueueSync = useCallback(
    (updater: (prev: DownloadQueueItem[]) => DownloadQueueItem[]) => {
      const next = updater(dlQueueRef.current);
      dlQueueRef.current = next;
      setDownloadQueue(next);
    },
    []
  );

  // Load local device files, reconcile real IndexedDB downloads (purge legacy metadata_only fakes), & refresh storage stats on boot
  useEffect(() => {
    void listLocalSongs().then(setLocalSongs);
    void (async () => {
      const metaList = await getAllAudioMeta();
      const realDownloadMap = new Map(
        metaList.filter((m) => m.category === 'download' && m.sizeBytes > 5_000).map((m) => [m.id, m])
      );
      setSavedSongs((prev) => {
        const cleaned: SavedSong[] = [];
        let changed = false;
        for (const item of prev) {
          const real = realDownloadMap.get(item.song.id);
          if (!real) {
            changed = true;
            continue;
          }
          const nextKind = real.kind === 'full_audio' ? 'full_audio' : 'preview_audio';
          if (item.assetKind !== nextKind || !item.hasAudioBlob || item.fileSizeBytes < real.sizeBytes) {
            changed = true;
            cleaned.push({
              ...item,
              assetKind: nextKind,
              hasAudioBlob: true,
              fileSizeBytes: Math.max(item.fileSizeBytes || 0, real.sizeBytes),
            });
          } else {
            cleaned.push(item);
          }
        }
        return changed ? cleaned : prev;
      });
      await refreshStorageBreakdown();
    })();
  }, [refreshStorageBreakdown]);

  // Apply Web Audio EQ filters & preamp whenever equalizer settings change
  const applyEqNodes = useCallback((eq: EqualizerSettings) => {
    const filters = eqFiltersRef.current;
    const preamp = preampGainRef.current;
    if (filters.length === 5) {
      filters.forEach((f, idx) => {
        const val = eq.enabled ? eq.bands[idx] ?? 0 : 0;
        f.gain.value = Math.max(-12, Math.min(12, val));
      });
    }
    if (preamp) {
      const db = eq.enabled ? eq.preampDb : 0;
      const normBoost = eq.normalizeVolume ? 1.5 : 0;
      preamp.gain.value = Math.pow(10, (db + normBoost) / 20);
    }
  }, []);

  const applyAudioLabNodes = useCallback((lab: AudioLabSettings) => {
    const ctx = audioCtxRef.current;
    const convolver = convolverRef.current;
    const dryGain = dryGainRef.current;
    const wetGain = wetGainRef.current;
    const panner = pannerRef.current;
    const monoGain = monoGainRef.current;
    const limiter = limiterRef.current;

    if (ctx && convolver && dryGain && wetGain) {
      if (lab.reverbPreset === 'off' || lab.reverbMix <= 0.005) {
        dryGain.gain.value = 1;
        wetGain.gain.value = 0;
      } else {
        const mix = Math.max(0, Math.min(1, lab.reverbMix));
        const datasetPreset = (convolver as ConvolverNode & { __oxmiPreset?: string }).__oxmiPreset;
        if (datasetPreset !== lab.reverbPreset) {
          convolver.buffer = createReverbImpulse(ctx, lab.reverbPreset);
          (convolver as ConvolverNode & { __oxmiPreset?: string }).__oxmiPreset = lab.reverbPreset;
        }
        dryGain.gain.value = Math.cos(mix * Math.PI * 0.5);
        wetGain.gain.value = Math.sin(mix * Math.PI * 0.5);
      }
    }
    if (panner && !lab.spatial8D) {
      panner.pan.value = Math.max(-1, Math.min(1, lab.balance));
    }
    if (monoGain) {
      monoGain.channelCount = lab.mono ? 1 : 2;
      monoGain.channelCountMode = lab.mono ? 'explicit' : 'max';
    }
    if (limiter) {
      limiter.threshold.value = lab.limiterEnabled ? -6 : 0;
      limiter.ratio.value = lab.limiterEnabled ? 12 : 1;
    }
  }, []);

  const ensureEqAudioGraph = useCallback(() => {
    const audio = eqAudioRef.current;
    if (!audio || audioCtxRef.current) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const source = ctx.createMediaElementSource(audio);
      const preamp = ctx.createGain();
      const filters: BiquadFilterNode[] = EQ_FREQS.map((freq, idx) => {
        const f = ctx.createBiquadFilter();
        f.type = idx === 0 ? 'lowshelf' : idx === 4 ? 'highshelf' : 'peaking';
        f.frequency.value = freq;
        if (f.type === 'peaking') f.Q.value = 1.1;
        f.gain.value = 0;
        return f;
      });

      // Parallel Dry/Wet Stereo Reverb stage
      const dryGain = ctx.createGain();
      const wetGain = ctx.createGain();
      const convolver = ctx.createConvolver();
      dryGain.gain.value = 1;
      wetGain.gain.value = 0;

      // Stereo Balance + Spatial 8D Panner
      const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;

      // Mono Downmix node
      const monoGain = ctx.createGain();

      // Anti-Clip Dynamics Limiter
      const limiter = typeof ctx.createDynamicsCompressor === 'function' ? ctx.createDynamicsCompressor() : null;
      if (limiter) {
        limiter.threshold.value = -6;
        limiter.knee.value = 10;
        limiter.ratio.value = 12;
        limiter.attack.value = 0.005;
        limiter.release.value = 0.16;
      }

      // Smooth Fade-In / Sleep Fade-Out gain
      const fadeGain = ctx.createGain();
      fadeGain.gain.value = 1;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;

      let node: AudioNode = source;
      node.connect(preamp);
      node = preamp;
      for (const f of filters) {
        node.connect(f);
        node = f;
      }

      const mergeGain = ctx.createGain();
      node.connect(dryGain);
      dryGain.connect(mergeGain);
      node.connect(convolver);
      convolver.connect(wetGain);
      wetGain.connect(mergeGain);

      let post: AudioNode = mergeGain;
      if (panner) {
        post.connect(panner);
        post = panner;
      }
      post.connect(monoGain);
      post = monoGain;
      if (limiter) {
        post.connect(limiter);
        post = limiter;
      }
      post.connect(fadeGain);
      fadeGain.connect(analyser);
      analyser.connect(ctx.destination);

      audioCtxRef.current = ctx;
      eqFiltersRef.current = filters;
      preampGainRef.current = preamp;
      convolverRef.current = convolver;
      dryGainRef.current = dryGain;
      wetGainRef.current = wetGain;
      pannerRef.current = panner;
      monoGainRef.current = monoGain;
      limiterRef.current = limiter;
      fadeGainRef.current = fadeGain;
      analyserRef.current = analyser;
      applyEqNodes(equalizerRef.current);
      applyAudioLabNodes(audioLabRef.current);
    } catch {
      // gracefully ignore Web Audio init issues
    }
  }, [applyEqNodes, applyAudioLabNodes]);

  useEffect(() => {
    applyEqNodes(equalizer);
  }, [equalizer, applyEqNodes]);

  useEffect(() => {
    applyAudioLabNodes(audioLab);
  }, [audioLab, applyAudioLabNodes]);

  // Real 8D Spatial Audio LFO panner sweep (only runs while playing + enabled)
  useEffect(() => {
    if (spatialTimerRef.current) {
      window.clearInterval(spatialTimerRef.current);
      spatialTimerRef.current = null;
    }
    if (!audioLab.spatial8D || !isPlaying) {
      if (pannerRef.current && !audioLab.spatial8D) {
        pannerRef.current.pan.value = Math.max(-1, Math.min(1, audioLab.balance));
      }
      return;
    }
    const tickMs = 50;
    spatialTimerRef.current = window.setInterval(() => {
      const panner = pannerRef.current;
      if (!panner) return;
      const periodSec = Math.max(2, Math.min(16, audioLabRef.current.spatial8DSpeedSec || 8));
      spatialPhaseRef.current += ((2 * Math.PI) / periodSec) * (tickMs / 1000);
      const base = Math.max(-0.35, Math.min(0.35, audioLabRef.current.balance));
      panner.pan.value = Math.max(-1, Math.min(1, base + Math.sin(spatialPhaseRef.current) * 0.85));
    }, tickMs);
    return () => {
      if (spatialTimerRef.current) {
        window.clearInterval(spatialTimerRef.current);
        spatialTimerRef.current = null;
      }
    };
  }, [audioLab.spatial8D, audioLab.spatial8DSpeedSec, audioLab.balance, isPlaying]);

  // Real Screen Wake Lock while playing (Echo Music "Keep Screen Awake")
  useEffect(() => {
    const releaseLock = () => {
      if (wakeLockRef.current) {
        void wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
    const requestLock = async () => {
      if (!settings.keepScreenAwake || !isPlaying) {
        releaseLock();
        return;
      }
      try {
        const wl = (navigator as Navigator & {
          wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
        }).wakeLock;
        if (!wl) return;
        if (!wakeLockRef.current) {
          wakeLockRef.current = await wl.request('screen');
        }
      } catch {
        // ignore unsupported or blocked wake lock
      }
    };
    void requestLock();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void requestLock();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      releaseLock();
    };
  }, [settings.keepScreenAwake, isPlaying]);

  // Apply playback speed + preserve pitch across active HTML5 audio & YouTube
  useEffect(() => {
    const applyRate = (el: HTMLAudioElement | null) => {
      if (!el) return;
      el.playbackRate = settings.playbackSpeed;
      const withPitch = el as HTMLAudioElement & {
        preservesPitch?: boolean;
        webkitPreservesPitch?: boolean;
      };
      if ('preservesPitch' in withPitch) withPitch.preservesPitch = settings.preservePitch;
      if ('webkitPreservesPitch' in withPitch) withPitch.webkitPreservesPitch = settings.preservePitch;
    };
    applyRate(plainAudioRef.current);
    applyRate(eqAudioRef.current);
    if (ytReadyRef.current) {
      try {
        ytPlayerRef.current?.setPlaybackRate?.(settings.playbackSpeed);
      } catch {
        // ignore
      }
    }
  }, [settings.playbackSpeed, settings.preservePitch]);

  // Smart Skip Silence loop for EQ-graph audio (local files, downloads, cached & Audius)
  useEffect(() => {
    if (silenceSkipTickRef.current) {
      window.clearInterval(silenceSkipTickRef.current);
      silenceSkipTickRef.current = null;
    }
    if (!settings.skipSilence || !isPlaying) return;

    silenceSkipTickRef.current = window.setInterval(() => {
      if (!usingEqAudioRef.current || !analyserRef.current || !eqAudioRef.current) return;
      if (eqAudioRef.current.paused || eqAudioRef.current.ended) return;
      const buf = new Uint8Array(analyserRef.current.frequencyBinCount);
      analyserRef.current.getByteTimeDomainData(buf);
      let sumSq = 0;
      for (let i = 0; i < buf.length; i++) {
        const v = (buf[i] - 128) / 128;
        sumSq += v * v;
      }
      const rms = Math.sqrt(sumSq / buf.length);
      if (rms < 0.008) {
        silenceFramesRef.current += 1;
        if (silenceFramesRef.current >= 4) {
          eqAudioRef.current.currentTime = Math.min(
            (eqAudioRef.current.duration || 0) - 0.1,
            eqAudioRef.current.currentTime + 0.55
          );
          silenceFramesRef.current = 0;
        }
      } else {
        silenceFramesRef.current = 0;
      }
    }, 180);

    return () => {
      if (silenceSkipTickRef.current) {
        window.clearInterval(silenceSkipTickRef.current);
        silenceSkipTickRef.current = null;
      }
    };
  }, [settings.skipSilence, isPlaying]);

  // Track offline listening stats every 5 seconds while playing
  useEffect(() => {
    if (statsTimerRef.current) {
      window.clearInterval(statsTimerRef.current);
      statsTimerRef.current = null;
    }
    if (!isPlaying || !currentSong) return;

    statsTimerRef.current = window.setInterval(() => {
      const s = currentSongRef.current;
      if (!s) return;
      setStats((prev) => {
        const existing = prev.tracks[s.id];
        return {
          totalPlays: prev.totalPlays,
          totalSeconds: prev.totalSeconds + 5,
          tracks: {
            ...prev.tracks,
            [s.id]: {
              song: s,
              playCount: existing?.playCount ?? 1,
              totalSeconds: (existing?.totalSeconds ?? 0) + 5,
              lastPlayedAt: Date.now(),
            },
          },
        };
      });
    }, 5000);

    return () => {
      if (statsTimerRef.current) {
        window.clearInterval(statsTimerRef.current);
        statsTimerRef.current = null;
      }
    };
  }, [isPlaying, currentSong?.id]);

  // Position YouTube iframe over FullPlayerModal slot purely with CSS
  useEffect(() => {
    const host =
      ytHostRef.current ?? (document.getElementById('oxmi-yt-player-host') as HTMLDivElement | null);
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
    plainAudioRef.current?.pause();
    eqAudioRef.current?.pause();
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

  const addRecentAndStat = useCallback((song: MusicSong) => {
    setRecentSongs((prev) => [song, ...prev.filter((s) => s.id !== song.id)].slice(0, 40));
    setStats((prev) => {
      const existing = prev.tracks[song.id];
      return {
        totalPlays: prev.totalPlays + 1,
        totalSeconds: prev.totalSeconds,
        tracks: {
          ...prev.tracks,
          [song.id]: {
            song,
            playCount: (existing?.playCount ?? 0) + 1,
            totalSeconds: existing?.totalSeconds ?? 0,
            lastPlayedAt: Date.now(),
          },
        },
      };
    });
  }, []);

  const playHtmlAudio = useCallback(
    (
      url: string,
      source: 'jiosaavn' | 'audius' | 'preview' | 'offline_download' | 'offline_cache' | 'local',
      fallbackDuration?: number,
      isObjectUrl = false,
      forcePlain = false
    ) => {
      // Stop the other audio engine & YouTube cleanly
      desiredYtVideoIdRef.current = null;
      ytCandidatesRef.current = [];
      ytCandidateIdxRef.current = 0;
      setYtVideoConfirmed(false);
      setYoutubeVideoId(null);

      if (ytReadyRef.current) {
        try {
          ytPlayerRef.current?.pauseVideo();
          ytPlayerRef.current?.stopVideo();
        } catch {
          // ignore
        }
      }

      const useEqEngine = !forcePlain && !eqBrokenRef.current && source !== 'preview';
      usingEqAudioRef.current = useEqEngine;
      const activeAudio = useEqEngine ? eqAudioRef.current : plainAudioRef.current;
      const inactiveAudio = useEqEngine ? plainAudioRef.current : eqAudioRef.current;

      if (inactiveAudio) {
        inactiveAudio.pause();
        inactiveAudio.removeAttribute('src');
      }

      if (!activeAudio) return;

      activePlaybackUrlRef.current = url;
      if (isObjectUrl) {
        if (activeObjectUrlRef.current && activeObjectUrlRef.current !== url) {
          URL.revokeObjectURL(activeObjectUrlRef.current);
        }
        activeObjectUrlRef.current = url;
      } else {
        revokeObjectUrl();
      }

      if (useEqEngine) {
        ensureEqAudioGraph();
        if (audioCtxRef.current?.state === 'suspended') {
          void audioCtxRef.current.resume().catch(() => {
            eqBrokenRef.current = true;
          });
        }
        activeAudio.crossOrigin = isObjectUrl ? null : 'anonymous';
      } else {
        activeAudio.removeAttribute('crossorigin');
      }

      playbackSourceRef.current = source;
      setPlaybackSource(source);

      stopTimers();
      shouldPlayRef.current = true;
      setDurationSec(fallbackDuration ?? 180);
      setIsBuffering(true);
      activeAudio.src = url;
      activeAudio.playbackRate = settingsRef.current.playbackSpeed;
      const withPitch = activeAudio as HTMLAudioElement & {
        preservesPitch?: boolean;
        webkitPreservesPitch?: boolean;
      };
      if ('preservesPitch' in withPitch) withPitch.preservesPitch = settingsRef.current.preservePitch;
      if ('webkitPreservesPitch' in withPitch) withPitch.webkitPreservesPitch = settingsRef.current.preservePitch;
      activeAudio.load();
      activeAudio
        .play()
        .then(() => {
          if (playbackSourceRef.current !== source) return;
          setIsPlaying(true);
          setIsBuffering(false);
          setError(null);
        })
        .catch(() => {
          if (playbackSourceRef.current !== source) return;
          // If Web Audio EQ element failed on Android WebView, retry transparently on plain <audio>
          if (useEqEngine && plainAudioRef.current) {
            eqBrokenRef.current = true;
            playHtmlAudio(url, source, fallbackDuration, isObjectUrl, true);
            return;
          }
          setIsBuffering(false);
          setIsPlaying(false);
          setError('Tap play again to start audio.');
        });
    },
    [ensureEqAudioGraph, revokeObjectUrl]
  );

  const loadSpecificVideoId = useCallback((player: YTPlayerInstance, videoId: string) => {
    ytMismatchFixCountRef.current = 0;
    setYtVideoConfirmed(false);
    setYoutubeVideoId(videoId);
    setPositionSec(0);
    setIsBuffering(true);
    try {
      player.loadVideoById({ videoId, startSeconds: 0 });
      if (shouldPlayRef.current) player.playVideo();
    } catch {
      // ignore transient errors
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
    const failedNow = desiredYtVideoIdRef.current;
    if (failedNow) {
      failedYtIdsRef.current.add(failedNow);
    }

    // 1) Try next pre-resolved YouTube candidate that hasn't failed yet
    const candidates = ytCandidatesRef.current;
    let nextIdx = ytCandidateIdxRef.current + 1;
    while (nextIdx < candidates.length && failedYtIdsRef.current.has(candidates[nextIdx].videoId)) {
      nextIdx += 1;
    }

    if (nextIdx < candidates.length && ytPlayerRef.current && ytReadyRef.current) {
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

    // 2) Automatically search YouTube for alternate embeddable FULL-LENGTH uploads (audio/lyrics/Topic)
    const s = currentSongRef.current;
    const seqNow = resolveSeqRef.current;
    if (s && !ytBackupSearchedRef.current) {
      ytBackupSearchedRef.current = true;
      setIsBuffering(true);
      void resolveYoutubeTrackCandidates(s, Array.from(failedYtIdsRef.current)).then((alt) => {
        if (seqNow !== resolveSeqRef.current) return;
        const freshCandidates = (alt?.candidates ?? (alt?.videoId ? [{ videoId: alt.videoId, durationSeconds: alt.durationSeconds }] : []))
          .filter((c) => c.videoId && !failedYtIdsRef.current.has(c.videoId));

        if (freshCandidates.length > 0 && ytPlayerRef.current && ytReadyRef.current) {
          ytCandidatesRef.current = freshCandidates;
          ytCandidateIdxRef.current = 0;
          desiredYtVideoIdRef.current = freshCandidates[0].videoId;
          playbackSourceRef.current = 'youtube';
          setPlaybackSource('youtube');
          if (freshCandidates[0].durationSeconds && freshCandidates[0].durationSeconds > 30) {
            setDurationSec(freshCandidates[0].durationSeconds);
          }
          loadSpecificVideoId(ytPlayerRef.current, freshCandidates[0].videoId);
          startYtPolling();
          return;
        }

        // 3) Last-resort full-length Audius (>= 60s) if NO embeddable YouTube upload exists (never JioSaavn, never 30s preview!)
        void resolveViaAudius(s).then((audius) => {
          if (seqNow !== resolveSeqRef.current) return;
          if (audius?.streamUrl) {
            playHtmlAudio(audius.streamUrl, 'audius', audius.durationSeconds ?? s.durationSeconds);
            return;
          }
          setIsBuffering(false);
          setYtVideoConfirmed(false);
          desiredYtVideoIdRef.current = null;
          playbackSourceRef.current = null;
          setPlaybackSource(null);
          setYoutubeVideoId(null);
          setIsPlaying(false);
          setError('No embeddable full YouTube version found for this track.');
        });
      });
      return;
    }

    // 3) Last-resort full-length Audius (>= 60s) if backup YouTube lookup already ran
    setIsBuffering(false);
    setYtVideoConfirmed(false);
    if (s) {
      void resolveViaAudius(s).then((audius) => {
        if (seqNow !== resolveSeqRef.current) return;
        if (audius?.streamUrl) {
          playHtmlAudio(audius.streamUrl, 'audius', audius.durationSeconds ?? s.durationSeconds);
          return;
        }
        desiredYtVideoIdRef.current = null;
        playbackSourceRef.current = null;
        setPlaybackSource(null);
        setYoutubeVideoId(null);
        setIsPlaying(false);
        setError('No embeddable full YouTube version found for this track.');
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

      if (plainAudioRef.current) {
        plainAudioRef.current.pause();
        plainAudioRef.current.removeAttribute('src');
      }
      if (eqAudioRef.current) {
        eqAudioRef.current.pause();
        eqAudioRef.current.removeAttribute('src');
      }
      revokeObjectUrl();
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

      if (
        (seq !== undefined && seq !== resolveSeqRef.current) ||
        desiredYtVideoIdRef.current !== firstId ||
        playbackSourceRef.current !== 'youtube'
      ) {
        return;
      }

      const host = getOrCreateYtHost();
      ytHostRef.current = host;

      if (ytPlayerRef.current && ytReadyRef.current) {
        loadSpecificVideoId(ytPlayerRef.current, firstId);
        startYtPolling();
        return;
      }

      if (ytCreatingRef.current) return;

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
              e.target.setPlaybackRate?.(settingsRef.current.playbackSpeed);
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
              e.target.setPlaybackRate?.(settingsRef.current.playbackSpeed);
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
    [loadSpecificVideoId, revokeObjectUrl, startYtPolling]
  );

  // Background auto-cache helper when streaming direct audio online
  const backgroundCacheAudio = useCallback(
    async (song: MusicSong, streamUrl: string, kind: 'full_audio' | 'preview_audio') => {
      if (!settingsRef.current.autoCachePlayed) return;
      if (settingsRef.current.wifiOnlyDownload && !isWifiConnection()) return;
      const existing = await getOfflineAudio(song.id);
      if (existing) return;
      try {
        const blob = await fetchBlobWithProgress(streamUrl);
        if (blob.size < 10_000 || blob.size > 35 * 1024 * 1024) return;
        await putOfflineAudio({
          id: song.id,
          blob,
          mimeType: blob.type || 'audio/mpeg',
          sizeBytes: blob.size,
          category: 'cache',
          kind,
          title: song.title,
          artist: song.artist,
          savedAt: Date.now(),
          lastPlayedAt: Date.now(),
        });
        await enforceAudioCacheLimit(settingsRef.current.maxSongCacheMb);
        if (song.thumbnailUrl) {
          await cacheArtworkFromUrl(song.id, song.thumbnailUrl);
          await enforceArtworkCacheLimit(settingsRef.current.maxArtworkCacheMb);
        }
        await refreshStorageBreakdown();
      } catch {
        // silent background cache failure
      }
    },
    [refreshStorageBreakdown]
  );

  const loadAndPlay = useCallback(
    async (song: MusicSong) => {
      const seq = ++resolveSeqRef.current;
      pauseAllEngines();
      desiredYtVideoIdRef.current = null;
      ytCandidatesRef.current = [];
      ytCandidateIdxRef.current = 0;
      failedYtIdsRef.current = new Set();
      ytBackupSearchedRef.current = false;
      audioFallbackTriedRef.current = new Set();
      playbackSourceRef.current = null;

      setError(null);
      setPositionSec(0);
      setDurationSec(song.durationSeconds ?? 180);
      setIsBuffering(true);
      setPlaybackSource(null);
      setYoutubeVideoId(null);
      setYtVideoConfirmed(false);
      addRecentAndStat(song);

      // 1) Local device file stored in IndexedDB (100% offline, full EQ + tempo!)
      if (song.isLocal || song.id.startsWith('local_file_')) {
        const rec = await getLocalFile(song.id);
        if (seq !== resolveSeqRef.current) return;
        if (rec?.blob) {
          const url = URL.createObjectURL(rec.blob);
          playHtmlAudio(url, 'local', song.durationSeconds, true);
          return;
        }
        setIsBuffering(false);
        setError('Local file not found on device.');
        return;
      }

      // 2) Explicitly downloaded offline FULL audio blob in IndexedDB (or cached blob only when offline).
      // Online playback always uses FULL YouTube — never hijacked by old JioSaavn or 30s preview caches!
      const offlineRec = await getOfflineAudio(song.id);
      if (seq !== resolveSeqRef.current) return;
      if (offlineRec?.blob) {
        const isExplicitFullDownload = offlineRec.category === 'download' && offlineRec.kind === 'full_audio';
        if (isExplicitFullDownload || effectiveOfflineRef.current) {
          void touchOfflineAudio(song.id);
          const url = URL.createObjectURL(offlineRec.blob);
          playHtmlAudio(
            url,
            offlineRec.category === 'download' ? 'offline_download' : 'offline_cache',
            song.durationSeconds,
            true
          );
          return;
        }
      }

      // 3) Respect Offline Mode / No Internet — never hang trying to reach remote servers
      if (effectiveOfflineRef.current) {
        setIsBuffering(false);
        setPlaybackSource('offline');
        setError('You are offline. Download this song or play from Downloads / Local Files.');
        return;
      }

      // 4) Online FULL-LENGTH resolution (YouTube FULL first -> Audius full last resort — NEVER JioSaavn, NEVER 30s preview!)
      const resolved = await resolveFullTrack(song, settingsRef.current.audioQuality);
      if (seq !== resolveSeqRef.current) return;

      if (resolved.source === 'youtube' && resolved.videoId) {
        audioFallbackTriedRef.current.add('__youtube__');
        const candidates =
          resolved.candidates && resolved.candidates.length > 0
            ? resolved.candidates
            : [{ videoId: resolved.videoId, durationSeconds: resolved.durationSeconds }];
        await ensureYouTubeAndPlay(candidates, resolved.durationSeconds ?? song.durationSeconds, seq);
        if (settingsRef.current.autoCachePlayed && song.thumbnailUrl) {
          void cacheArtworkFromUrl(song.id, song.thumbnailUrl).then(() =>
            enforceArtworkCacheLimit(settingsRef.current.maxArtworkCacheMb)
          );
        }
      } else if (resolved.source === 'audius' && resolved.streamUrl) {
        audioFallbackTriedRef.current.add(resolved.streamUrl);
        playHtmlAudio(
          resolved.streamUrl,
          'audius',
          resolved.durationSeconds ?? song.durationSeconds
        );
        if (settingsRef.current.autoCachePlayed && (resolved.thumbnailUrl || song.thumbnailUrl)) {
          void cacheArtworkFromUrl(song.id, (resolved.thumbnailUrl || song.thumbnailUrl)!).then(() =>
            enforceArtworkCacheLimit(settingsRef.current.maxArtworkCacheMb)
          );
        }
      } else {
        playbackSourceRef.current = 'offline';
        setPlaybackSource('offline');
        setIsBuffering(false);
        setIsPlaying(false);
        setError('Full YouTube audio unavailable for this track right now.');
      }
    },
    [addRecentAndStat, ensureYouTubeAndPlay, pauseAllEngines, playHtmlAudio]
  );

  // Seamless full-audio fallback chain when an active HTML5 stream errors (proxy -> Audius -> YouTube full; never 30s preview!)
  const tryFullAudioFallback = useCallback((): boolean => {
    const song = currentSongRef.current;
    const currentUrl = activePlaybackUrlRef.current;
    const seqNow = resolveSeqRef.current;
    if (!song || effectiveOfflineRef.current) return false;

    const tried = audioFallbackTriedRef.current;

    // 1) Try CORS-safe server proxy for an Audius stream if available
    if (
      playbackSourceRef.current === 'audius' &&
      currentUrl &&
      !currentUrl.startsWith('blob:') &&
      !currentUrl.includes('/api/music/download-proxy')
    ) {
      const proxyUrl = getAudioDownloadProxyUrl(currentUrl);
      if (proxyUrl && !tried.has(proxyUrl)) {
        tried.add(proxyUrl);
        playHtmlAudio(proxyUrl, 'audius', song.durationSeconds);
        return true;
      }
    }

    // 2) Async cascade: YouTube full candidates (never JioSaavn, never 30s preview!)
    if (!tried.has('__youtube__')) {
      void (async () => {
        if (!tried.has('__youtube__')) {
          tried.add('__youtube__');
          const yt = await resolveYoutubeTrackCandidates(song);
          if (seqNow !== resolveSeqRef.current) return;
          if (yt?.videoId) {
            const cands =
              yt.candidates && yt.candidates.length > 0
                ? yt.candidates
                : [{ videoId: yt.videoId, durationSeconds: yt.durationSeconds }];
            await ensureYouTubeAndPlay(cands, yt.durationSeconds ?? song.durationSeconds, seqNow);
            return;
          }
        }
        if (seqNow !== resolveSeqRef.current) return;
        setIsBuffering(false);
        setIsPlaying(false);
        setError('Full YouTube audio unavailable for this track right now.');
      })();
      return true;
    }

    return false;
  }, [ensureYouTubeAndPlay, playHtmlAudio]);

  tryFullAudioFallbackRef.current = tryFullAudioFallback;

  const pickOfflineTasteMatches = useCallback(
    (excludeIds: Set<string>, excludeTitles: Set<string>, count: number): MusicSong[] => {
      const pool: MusicSong[] = [];
      const seen = new Set<string>();
      for (const s of [...savedSongs.map((x) => x.song), ...likedSongs, ...localSongs, ...recentSongs]) {
        if (!s?.id || seen.has(s.id) || excludeIds.has(s.id)) continue;
        const ct = canonicalCoreTitle(s.title);
        if (ct.length >= 3 && excludeTitles.has(ct)) continue;
        seen.add(s.id);
        pool.push(s);
      }
      return scoreAndRankSongs(pool, tasteProfileRef.current, excludeIds, Date.now(), 2)
        .map((r) => r.song)
        .slice(0, count);
    },
    [canonicalCoreTitle, likedSongs, localSongs, recentSongs, savedSongs]
  );

  // Endless taste-matched Auto Radio queue builder (deduplicated by core title, zero covers/karaoke spam!)
  const ensureRadioBuffer = useCallback(
    async (seedSong?: MusicSong | null, autoPlayIfWaiting = false): Promise<MusicSong | null> => {
      if (!settingsRef.current.autoRadio || repeatModeRef.current === 'one') return null;
      if (autoRadioBusyRef.current) return null;

      const seed = seedSong ?? radioSeedRef.current ?? currentSongRef.current ?? queueRef.current[queueRef.current.length - 1] ?? null;
      if (!seed) return null;

      const currentQueue = queueRef.current;
      const excludeIds = new Set(currentQueue.map((s) => s.id));
      const excludeTitles = new Set(
        currentQueue.map((s) => canonicalCoreTitle(s.title)).filter((t) => t.length >= 3)
      );
      if (currentSongRef.current?.id) {
        excludeIds.add(currentSongRef.current.id);
        const curT = canonicalCoreTitle(currentSongRef.current.title);
        if (curT.length >= 3) excludeTitles.add(curT);
      }

      const bannedVariants = ['karaoke', 'ringtone', 'status', 'shorts', '8d', 'nightcore', 'sped up', 'slowed', 'cover', 'mashup', 'jukebox', 'full album', 'reaction'];
      const seedLower = seed.title.toLowerCase();

      const pickUnique = (list: MusicSong[], maxItems: number): MusicSong[] => {
        const picked: MusicSong[] = [];
        for (const s of list) {
          if (!s?.id || excludeIds.has(s.id)) continue;
          const tl = s.title.toLowerCase();
          if (bannedVariants.some((kw) => tl.includes(kw) && !seedLower.includes(kw))) continue;
          const ct = canonicalCoreTitle(s.title);
          if (ct.length >= 3 && excludeTitles.has(ct)) continue;
          excludeIds.add(s.id);
          if (ct.length >= 3) excludeTitles.add(ct);
          picked.push(s);
          if (picked.length >= maxItems) break;
        }
        return picked;
      };

      autoRadioBusyRef.current = true;
      try {
        let added: MusicSong[] = [];

        if (!effectiveOfflineRef.current) {
          const queries = buildRecommendationQueries(tasteProfileRef.current, seed);
          const settled = await Promise.allSettled(queries.slice(0, 3).map((q) => searchMusicSongs(q, 12)));
          const cands: MusicSong[] = [];
          for (const res of settled) {
            if (res.status === 'fulfilled') cands.push(...res.value);
          }

          // Blend cached For You recommendations if needed
          for (const r of forYouSongsRef.current) {
            cands.push(r.song);
          }

          const ranked = scoreAndRankSongs(cands, tasteProfileRef.current, excludeIds, Date.now(), 2).map(
            (r) => r.song
          );
          added = pickUnique(ranked, 6);
        }

        // Offline / empty search fallback: pull taste-ranked saved/liked/local songs
        if (added.length === 0) {
          added = pickOfflineTasteMatches(excludeIds, excludeTitles, 5);
        }

        if (added.length > 0) {
          const startIdx = queueRef.current.length;
          const nextQueue = [...queueRef.current, ...added];
          queueRef.current = nextQueue;
          setQueue(nextQueue);
          if (autoPlayIfWaiting) {
            currentIndexRef.current = startIdx;
            setCurrentIndex(startIdx);
            void loadAndPlay(added[0]);
          }
          return added[0];
        }
        return null;
      } finally {
        autoRadioBusyRef.current = false;
      }
    },
    [canonicalCoreTitle, loadAndPlay, pickOfflineTasteMatches]
  );

  // Sync refs so async callbacks always read fresh state
  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);
  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);
  useEffect(() => {
    repeatModeRef.current = repeatMode;
  }, [repeatMode]);
  useEffect(() => {
    shuffleEnabledRef.current = shuffleEnabled;
  }, [shuffleEnabled]);

  // Proactively replenish upcoming taste-matched tracks whenever near the end of the queue
  useEffect(() => {
    if (!settings.autoRadio || repeatMode === 'one' || !currentSong) return;
    if (queue.length > 0 && currentIndex >= queue.length - 2) {
      void ensureRadioBuffer(radioSeedRef.current ?? currentSong, false);
    }
  }, [currentIndex, currentSong, ensureRadioBuffer, queue.length, repeatMode, settings.autoRadio]);

  const handleTrackEnded = useCallback(() => {
    const endingSong = currentSongRef.current;
    if (endingSong) {
      trackTaste(endingSong, repeatModeRef.current === 'one' ? 'replay' : 'complete');
    }
    if (sleepMode === 'endOfTrack') {
      pauseAllEngines();
      setSleepMode('off');
      setSleepEndsAt(null);
      return;
    }
    if (repeatModeRef.current === 'one' && endingSong) {
      if (playbackSourceRef.current === 'youtube' && ytPlayerRef.current && ytReadyRef.current) {
        shouldPlayRef.current = true;
        ytPlayerRef.current.seekTo(0, true);
        ytPlayerRef.current.playVideo();
      } else {
        void loadAndPlay(endingSong);
      }
      return;
    }
    const q = queueRef.current;
    const idx = currentIndexRef.current;
    if (q.length === 0) return;

    if (shuffleEnabledRef.current && q.length > 1) {
      let nextIdx = idx;
      while (nextIdx === idx) {
        nextIdx = Math.floor(Math.random() * q.length);
      }
      currentIndexRef.current = nextIdx;
      setCurrentIndex(nextIdx);
      void loadAndPlay(q[nextIdx]);
      return;
    }

    if (idx < q.length - 1) {
      const nextIdx = idx + 1;
      currentIndexRef.current = nextIdx;
      setCurrentIndex(nextIdx);
      void loadAndPlay(q[nextIdx]);
      if (nextIdx >= q.length - 2 && settingsRef.current.autoRadio) {
        void ensureRadioBuffer(radioSeedRef.current ?? q[nextIdx], false);
      }
    } else if (repeatModeRef.current === 'all') {
      currentIndexRef.current = 0;
      setCurrentIndex(0);
      void loadAndPlay(q[0]);
    } else if (settingsRef.current.autoRadio) {
      // Auto Radio: seamlessly fetch & play the next taste-matched song!
      void ensureRadioBuffer(radioSeedRef.current ?? endingSong, true).then((picked) => {
        if (!picked) {
          pauseAllEngines();
        }
      });
    } else {
      pauseAllEngines();
    }
  }, [ensureRadioBuffer, loadAndPlay, pauseAllEngines, sleepMode, trackTaste]);

  useEffect(() => {
    handleTrackEndedRef.current = handleTrackEnded;
  }, [handleTrackEnded]);

  // Initialize both HTML5 audio elements (EQ-safe + non-CORS fallback)
  useEffect(() => {
    const plain = new Audio();
    plain.preload = 'metadata';
    plainAudioRef.current = plain;

    const eqEl = new Audio();
    eqEl.preload = 'metadata';
    eqAudioRef.current = eqEl;

    const wireEvents = (el: HTMLAudioElement, isEqEl: boolean) => {
      const isActive = () =>
        playbackSourceRef.current !== 'youtube' && usingEqAudioRef.current === isEqEl;

      const onTimeUpdate = () => {
        if (isActive()) setPositionSec(el.currentTime || 0);
      };
      const onLoadedMeta = () => {
        if (isActive() && Number.isFinite(el.duration) && el.duration > 0) {
          setDurationSec(el.duration);
        }
      };
      const onWaiting = () => {
        if (isActive()) setIsBuffering(true);
      };
      const onPlaying = () => {
        if (isActive()) {
          setIsBuffering(false);
          setIsPlaying(true);
        }
      };
      const onPause = () => {
        if (isActive()) setIsPlaying(false);
      };
      const onError = () => {
        if (!isActive()) return;
        // Transparent fallback from Web Audio EQ element to plain <audio> on Android WebView
        if (isEqEl && activePlaybackUrlRef.current && plainAudioRef.current && playbackSourceRef.current) {
          eqBrokenRef.current = true;
          const srcNow = playbackSourceRef.current;
          if (srcNow !== 'youtube' && srcNow !== 'offline') {
            playHtmlAudio(
              activePlaybackUrlRef.current,
              srcNow,
              currentSongRef.current?.durationSeconds,
              Boolean(activeObjectUrlRef.current),
              true
            );
            return;
          }
        }
        if ((playbackSourceRef.current === 'audius' || playbackSourceRef.current === 'jiosaavn') && tryFullAudioFallbackRef.current()) {
          return;
        }
        if (playbackSourceRef.current !== null) {
          setIsBuffering(false);
          setIsPlaying(false);
          setError('Could not load full audio stream for this track.');
        }
      };
      const onEnded = () => {
        if (isActive() && playbackSourceRef.current !== null) {
          handleTrackEndedRef.current();
        }
      };

      el.addEventListener('timeupdate', onTimeUpdate);
      el.addEventListener('loadedmetadata', onLoadedMeta);
      el.addEventListener('waiting', onWaiting);
      el.addEventListener('playing', onPlaying);
      el.addEventListener('pause', onPause);
      el.addEventListener('error', onError);
      el.addEventListener('ended', onEnded);

      return () => {
        el.removeEventListener('timeupdate', onTimeUpdate);
        el.removeEventListener('loadedmetadata', onLoadedMeta);
        el.removeEventListener('waiting', onWaiting);
        el.removeEventListener('playing', onPlaying);
        el.removeEventListener('pause', onPause);
        el.removeEventListener('error', onError);
        el.removeEventListener('ended', onEnded);
      };
    };

    const unwirePlain = wireEvents(plain, false);
    const unwireEq = wireEvents(eqEl, true);

    return () => {
      stopTimers();
      plain.pause();
      eqEl.pause();
      unwirePlain();
      unwireEq();
      revokeObjectUrl();
      try {
        ytPlayerRef.current?.destroy();
      } catch {
        // ignore
      }
      ytPlayerRef.current = null;
      ytReadyRef.current = false;
      ytCreatingRef.current = false;
      try {
        void audioCtxRef.current?.close();
      } catch {
        // ignore
      }
      audioCtxRef.current = null;
      const host = document.getElementById('oxmi-yt-player-host');
      if (host?.parentElement) host.parentElement.removeChild(host);
    };
  }, [playHtmlAudio, revokeObjectUrl]);

  // Sleep timer with optional gentle 10-second Fade-Out (Echo Music Sleep Fade-Out)
  useEffect(() => {
    if (sleepTimerRef.current) {
      window.clearTimeout(sleepTimerRef.current);
      sleepTimerRef.current = null;
    }
    if (sleepFadeIntervalRef.current) {
      window.clearInterval(sleepFadeIntervalRef.current);
      sleepFadeIntervalRef.current = null;
    }
    if (sleepMode === 'minutes' && sleepEndsAt) {
      const remaining = Math.max(0, sleepEndsAt - Date.now());
      const restoreVol = () => {
        if (fadeGainRef.current && audioCtxRef.current) {
          fadeGainRef.current.gain.setValueAtTime(1, audioCtxRef.current.currentTime);
        }
        if (plainAudioRef.current) plainAudioRef.current.volume = 1;
        if (eqAudioRef.current) eqAudioRef.current.volume = 1;
      };
      if (audioLab.sleepFadeOut && remaining > 2000) {
        const fadeWindowMs = Math.min(10000, remaining);
        sleepFadeIntervalRef.current = window.setInterval(() => {
          const left = sleepEndsAt - Date.now();
          if (left <= fadeWindowMs && left > 0) {
            const ratio = Math.max(0.05, left / fadeWindowMs);
            if (fadeGainRef.current && audioCtxRef.current) {
              fadeGainRef.current.gain.setTargetAtTime(ratio, audioCtxRef.current.currentTime, 0.08);
            } else if (plainAudioRef.current) {
              plainAudioRef.current.volume = ratio;
            }
          }
        }, 250);
      }
      sleepTimerRef.current = window.setTimeout(() => {
        if (sleepFadeIntervalRef.current) {
          window.clearInterval(sleepFadeIntervalRef.current);
          sleepFadeIntervalRef.current = null;
        }
        pauseAllEngines();
        restoreVol();
        setSleepMode('off');
        setSleepEndsAt(null);
      }, remaining);
    }
    return () => {
      if (sleepTimerRef.current) {
        window.clearTimeout(sleepTimerRef.current);
        sleepTimerRef.current = null;
      }
      if (sleepFadeIntervalRef.current) {
        window.clearInterval(sleepFadeIntervalRef.current);
        sleepFadeIntervalRef.current = null;
      }
    };
  }, [sleepMode, sleepEndsAt, pauseAllEngines, audioLab.sleepFadeOut]);

  // Real Headphone / Audio Output Disconnect Auto-Pause (Echo Music utility)
  useEffect(() => {
    const md = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined;
    if (!md || typeof md.enumerateDevices !== 'function' || typeof md.addEventListener !== 'function') {
      return;
    }
    const checkDevices = async (isChangeEvent: boolean) => {
      try {
        const devices = await md.enumerateDevices();
        const outCount = devices.filter((d) => d.kind === 'audiooutput').length;
        const prev = lastAudioOutputCountRef.current;
        lastAudioOutputCountRef.current = outCount;
        if (isChangeEvent && prev !== null && outCount < prev && settingsRef.current.pauseOnDeviceDisconnect) {
          if (shouldPlayRef.current) {
            pauseAllEngines();
          }
        }
      } catch {
        // ignore permission/browser errors
      }
    };
    void checkDevices(false);
    const onChange = () => void checkDevices(true);
    md.addEventListener('devicechange', onChange);
    return () => {
      md.removeEventListener('devicechange', onChange);
    };
  }, [pauseAllEngines]);

  // Real Offline Download Worker (JioSaavn full AAC/MP4 -> Audius -> Proxy -> optional 30s preview)
  // NEVER saves fake metadata_only entries as completed downloads!
  const runDownloadWorker = useCallback(async () => {
    if (dlWorkerActiveRef.current) return;
    dlWorkerActiveRef.current = true;

    try {
      while (true) {
        if (!isOnlineRef.current) break;
        if (settingsRef.current.wifiOnlyDownload && !isWifiConnection()) {
          break;
        }

        const nextItem = dlQueueRef.current.find((i) => i.state === 'queued');
        if (!nextItem) break;

        const song = nextItem.song;
        const controller = new AbortController();
        dlAbortRef.current = { songId: song.id, controller };

        updateQueueSync((prev) =>
          prev.map((it) =>
            it.song.id === song.id
              ? { ...it, state: 'running', progress: 4, error: undefined, updatedAt: Date.now() }
              : it
          )
        );

        try {
          let audioBlob: Blob | null = null;
          let assetKind: 'full_audio' | 'preview_audio' = 'full_audio';
          let audioSource: 'jiosaavn' | 'audius' | 'preview' = 'audius';
          let resolvedThumb: string | undefined;
          let resolvedDuration: number | undefined;

          const streamCandidates = await resolveDownloadableAudioCandidates(
            song,
            settingsRef.current.audioQuality
          );
          if (controller.signal.aborted) throw new Error('PAUSED');

          for (const cand of streamCandidates) {
            if (controller.signal.aborted) throw new Error('PAUSED');
            const urlsToTry: string[] = [cand.streamUrl];
            const proxyUrl = getAudioDownloadProxyUrl(cand.streamUrl);
            if (proxyUrl && proxyUrl !== cand.streamUrl) {
              urlsToTry.push(proxyUrl);
            }

            const minBytes = cand.source === 'preview' ? 8_000 : 15_000;

            for (const url of urlsToTry) {
              try {
                const downloaded = await fetchBlobWithProgress(
                  url,
                  (pct, loaded, total) => {
                    updateQueueSync((prev) =>
                      prev.map((it) =>
                        it.song.id === song.id && it.state === 'running'
                          ? {
                              ...it,
                              progress: Math.max(6, Math.min(94, pct)),
                              downloadedBytes: loaded,
                              totalBytes: total,
                            }
                          : it
                      )
                    );
                  },
                  controller.signal,
                  cand.mimeType || 'audio/mp4'
                );
                if (downloaded.size >= minBytes) {
                  audioBlob = downloaded;
                  assetKind = cand.source === 'preview' ? 'preview_audio' : 'full_audio';
                  audioSource = cand.source;
                  resolvedThumb = cand.thumbnailUrl;
                  resolvedDuration = cand.durationSeconds;
                  break;
                }
              } catch (err) {
                if (controller.signal.aborted) throw err;
                // try proxy or next candidate
              }
            }
            if (audioBlob) break;
          }

          if (controller.signal.aborted) throw new Error('PAUSED');

          // STRICT: never mark a song as downloaded without real playable audio bytes!
          if (!audioBlob) {
            throw new Error('Could not find downloadable audio for this track');
          }

          const finalSong: MusicSong = {
            ...song,
            thumbnailUrl: song.thumbnailUrl || resolvedThumb,
            durationSeconds: song.durationSeconds || resolvedDuration,
          };

          await putOfflineAudio({
            id: finalSong.id,
            blob: audioBlob,
            mimeType: audioBlob.type || (audioSource === 'audius' ? 'audio/mpeg' : 'audio/mp4'),
            sizeBytes: audioBlob.size,
            category: 'download',
            kind: assetKind,
            title: finalSong.title,
            artist: finalSong.artist,
            savedAt: Date.now(),
            lastPlayedAt: Date.now(),
          });

          let totalSavedBytes = audioBlob.size;

          // Cache cover artwork offline
          let artBytes = 0;
          const artTarget = finalSong.thumbnailUrl || resolvedThumb;
          if (artTarget) {
            artBytes = await cacheArtworkFromUrl(finalSong.id, artTarget);
            totalSavedBytes += artBytes;
          }

          // Cache synced lyrics offline (best effort)
          let hasLyrics = false;
          try {
            const existingLyr = await getOfflineLyrics(finalSong.id);
            if (existingLyr?.text) {
              hasLyrics = true;
              totalSavedBytes += existingLyr.sizeBytes || 0;
            } else {
              const lyr = await fetchLyrics(finalSong);
              if (lyr) {
                await putOfflineLyrics(finalSong.id, lyr, 0, false);
                hasLyrics = true;
                totalSavedBytes += new Blob([lyr]).size;
              }
            }
          } catch {
            // non-fatal
          }

          if (controller.signal.aborted) throw new Error('PAUSED');

          const savedRecord: SavedSong = {
            song: finalSong,
            savedAt: new Date().toISOString(),
            fileSizeBytes: totalSavedBytes,
            assetKind,
            hasAudioBlob: true,
            hasArtworkBlob: artBytes > 0,
            hasLyrics,
            audioSource,
            lastPlayedAt: Date.now(),
          };

          setSavedSongs((prev) => [savedRecord, ...prev.filter((s) => s.song.id !== finalSong.id)]);
          trackTaste(finalSong, 'download');
          updateQueueSync((prev) =>
            prev.map((it) =>
              it.song.id === finalSong.id
                ? {
                    ...it,
                    song: finalSong,
                    state: 'completed',
                    progress: 100,
                    downloadedBytes: totalSavedBytes,
                    totalBytes: totalSavedBytes,
                    updatedAt: Date.now(),
                  }
                : it
            )
          );
          await refreshStorageBreakdown();
        } catch (err) {
          if (!controller.signal.aborted) {
            const msg = err instanceof Error ? err.message : 'Download failed';
            updateQueueSync((prev) =>
              prev.map((it) =>
                it.song.id === song.id
                  ? {
                      ...it,
                      state: 'failed',
                      error: msg,
                      attempts: it.attempts + 1,
                      updatedAt: Date.now(),
                    }
                  : it
              )
            );
          }
        } finally {
          if (dlAbortRef.current?.songId === song.id) {
            dlAbortRef.current = null;
          }
        }
      }
    } finally {
      dlWorkerActiveRef.current = false;
    }
  }, [refreshStorageBreakdown, updateQueueSync]);

  // Kick download worker when queue / connectivity / wifi rule changes
  useEffect(() => {
    const hasQueued = downloadQueue.some((i) => i.state === 'queued');
    if (hasQueued && isOnline && (!settings.wifiOnlyDownload || isWifiConnection())) {
      void runDownloadWorker();
    }
  }, [downloadQueue, isOnline, settings.wifiOnlyDownload, runDownloadWorker]);

  // Playback Queue Controls
  const playQueue = useCallback(
    (songs: MusicSong[], startIndex: number) => {
      if (songs.length === 0) return;
      const idx = Math.max(0, Math.min(startIndex, songs.length - 1));
      radioSeedRef.current = songs[idx];
      queueRef.current = songs;
      currentIndexRef.current = idx;
      setQueue(songs);
      setCurrentIndex(idx);
      void loadAndPlay(songs[idx]);
      if (songs.length <= 2 && settingsRef.current.autoRadio) {
        void ensureRadioBuffer(songs[idx], false);
      }
    },
    [ensureRadioBuffer, loadAndPlay]
  );

  // Start a smart Auto Radio session from a single chosen song (ideal for Search results!)
  // Plays the clicked song immediately, then fills the queue with unique taste-matched full-length songs.
  const playWithRadio = useCallback(
    (song: MusicSong) => {
      radioSeedRef.current = song;
      queueRef.current = [song];
      currentIndexRef.current = 0;
      setQueue([song]);
      setCurrentIndex(0);
      void loadAndPlay(song);
      if (settingsRef.current.autoRadio) {
        void ensureRadioBuffer(song, false);
      }
    },
    [ensureRadioBuffer, loadAndPlay]
  );

  const playNext = useCallback(
    (song: MusicSong) => {
      setQueue((prev) => {
        if (prev.length === 0) {
          setCurrentIndex(0);
          void loadAndPlay(song);
          return [song];
        }
        const copy = [...prev];
        copy.splice(Math.max(0, currentIndex + 1), 0, song);
        return copy;
      });
    },
    [currentIndex, loadAndPlay]
  );

  const addToQueue = useCallback(
    (song: MusicSong) => {
      setQueue((prev) => {
        if (prev.length === 0) {
          setCurrentIndex(0);
          void loadAndPlay(song);
          return [song];
        }
        return [...prev, song];
      });
    },
    [loadAndPlay]
  );

  const togglePlay = useCallback(() => {
    if (!currentSong) return;
    triggerHaptic(10, settingsRef.current.hapticFeedback);
    if (isPlaying) {
      const fadeMs = audioLabRef.current.fadeMs;
      if (usingEqAudioRef.current && fadeGainRef.current && audioCtxRef.current && fadeMs >= 60) {
        const ctx = audioCtxRef.current;
        const now = ctx.currentTime;
        const dur = Math.min(1.5, fadeMs / 1000);
        fadeGainRef.current.gain.cancelScheduledValues(now);
        fadeGainRef.current.gain.setValueAtTime(fadeGainRef.current.gain.value, now);
        fadeGainRef.current.gain.linearRampToValueAtTime(0.001, now + dur);
        shouldPlayRef.current = false;
        window.setTimeout(() => {
          if (!shouldPlayRef.current) {
            pauseAllEngines();
            if (fadeGainRef.current && audioCtxRef.current) {
              fadeGainRef.current.gain.setValueAtTime(1, audioCtxRef.current.currentTime);
            }
          }
        }, Math.round(dur * 1000));
        return;
      }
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
    } else {
      const audio = getActiveAudio();
      if (audio && audio.src) {
        shouldPlayRef.current = true;
        if (usingEqAudioRef.current && audioCtxRef.current?.state === 'suspended') {
          void audioCtxRef.current.resume().catch(() => {
            eqBrokenRef.current = true;
          });
        }
        const fadeMs = audioLabRef.current.fadeMs;
        if (usingEqAudioRef.current && fadeGainRef.current && audioCtxRef.current && fadeMs >= 60) {
          const ctx = audioCtxRef.current;
          const now = ctx.currentTime;
          fadeGainRef.current.gain.cancelScheduledValues(now);
          fadeGainRef.current.gain.setValueAtTime(0.001, now);
          fadeGainRef.current.gain.linearRampToValueAtTime(1, now + Math.min(1.5, fadeMs / 1000));
        }
        audio
          .play()
          .then(() => {
            setIsPlaying(true);
            setError(null);
          })
          .catch(() => {
            if (usingEqAudioRef.current && activePlaybackUrlRef.current && playbackSourceRef.current && playbackSourceRef.current !== 'youtube' && playbackSourceRef.current !== 'offline') {
              eqBrokenRef.current = true;
              playHtmlAudio(
                activePlaybackUrlRef.current,
                playbackSourceRef.current,
                currentSong.durationSeconds,
                Boolean(activeObjectUrlRef.current),
                true
              );
            } else {
              void loadAndPlay(currentSong);
            }
          });
      } else {
        void loadAndPlay(currentSong);
      }
    }
  }, [currentSong, isPlaying, pauseAllEngines, loadSpecificVideoId, startYtPolling, getActiveAudio, loadAndPlay, playHtmlAudio]);

  const seek = useCallback(
    (seconds: number) => {
      const maxD = durationSec || 30;
      const clamped = Math.max(0, Math.min(seconds, maxD));
      setPositionSec(clamped);
      if (playbackSourceRef.current === 'youtube' && ytPlayerRef.current && ytReadyRef.current) {
        ytPlayerRef.current.seekTo(clamped, true);
      } else {
        const audio = getActiveAudio();
        if (audio && audio.src) audio.currentTime = clamped;
      }
    },
    [durationSec, getActiveAudio]
  );

  const next = useCallback(() => {
    const q = queueRef.current;
    if (q.length === 0) return;
    const leavingSong = currentSongRef.current;
    if (leavingSong) {
      const pos = positionSecRef.current;
      const dur = durationSecRef.current || leavingSong.durationSeconds || 0;
      const ratio = dur > 0 ? pos / dur : 0;
      if (pos >= 1 && pos < 20 && (dur <= 0 || ratio < 0.2)) {
        trackTaste(leavingSong, 'skip_fast');
      } else if (pos >= 45 || (dur > 30 && ratio >= 0.5)) {
        trackTaste(leavingSong, 'play_long');
      }
    }
    const idx = currentIndexRef.current;
    if (shuffleEnabledRef.current && q.length > 1) {
      let nextIdx = idx;
      while (nextIdx === idx) {
        nextIdx = Math.floor(Math.random() * q.length);
      }
      currentIndexRef.current = nextIdx;
      setCurrentIndex(nextIdx);
      void loadAndPlay(q[nextIdx]);
      return;
    }
    if (idx < q.length - 1) {
      const nextIdx = idx + 1;
      currentIndexRef.current = nextIdx;
      setCurrentIndex(nextIdx);
      void loadAndPlay(q[nextIdx]);
      if (nextIdx >= q.length - 2 && settingsRef.current.autoRadio) {
        void ensureRadioBuffer(radioSeedRef.current ?? q[nextIdx], false);
      }
      return;
    }
    if (repeatModeRef.current === 'all') {
      currentIndexRef.current = 0;
      setCurrentIndex(0);
      void loadAndPlay(q[0]);
      return;
    }
    if (settingsRef.current.autoRadio) {
      void ensureRadioBuffer(radioSeedRef.current ?? leavingSong, true);
      return;
    }
    currentIndexRef.current = 0;
    setCurrentIndex(0);
    void loadAndPlay(q[0]);
  }, [ensureRadioBuffer, loadAndPlay, trackTaste]);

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
    plainAudioRef.current?.removeAttribute('src');
    eqAudioRef.current?.removeAttribute('src');
    activePlaybackUrlRef.current = null;
    revokeObjectUrl();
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
  }, [pauseAllEngines, revokeObjectUrl]);

  // Downloads & Queue API
  const isSaved = useCallback(
    (songId: string) => savedSongs.some((s) => s.song.id === songId),
    [savedSongs]
  );

  const getSavedSong = useCallback(
    (songId: string) => savedSongs.find((s) => s.song.id === songId),
    [savedSongs]
  );

  const saveSong = useCallback(
    (song: MusicSong): SaveSongResult => {
      if (song.isLocal) return 'local';
      if (savedSongs.some((s) => s.song.id === song.id)) return 'already_saved';
      const existing = dlQueueRef.current.find((it) => it.song.id === song.id);
      if (existing && (existing.state === 'queued' || existing.state === 'running')) {
        return 'already_queued';
      }
      const now = Date.now();
      const nextItem: DownloadQueueItem = {
        song,
        state: 'queued',
        progress: 0,
        downloadedBytes: 0,
        totalBytes: 0,
        enqueuedAt: now,
        updatedAt: now,
        attempts: existing?.attempts ?? 0,
      };
      updateQueueSync((prev) => [nextItem, ...prev.filter((it) => it.song.id !== song.id)]);
      if (!isOnlineRef.current) return 'offline';
      if (settingsRef.current.wifiOnlyDownload && !isWifiConnection()) return 'wifi_only';
      return 'queued';
    },
    [savedSongs, updateQueueSync]
  );

  const enqueueManyDownloads = useCallback(
    (songs: MusicSong[]): number => {
      const eligible = songs.filter(
        (s) => !s.isLocal && !savedSongs.some((sv) => sv.song.id === s.id)
      );
      if (eligible.length === 0) return 0;
      const now = Date.now();
      let added = 0;
      updateQueueSync((prev) => {
        const existingIds = new Set(
          prev
            .filter((i) => i.state === 'queued' || i.state === 'running' || i.state === 'paused')
            .map((i) => i.song.id)
        );
        const newItems: DownloadQueueItem[] = [];
        for (const s of eligible) {
          if (existingIds.has(s.id)) continue;
          existingIds.add(s.id);
          added += 1;
          newItems.push({
            song: s,
            state: 'queued',
            progress: 0,
            downloadedBytes: 0,
            totalBytes: 0,
            enqueuedAt: now,
            updatedAt: now,
            attempts: 0,
          });
        }
        return [...prev, ...newItems];
      });
      return added;
    },
    [savedSongs, updateQueueSync]
  );

  const pauseDownload = useCallback(
    (songId: string) => {
      if (dlAbortRef.current?.songId === songId) {
        dlAbortRef.current.controller.abort();
      }
      updateQueueSync((prev) =>
        prev.map((it) =>
          it.song.id === songId && (it.state === 'queued' || it.state === 'running')
            ? { ...it, state: 'paused', updatedAt: Date.now() }
            : it
        )
      );
    },
    [updateQueueSync]
  );

  const resumeDownload = useCallback(
    (songId: string) => {
      updateQueueSync((prev) =>
        prev.map((it) =>
          it.song.id === songId && (it.state === 'paused' || it.state === 'failed')
            ? { ...it, state: 'queued', error: undefined, updatedAt: Date.now() }
            : it
        )
      );
    },
    [updateQueueSync]
  );

  const retryDownload = useCallback(
    (songId: string) => {
      updateQueueSync((prev) =>
        prev.map((it) =>
          it.song.id === songId
            ? { ...it, state: 'queued', progress: 0, error: undefined, updatedAt: Date.now() }
            : it
        )
      );
    },
    [updateQueueSync]
  );

  const removeFromDownloadQueue = useCallback(
    (songId: string) => {
      if (dlAbortRef.current?.songId === songId) {
        dlAbortRef.current.controller.abort();
      }
      updateQueueSync((prev) => prev.filter((it) => it.song.id !== songId));
    },
    [updateQueueSync]
  );

  const pauseAllDownloads = useCallback(() => {
    if (dlAbortRef.current) dlAbortRef.current.controller.abort();
    updateQueueSync((prev) =>
      prev.map((it) =>
        it.state === 'queued' || it.state === 'running'
          ? { ...it, state: 'paused', updatedAt: Date.now() }
          : it
      )
    );
  }, [updateQueueSync]);

  const resumeAllDownloads = useCallback(() => {
    updateQueueSync((prev) =>
      prev.map((it) =>
        it.state === 'paused' ? { ...it, state: 'queued', updatedAt: Date.now() } : it
      )
    );
  }, [updateQueueSync]);

  const retryFailedDownloads = useCallback(() => {
    updateQueueSync((prev) =>
      prev.map((it) =>
        it.state === 'failed'
          ? { ...it, state: 'queued', progress: 0, error: undefined, updatedAt: Date.now() }
          : it
      )
    );
  }, [updateQueueSync]);

  const clearCompletedDownloads = useCallback(() => {
    updateQueueSync((prev) => prev.filter((it) => it.state !== 'completed'));
  }, [updateQueueSync]);

  const clearDownloadQueue = useCallback(() => {
    if (dlAbortRef.current) dlAbortRef.current.controller.abort();
    updateQueueSync(() => []);
  }, [updateQueueSync]);

  const removeSavedSong = useCallback(
    (songId: string) => {
      if (dlAbortRef.current?.songId === songId) {
        dlAbortRef.current.controller.abort();
      }
      setSavedSongs((prev) => prev.filter((s) => s.song.id !== songId));
      updateQueueSync((prev) => prev.filter((it) => it.song.id !== songId));
      void deleteOfflineAudio(songId).then(refreshStorageBreakdown);
    },
    [refreshStorageBreakdown, updateQueueSync]
  );

  const clearSavedSongs = useCallback(async () => {
    if (dlAbortRef.current) dlAbortRef.current.controller.abort();
    setSavedSongs([]);
    updateQueueSync((prev) => prev.filter((it) => it.state !== 'completed'));
    await clearOfflineAudioByCategory('download');
    await refreshStorageBreakdown();
  }, [refreshStorageBreakdown, updateQueueSync]);

  // Likes (+ optional auto-download — side effect safely outside React state updater!)
  const isLiked = useCallback(
    (songId: string) => likedSongs.some((s) => s.id === songId),
    [likedSongs]
  );

  const toggleLike = useCallback(
    (song: MusicSong) => {
      const exists = likedSongs.some((s) => s.id === song.id);
      setLikedSongs((prev) =>
        prev.some((s) => s.id === song.id)
          ? prev.filter((s) => s.id !== song.id)
          : [song, ...prev]
      );
      trackTaste(song, exists ? 'unlike' : 'like');
      if (!exists && settingsRef.current.autoDownloadLiked && !song.isLocal) {
        saveSong(song);
      }
    },
    [likedSongs, saveSong, trackTaste]
  );

  // Local device audio/video import (Meld Android Local Files)
  const importLocalFiles = useCallback(
    async (files: FileList | File[]): Promise<number> => {
      const list = Array.from(files);
      let imported = 0;

      for (const file of list) {
        const isVideo = file.type.startsWith('video/') || /\.(mp4|mkv|webm|mov)$/i.test(file.name);
        const isAudio =
          file.type.startsWith('audio/') ||
          /\.(mp3|m4a|wav|flac|ogg|opus|aac|wma)$/i.test(file.name);
        if (!isAudio && !(isVideo && settingsRef.current.includeLocalVideos)) {
          continue;
        }

        const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim();
        const dashParts = baseName.split(/\s+-\s+/);
        const artist = dashParts.length >= 2 ? dashParts[0].trim() : 'Local Device';
        const title = dashParts.length >= 2 ? dashParts.slice(1).join(' - ').trim() : baseName;
        const duration = await probeMediaDuration(file);
        const id = `local_file_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

        const song: MusicSong = {
          id,
          title: title || file.name,
          artist,
          album: isVideo ? 'Local Video' : 'Local Storage',
          durationSeconds: duration,
          isLocal: true,
          isVideo,
          mimeType: file.type || (isVideo ? 'video/mp4' : 'audio/mpeg'),
          localFileName: file.name,
          fileSizeBytes: file.size,
          addedAt: Date.now(),
        };

        try {
          await putLocalFile({
            id,
            blob: file,
            mimeType: song.mimeType || 'audio/mpeg',
            fileName: file.name,
            sizeBytes: file.size,
            song,
            addedAt: Date.now(),
            lastPlayedAt: Date.now(),
          });
          imported += 1;
        } catch {
          // ignore individual file quota errors
        }
      }

      if (imported > 0) {
        const refreshed = await listLocalSongs();
        setLocalSongs(refreshed);
        await refreshStorageBreakdown();
      }
      return imported;
    },
    [refreshStorageBreakdown]
  );

  const updateLocalSong = useCallback(
    async (
      songId: string,
      patch: Partial<Pick<MusicSong, 'title' | 'artist' | 'album' | 'thumbnailUrl'>>
    ) => {
      const updated = await updateLocalSongMeta(songId, patch);
      if (!updated) return;
      setLocalSongs((prev) => prev.map((s) => (s.id === songId ? { ...s, ...patch } : s)));
      setQueue((prev) => prev.map((s) => (s.id === songId ? { ...s, ...patch } : s)));
      setPlaylists((prev) =>
        prev.map((pl) => ({
          ...pl,
          songs: pl.songs.map((s) => (s.id === songId ? { ...s, ...patch } : s)),
        }))
      );
    },
    []
  );

  const removeLocalSong = useCallback(
    async (songId: string) => {
      await deleteLocalFile(songId);
      setLocalSongs((prev) => prev.filter((s) => s.id !== songId));
      await refreshStorageBreakdown();
    },
    [refreshStorageBreakdown]
  );

  const clearLocalSongs = useCallback(async () => {
    await clearAllLocalFiles();
    setLocalSongs([]);
    await refreshStorageBreakdown();
  }, [refreshStorageBreakdown]);

  // Offline Playlists
  const createPlaylist = useCallback(
    (name: string, description?: string, initialSongs: MusicSong[] = []): OfflinePlaylist => {
      const clean = name.trim() || 'My Playlist';
      const uniqueSongs: MusicSong[] = [];
      const seen = new Set<string>();
      for (const s of initialSongs) {
        if (!s?.id || seen.has(s.id)) continue;
        seen.add(s.id);
        uniqueSongs.push(s);
      }
      const pl: OfflinePlaylist = {
        id: `pl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: clean,
        description: description?.trim() || undefined,
        songs: uniqueSongs,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        pinned: false,
      };
      setPlaylists((prev) => [pl, ...prev]);
      uniqueSongs.slice(0, 6).forEach((s) => trackTaste(s, 'playlist_add'));
      return pl;
    },
    [trackTaste]
  );

  const renamePlaylist = useCallback((id: string, name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setPlaylists((prev) =>
      prev.map((p) => (p.id === id ? { ...p, name: clean, updatedAt: Date.now() } : p))
    );
  }, []);

  const deletePlaylist = useCallback((id: string) => {
    setPlaylists((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const addSongToPlaylist = useCallback(
    (playlistId: string, song: MusicSong) => {
      setPlaylists((prev) =>
        prev.map((p) => {
          if (p.id !== playlistId) return p;
          if (p.songs.some((s) => s.id === song.id)) return p;
          return { ...p, songs: [...p.songs, song], updatedAt: Date.now() };
        })
      );
      trackTaste(song, 'playlist_add');
    },
    [trackTaste]
  );

  const addSongsToPlaylist = useCallback(
    (playlistId: string, songs: MusicSong[]): number => {
      if (songs.length === 0) return 0;
      let addedCount = 0;
      const addedList: MusicSong[] = [];
      setPlaylists((prev) =>
        prev.map((p) => {
          if (p.id !== playlistId) return p;
          const existing = new Set(p.songs.map((s) => s.id));
          const fresh: MusicSong[] = [];
          for (const s of songs) {
            if (!s?.id || existing.has(s.id)) continue;
            existing.add(s.id);
            fresh.push(s);
          }
          addedCount = fresh.length;
          addedList.push(...fresh);
          if (fresh.length === 0) return p;
          return { ...p, songs: [...p.songs, ...fresh], updatedAt: Date.now() };
        })
      );
      addedList.slice(0, 6).forEach((s) => trackTaste(s, 'playlist_add'));
      return addedCount;
    },
    [trackTaste]
  );

  const removeSongFromPlaylist = useCallback((playlistId: string, songId: string) => {
    setPlaylists((prev) =>
      prev.map((p) =>
        p.id === playlistId
          ? { ...p, songs: p.songs.filter((s) => s.id !== songId), updatedAt: Date.now() }
          : p
      )
    );
  }, []);

  const togglePinPlaylist = useCallback((id: string) => {
    setPlaylists((prev) =>
      prev.map((p) => (p.id === id ? { ...p, pinned: !p.pinned, updatedAt: Date.now() } : p))
    );
  }, []);

  const downloadPlaylist = useCallback(
    (id: string): number => {
      const pl = playlists.find((p) => p.id === id);
      if (!pl) return 0;
      return enqueueManyDownloads(pl.songs);
    },
    [playlists, enqueueManyDownloads]
  );

  // Equalizer & Speed API
  const setEqualizerEnabled = useCallback((enabled: boolean) => {
    setEqualizer((prev) => ({ ...prev, enabled }));
  }, []);

  const setEqualizerPreset = useCallback((preset: EqualizerPresetId) => {
    const p = EQUALIZER_PRESETS[preset];
    setEqualizer((prev) => ({
      ...prev,
      enabled: true,
      preset,
      bands: [...p.bands] as [number, number, number, number, number],
    }));
  }, []);

  const setEqualizerBand = useCallback((index: number, gainDb: number) => {
    setEqualizer((prev) => {
      const nextBands = [...prev.bands] as [number, number, number, number, number];
      nextBands[index] = Math.max(-12, Math.min(12, gainDb));
      return { ...prev, enabled: true, preset: 'custom', bands: nextBands };
    });
  }, []);

  const setEqualizerPreamp = useCallback((gainDb: number) => {
    setEqualizer((prev) => ({ ...prev, preampDb: Math.max(-6, Math.min(6, gainDb)) }));
  }, []);

  const setNormalizeVolume = useCallback((normalizeVolume: boolean) => {
    setEqualizer((prev) => ({ ...prev, normalizeVolume }));
  }, []);

  const setPlaybackSpeed = useCallback((speed: number) => {
    const clamped = Math.max(0.5, Math.min(2, Math.round(speed * 20) / 20));
    setSettings((prev) => ({ ...prev, playbackSpeed: clamped }));
  }, []);

  // Storage maintenance
  const clearAudioCache = useCallback(async () => {
    await clearOfflineAudioByCategory('cache');
    await refreshStorageBreakdown();
  }, [refreshStorageBreakdown]);

  const clearArtworkCache = useCallback(async () => {
    await idbClearArtworkCache();
    await refreshStorageBreakdown();
  }, [refreshStorageBreakdown]);

  const clearLyricsCache = useCallback(async () => {
    localStorage.removeItem(MUSIC_KEYS.lyricsCache);
    await idbClearLyricsCache();
    await refreshStorageBreakdown();
  }, [refreshStorageBreakdown]);

  const clearOrphanedStorage = useCallback(async (): Promise<number> => {
    const keepIds = new Set(savedSongs.map((s) => s.song.id));
    const freed = await clearOrphanedCache(keepIds);
    await refreshStorageBreakdown();
    return freed;
  }, [savedSongs, refreshStorageBreakdown]);

  // Offline-first Lyrics + Offset + Custom Editor
  const getLyricsFor = useCallback(async (song: MusicSong, forceOnline = false) => {
    if (!forceOnline) {
      const idbRec = await getOfflineLyrics(song.id);
      if (idbRec?.text) return idbRec.text;
      const legacyCache = readJson<Record<string, string>>(MUSIC_KEYS.lyricsCache, {});
      if (legacyCache[song.id]) return legacyCache[song.id];
    }

    if (effectiveOfflineRef.current) return null;

    const lyrics = await fetchLyrics(song);
    if (lyrics) {
      if (settingsRef.current.autoCacheLyrics) {
        await putOfflineLyrics(song.id, lyrics, lyricsOffsets[song.id] ?? 0, false);
        void refreshStorageBreakdown();
      }
      const cache = readJson<Record<string, string>>(MUSIC_KEYS.lyricsCache, {});
      cache[song.id] = lyrics;
      try {
        localStorage.setItem(MUSIC_KEYS.lyricsCache, JSON.stringify(cache));
      } catch {
        // ignore quota
      }
    }
    return lyrics;
  }, [lyricsOffsets, refreshStorageBreakdown]);

  const saveCustomLyrics = useCallback(
    async (songId: string, text: string) => {
      await putOfflineLyrics(songId, text, lyricsOffsets[songId] ?? 0, true);
      const cache = readJson<Record<string, string>>(MUSIC_KEYS.lyricsCache, {});
      cache[songId] = text;
      try {
        localStorage.setItem(MUSIC_KEYS.lyricsCache, JSON.stringify(cache));
      } catch {
        // ignore
      }
      await refreshStorageBreakdown();
    },
    [lyricsOffsets, refreshStorageBreakdown]
  );

  const getLyricsOffset = useCallback(
    (songId: string) => lyricsOffsets[songId] ?? 0,
    [lyricsOffsets]
  );

  const setLyricsOffset = useCallback((songId: string, offsetMs: number) => {
    const clamped = Math.max(-10000, Math.min(10000, Math.round(offsetMs / 100) * 100));
    setLyricsOffsets((prev) => ({ ...prev, [songId]: clamped }));
    void idbUpdateLyricsOffset(songId, clamped);
  }, []);

  const getCachedArtworkUrl = useCallback(async (songId: string): Promise<string | null> => {
    const blob = await getOfflineArtworkBlob(songId);
    if (!blob) return null;
    return URL.createObjectURL(blob);
  }, []);

  // Backup & Restore (Meld BackupRestoreScreen)
  const buildBackupObject = useCallback(async () => {
    const lyricsRecords = await getAllLyricsRecords();
    return {
      schemaVersion: 1,
      app: 'OXMI_CHAT_MUSIC_OFFLINE',
      exportedAt: Date.now(),
      settings,
      equalizer,
      audioLab,
      likedSongs,
      recentSongs,
      playlists,
      savedSongs,
      stats,
      lyricsOffsets,
      lyricsEntries: lyricsRecords.filter((l) => Boolean(l.text)).map((l) => ({
        id: l.id,
        text: l.text,
        offsetMs: l.offsetMs,
        isCustom: Boolean(l.isCustom),
      })),
    };
  }, [settings, equalizer, audioLab, likedSongs, recentSongs, playlists, savedSongs, stats, lyricsOffsets]);

  const exportBackupJson = useCallback(async (): Promise<string> => {
    const payload = await buildBackupObject();
    const now = Date.now();
    setLastBackupAt(now);
    localStorage.setItem(MUSIC_KEYS.lastBackupAt, String(now));
    return JSON.stringify(payload, null, 2);
  }, [buildBackupObject]);

  const applyBackupObject = useCallback(
    async (
      parsed: Partial<Awaited<ReturnType<typeof buildBackupObject>>>,
      mode: 'merge' | 'replace'
    ): Promise<BackupRestoreResult> => {
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Invalid backup file format.');
      }
      const nextPlaylists = Array.isArray(parsed.playlists) ? parsed.playlists : [];
      const nextLikes = Array.isArray(parsed.likedSongs) ? parsed.likedSongs : [];
      const nextRecents = Array.isArray(parsed.recentSongs) ? parsed.recentSongs : [];
      const nextLyrics = Array.isArray(parsed.lyricsEntries) ? parsed.lyricsEntries : [];

      if (mode === 'replace') {
        setPlaylists(nextPlaylists);
        setLikedSongs(nextLikes);
        setRecentSongs(nextRecents);
        if (parsed.settings) setSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
        if (parsed.equalizer) setEqualizer({ ...DEFAULT_EQ, ...parsed.equalizer });
        if (parsed.audioLab) setAudioLab({ ...DEFAULT_AUDIO_LAB, ...parsed.audioLab });
        if (parsed.stats) setStats(parsed.stats);
        if (parsed.lyricsOffsets) setLyricsOffsets(parsed.lyricsOffsets);
      } else {
        setPlaylists((prev) => {
          const map = new Map(prev.map((p) => [p.id, p]));
          for (const p of nextPlaylists) map.set(p.id, p);
          return Array.from(map.values());
        });
        setLikedSongs((prev) => {
          const map = new Map(prev.map((s) => [s.id, s]));
          for (const s of nextLikes) map.set(s.id, s);
          return Array.from(map.values());
        });
        setRecentSongs((prev) => {
          const map = new Map(prev.map((s) => [s.id, s]));
          for (const s of nextRecents) map.set(s.id, s);
          return Array.from(map.values()).slice(0, 40);
        });
        if (parsed.lyricsOffsets) {
          setLyricsOffsets((prev) => ({ ...prev, ...parsed.lyricsOffsets }));
        }
      }

      for (const l of nextLyrics) {
        if (l.id && l.text) {
          await putOfflineLyrics(l.id, l.text, l.offsetMs ?? 0, Boolean(l.isCustom));
        }
      }
      await refreshStorageBreakdown();

      return {
        playlists: nextPlaylists.length,
        likes: nextLikes.length,
        recents: nextRecents.length,
        lyrics: nextLyrics.length,
      };
    },
    [refreshStorageBreakdown]
  );

  const importBackupJson = useCallback(
    async (raw: string, mode: 'merge' | 'replace'): Promise<BackupRestoreResult> => {
      const parsed = JSON.parse(raw);
      return applyBackupObject(parsed, mode);
    },
    [applyBackupObject]
  );

  const saveBackupSnapshot = useCallback(async () => {
    const payload = await buildBackupObject();
    localStorage.setItem(MUSIC_KEYS.backupSnapshot, JSON.stringify(payload));
    const now = Date.now();
    setLastBackupAt(now);
    localStorage.setItem(MUSIC_KEYS.lastBackupAt, String(now));
  }, [buildBackupObject]);

  const restoreBackupSnapshot = useCallback(async (): Promise<BackupRestoreResult | null> => {
    const raw = localStorage.getItem(MUSIC_KEYS.backupSnapshot);
    if (!raw) return null;
    return importBackupJson(raw, 'merge');
  }, [importBackupJson]);

  const resetStats = useCallback(() => {
    setStats(DEFAULT_STATS);
  }, []);

  const setSleepTimer = useCallback((mode: SleepTimerMode, minutes = 30) => {
    setSleepMode(mode);
    if (mode === 'minutes') {
      const safeMinutes = Math.max(1, Math.min(720, minutes));
      setSleepEndsAt(Date.now() + safeMinutes * 60 * 1000);
    } else {
      setSleepEndsAt(null);
    }
  }, []);

  const setSleepTimerAt = useCallback((timestampMs: number) => {
    const safeTs = Math.max(Date.now() + 10_000, timestampMs);
    setSleepMode('minutes');
    setSleepEndsAt(safeTs);
  }, []);

  const updateAudioLab = useCallback((partial: Partial<AudioLabSettings>) => {
    setAudioLab((prev) => ({ ...prev, ...partial }));
  }, []);

  const resetAudioLab = useCallback(() => {
    setAudioLab(DEFAULT_AUDIO_LAB);
  }, []);

  const resetAudioEngine = useCallback((): string => {
    eqBrokenRef.current = false;
    setError(null);
    if (audioCtxRef.current) {
      if (audioCtxRef.current.state === 'suspended') {
        void audioCtxRef.current.resume().catch(() => {});
      }
      applyEqNodes(equalizerRef.current);
      applyAudioLabNodes(audioLabRef.current);
      if (fadeGainRef.current) {
        fadeGainRef.current.gain.setValueAtTime(1, audioCtxRef.current.currentTime);
      }
      return 'Audio engine & DSP pipeline reset.';
    }
    ensureEqAudioGraph();
    return 'Audio engine re-initialized.';
  }, [applyEqNodes, applyAudioLabNodes, ensureEqAudioGraph]);

  const clearTempPlaybackCache = useCallback((): number => {
    let removed = 0;
    const keys = [
      'oxmi_full_track_cache_v5',
      'oxmi_full_track_cache_v4',
      'oxmi_full_track_cache_v3',
      'oxmi_full_track_cache_v2',
      'oxmi_full_track_cache_v1',
    ];
    for (const k of keys) {
      if (localStorage.getItem(k) !== null) {
        localStorage.removeItem(k);
        removed += 1;
      }
    }
    setError(null);
    return removed;
  }, []);

  const verifyOfflineIntegrity = useCallback(async (): Promise<{
    healthy: number;
    repaired: number;
    totalBytes: number;
  }> => {
    const metaList = await getAllAudioMeta();
    const realMap = new Map(
      metaList.filter((m) => m.category === 'download' && m.sizeBytes > 5_000).map((m) => [m.id, m])
    );
    let healthy = 0;
    let repaired = 0;
    let totalBytes = 0;
    setSavedSongs((prev) => {
      const next: SavedSong[] = [];
      for (const item of prev) {
        const real = realMap.get(item.song.id);
        if (!real) {
          repaired += 1;
          continue;
        }
        healthy += 1;
        totalBytes += Math.max(item.fileSizeBytes || 0, real.sizeBytes);
        next.push({
          ...item,
          hasAudioBlob: true,
          fileSizeBytes: Math.max(item.fileSizeBytes || 0, real.sizeBytes),
        });
      }
      return repaired > 0 ? next : prev;
    });
    await refreshStorageBreakdown();
    return { healthy, repaired, totalBytes };
  }, [refreshStorageBreakdown]);

  const updateSettings = useCallback((partial: Partial<MusicSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      if (partial.maxSongCacheMb !== undefined) {
        void enforceAudioCacheLimit(partial.maxSongCacheMb).then(refreshStorageBreakdown);
      }
      if (partial.maxArtworkCacheMb !== undefined) {
        void enforceArtworkCacheLimit(partial.maxArtworkCacheMb).then(refreshStorageBreakdown);
      }
      return next;
    });
  }, [refreshStorageBreakdown]);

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
        isOnline,
        effectiveOffline,
        likedSongs,
        recentSongs,
        savedSongs,
        localSongs,
        playlists,
        downloadQueue,
        storageBreakdown,
        stats,
        equalizer,
        settings,
        sleepMode,
        sleepEndsAt,
        lastBackupAt,
        playQueue,
        playWithRadio,
        playNext,
        addToQueue,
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
        getSavedSong,
        saveSong,
        enqueueManyDownloads,
        pauseDownload,
        resumeDownload,
        retryDownload,
        removeFromDownloadQueue,
        pauseAllDownloads,
        resumeAllDownloads,
        retryFailedDownloads,
        clearCompletedDownloads,
        clearDownloadQueue,
        removeSavedSong,
        clearSavedSongs,
        importLocalFiles,
        updateLocalSong,
        removeLocalSong,
        clearLocalSongs,
        createPlaylist,
        renamePlaylist,
        deletePlaylist,
        addSongToPlaylist,
        addSongsToPlaylist,
        removeSongFromPlaylist,
        togglePinPlaylist,
        downloadPlaylist,
        tasteProfile,
        forYouSongs,
        forYouLoading,
        refreshForYou,
        markNotInterested,
        exportTasteProfileJson,
        resetTasteProfile,
        setEqualizerEnabled,
        setEqualizerPreset,
        setEqualizerBand,
        setEqualizerPreamp,
        setNormalizeVolume,
        setPlaybackSpeed,
        audioLab,
        updateAudioLab,
        resetAudioLab,
        resetAudioEngine,
        clearTempPlaybackCache,
        verifyOfflineIntegrity,
        refreshStorageBreakdown,
        clearAudioCache,
        clearArtworkCache,
        clearLyricsCache,
        clearOrphanedStorage,
        getLyricsFor,
        saveCustomLyrics,
        getLyricsOffset,
        setLyricsOffset,
        getCachedArtworkUrl,
        exportBackupJson,
        importBackupJson,
        saveBackupSnapshot,
        restoreBackupSnapshot,
        resetStats,
        setSleepTimer,
        setSleepTimerAt,
        updateSettings,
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
