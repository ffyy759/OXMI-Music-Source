import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowUpDown,
  BarChart3,
  BookmarkCheck,
  Check,
  ChevronDown,
  CloudOff,
  Download,
  Edit3,
  FilePlus2,
  FolderOpen,
  Gauge,
  Heart,
  History,
  ListMusic,
  ListPlus,
  Loader2,
  Mic2,
  Minus,
  Moon,
  MoreVertical,
  Music2,
  Pause,
  Pin,
  Play,
  Plus,
  RefreshCw,
  Repeat,
  Repeat1,
  RotateCcw,
  Search,
  Settings,
  Share2,
  Shuffle,
  SkipBack,
  SkipForward,
  Sliders,
  Sparkles,
  ThumbsDown,
  Trash2,
  Video,
  WifiOff,
  X,
} from 'lucide-react';
import { useMusic, type SaveSongResult } from '../context/MusicContext';
import { useOxmi } from '../context/OxmiContext';
import {
  fetchDiscoverPage,
  fetchHomeMusicSections,
  fetchMusicSuggestions,
  parseLyrics,
  searchMusicSongs,
} from '../services/musicApi';
import type {
  DownloadQueueItem,
  MusicSection,
  MusicSong,
  OfflinePlaylist,
  OfflineSortOption,
  SavedSong,
  SleepTimerMode,
} from '../types/models';
import { DateFormatter } from '../utils/helpers';
import { formatBytes } from '../services/offlineStore';
import { Lyrics3DStage } from '../components/Lyrics3DStage';
import {
  AndroidSheet,
  ConfirmSheet,
  EqualizerSpeedSheet,
  LocalSongEditorSheet,
  LyricsEditorSheet,
  PlaylistPickerSheet,
  SongActionSheet,
} from '../components/MusicOfflineModals';
import { MusicSettingsView } from '../components/MusicSettingsView';
import { PlaylistSongPickerSheet } from '../components/PlaylistSongPickerSheet';
import { AudioLabSheet, ShareCardSheet } from '../components/EchoAudioLabSheet';

type MusicTab = 'discover' | 'downloads' | 'local' | 'playlists' | 'liked' | 'stats';

function sortSongs(
  songs: MusicSong[],
  mode: OfflineSortOption,
  sizeMap?: Map<string, number>
): MusicSong[] {
  const list = [...songs];
  switch (mode) {
    case 'title':
      return list.sort((a, b) => a.title.localeCompare(b.title));
    case 'artist':
      return list.sort((a, b) => a.artist.localeCompare(b.artist));
    case 'duration':
      return list.sort((a, b) => (b.durationSeconds ?? 0) - (a.durationSeconds ?? 0));
    case 'size':
      return list.sort(
        (a, b) =>
          (sizeMap?.get(b.id) ?? b.fileSizeBytes ?? 0) -
          (sizeMap?.get(a.id) ?? a.fileSizeBytes ?? 0)
      );
    case 'recent':
    default:
      return list;
  }
}

function OfflineArtwork({
  songId,
  src,
  alt,
  className,
  fallback,
}: {
  songId: string;
  src?: string;
  alt: string;
  className?: string;
  fallback: React.ReactNode;
}) {
  const { getCachedArtworkUrl, isOnline } = useMusic();
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(() => {
    if (!src) return null;
    if (src.startsWith('data:') || src.startsWith('blob:')) return src;
    return isOnline ? src : null;
  });
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let createdBlobUrl: string | null = null;
    setFailed(false);

    if (src && (src.startsWith('data:') || src.startsWith('blob:'))) {
      setResolvedSrc(src);
      return;
    }

    if (src && isOnline) {
      setResolvedSrc(src);
    } else {
      setResolvedSrc(null);
      void getCachedArtworkUrl(songId).then((url) => {
        if (!active) {
          if (url) URL.revokeObjectURL(url);
          return;
        }
        if (url) {
          createdBlobUrl = url;
          setResolvedSrc(url);
        } else if (src) {
          setResolvedSrc(src);
        }
      });
    }

    return () => {
      active = false;
      if (createdBlobUrl) URL.revokeObjectURL(createdBlobUrl);
    };
  }, [songId, src, isOnline, getCachedArtworkUrl]);

  if (!resolvedSrc || failed) return <>{fallback}</>;

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      className={className}
      referrerPolicy="no-referrer"
      onError={() => {
        if (resolvedSrc.startsWith('blob:')) {
          setFailed(true);
          return;
        }
        void getCachedArtworkUrl(songId).then((url) => {
          if (url) setResolvedSrc(url);
          else setFailed(true);
        });
      }}
    />
  );
}

function getSaveToast(res: SaveSongResult): { msg: string; type: 'info' | 'success' } {
  switch (res) {
    case 'queued':
      return { msg: 'Downloading full audio for offline...', type: 'success' };
    case 'offline':
      return { msg: 'Queued — will download when online', type: 'info' };
    case 'wifi_only':
      return { msg: 'Paused — Wi-Fi only mode is ON', type: 'info' };
    case 'already_saved':
      return { msg: 'Already downloaded offline', type: 'info' };
    case 'already_queued':
      return { msg: 'Already in download queue', type: 'info' };
    case 'local':
    default:
      return { msg: 'Already saved on device', type: 'info' };
  }
}

export function MusicScreen() {
  const {
    currentSong,
    isPlaying,
    isOnline,
    effectiveOffline,
    savedSongs,
    localSongs,
    likedSongs,
    recentSongs,
    playlists,
    downloadQueue,
    storageBreakdown,
    stats,
    equalizer,
    settings,
    isSaved,
    getSavedSong,
    playQueue,
    playWithRadio,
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
    importLocalFiles,
    createPlaylist,
    renamePlaylist,
    deletePlaylist,
    addSongsToPlaylist,
    removeSongFromPlaylist,
    togglePinPlaylist,
    downloadPlaylist,
    forYouSongs,
    forYouLoading,
    refreshForYou,
    markNotInterested,
    updateSettings,
  } = useMusic();
  const { showToast } = useOxmi();

  const [tab, setTab] = useState<MusicTab>(() =>
    effectiveOffline ? 'downloads' : settings.startupTab || 'discover'
  );
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [searchResults, setSearchResults] = useState<MusicSong[]>([]);
  const [searching, setSearching] = useState(false);
  const [sections, setSections] = useState<MusicSection[]>([]);
  const [loadingHome, setLoadingHome] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [sortMode, setSortMode] = useState<OfflineSortOption>(settings.defaultOfflineSort);
  const [activePlaylistId, setActivePlaylistId] = useState<string | null>(null);
  const [newPlaylistOpen, setNewPlaylistOpen] = useState(false);
  const [addSongsPlaylist, setAddSongsPlaylist] = useState<OfflinePlaylist | null>(null);
  const [renameTarget, setRenameTarget] = useState<OfflinePlaylist | null>(null);
  const [renameText, setRenameText] = useState('');
  const [deletePlaylistTarget, setDeletePlaylistTarget] = useState<OfflinePlaylist | null>(null);

  // Shared bottom sheets
  const [eqOpen, setEqOpen] = useState(false);
  const [actionSong, setActionSong] = useState<{
    song: MusicSong;
    onRemoveFromPlaylist?: () => void;
  } | null>(null);
  const [playlistPickSong, setPlaylistPickSong] = useState<MusicSong | null>(null);
  const [editLocalSong, setEditLocalSong] = useState<MusicSong | null>(null);

  const localInputRef = useRef<HTMLInputElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const discoverSentinelRef = useRef<HTMLDivElement | null>(null);

  // Endless infinite-scroll YouTube Discover feed state
  const [discoverSongs, setDiscoverSongs] = useState<MusicSong[]>([]);
  const [discoverLoading, setDiscoverLoading] = useState(false);
  const [discoverError, setDiscoverError] = useState(false);
  const [discoverTopic, setDiscoverTopic] = useState('');
  const discoverPageRef = useRef(0);
  const discoverLoadingRef = useRef(false);
  const discoverSeenIdsRef = useRef<Set<string>>(new Set());

  const loadMoreDiscover = useCallback(async () => {
    if (effectiveOffline || discoverLoadingRef.current) return;
    discoverLoadingRef.current = true;
    setDiscoverLoading(true);
    setDiscoverError(false);
    try {
      let addedCount = 0;
      let attempts = 0;
      let lastTopic = '';
      const freshBatch: MusicSong[] = [];

      // Retry up to 2 pages if a batch happens to contain mostly already-shown YouTube IDs
      while (addedCount < 6 && attempts < 2) {
        const res = await fetchDiscoverPage(discoverPageRef.current, 18);
        discoverPageRef.current = res.nextPage;
        if (res.topic) lastTopic = res.topic;
        for (const s of res.songs) {
          const key = s.youtubeVideoId || s.id;
          if (!key || discoverSeenIdsRef.current.has(key)) continue;
          discoverSeenIdsRef.current.add(key);
          freshBatch.push(s);
          addedCount += 1;
        }
        attempts += 1;
        if (res.songs.length === 0) break;
      }

      if (lastTopic) setDiscoverTopic(lastTopic);
      if (freshBatch.length > 0) {
        setDiscoverSongs((prev) => [...prev, ...freshBatch]);
      } else if (attempts >= 2) {
        setDiscoverError(true);
      }
    } catch {
      setDiscoverError(true);
    } finally {
      discoverLoadingRef.current = false;
      setDiscoverLoading(false);
    }
  }, [effectiveOffline]);

  useEffect(() => {
    setSortMode(settings.defaultOfflineSort);
  }, [settings.defaultOfflineSort]);

  useEffect(() => {
    if (effectiveOffline) {
      setLoadingHome(false);
      return;
    }
    let active = true;
    setLoadingHome(true);
    fetchHomeMusicSections()
      .then((res) => {
        if (active) {
          setSections(res);
          setLoadingHome(false);
        }
      })
      .catch(() => {
        if (active) setLoadingHome(false);
      });
    return () => {
      active = false;
    };
  }, [effectiveOffline]);

  // Seed endless YouTube Discover feed on boot (and whenever returning online)
  useEffect(() => {
    if (effectiveOffline || tab !== 'discover' || submittedQuery) return;
    if (discoverSongs.length === 0 && !discoverLoadingRef.current) {
      void loadMoreDiscover();
    }
  }, [effectiveOffline, tab, submittedQuery, discoverSongs.length, loadMoreDiscover]);

  // IntersectionObserver for automatic infinite scrolling on Discover
  useEffect(() => {
    if (effectiveOffline || tab !== 'discover' || submittedQuery) return;
    const sentinel = discoverSentinelRef.current;
    const root = scrollContainerRef.current;
    if (!sentinel || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          void loadMoreDiscover();
        }
      },
      { root: root ?? null, rootMargin: '500px 0px', threshold: 0.01 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [effectiveOffline, tab, submittedQuery, discoverSongs.length, loadMoreDiscover]);

  const handleContainerScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (effectiveOffline || tab !== 'discover' || submittedQuery) return;
    const el = e.currentTarget;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 650) {
      void loadMoreDiscover();
    }
  };

  useEffect(() => {
    if (effectiveOffline || !query.trim() || submittedQuery) {
      setSuggestions([]);
      return;
    }
    const timer = window.setTimeout(() => {
      fetchMusicSuggestions(query).then(setSuggestions);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [query, submittedQuery, effectiveOffline]);

  const savedSizeMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of savedSongs) map.set(s.song.id, s.fileSizeBytes);
    return map;
  }, [savedSongs]);

  const pendingQueue = useMemo(
    () => downloadQueue.filter((d) => d.state !== 'completed'),
    [downloadQueue]
  );
  const runningItem = downloadQueue.find((d) => d.state === 'running');
  const failedCount = downloadQueue.filter((d) => d.state === 'failed').length;
  const pausedCount = downloadQueue.filter((d) => d.state === 'paused').length;
  const activePlaylist = playlists.find((p) => p.id === activePlaylistId) ?? null;

  const pinnedPlaylists = useMemo(
    () => playlists.filter((p) => p.pinned),
    [playlists]
  );

  const computeOfflineMatches = (term: string) => {
    const clean = term.trim().toLowerCase();
    if (!clean) return [];
    const seen = new Set<string>();
    const out: MusicSong[] = [];
    const pools = [
      ...savedSongs.map((s) => s.song),
      ...localSongs,
      ...likedSongs,
      ...playlists.flatMap((p) => p.songs),
    ];
    for (const s of pools) {
      if (seen.has(s.id)) continue;
      if (
        s.title.toLowerCase().includes(clean) ||
        s.artist.toLowerCase().includes(clean) ||
        (s.album ?? '').toLowerCase().includes(clean)
      ) {
        seen.add(s.id);
        out.push(s);
      }
    }
    return out;
  };

  // Instant offline search across Downloads, Local, Liked, and Playlists
  const offlineSearchMatches = useMemo(
    () => computeOfflineMatches(query),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [query, savedSongs, localSongs, likedSongs, playlists]
  );

  const runSearch = async (term: string) => {
    const q = term.trim();
    if (!q) return;
    setQuery(q);
    setSubmittedQuery(q);
    setSuggestions([]);
    if (effectiveOffline) {
      setSearchResults(computeOfflineMatches(q));
      return;
    }
    setSearching(true);
    try {
      const songs = await searchMusicSongs(q, 20);
      setSearchResults(songs);
    } finally {
      setSearching(false);
    }
  };

  const handleImportPicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const count = await importLocalFiles(files);
    if (count > 0) {
      showToast(`Imported ${count} offline ${count === 1 ? 'file' : 'files'}`, 'success');
      setTab('local');
    } else {
      showToast(
        settings.includeLocalVideos
          ? 'No supported audio/video files found'
          : 'No supported audio files found (enable video in settings)',
        'info'
      );
    }
    e.target.value = '';
  };

  const triggerLocalImport = () => localInputRef.current?.click();

  if (settingsOpen) {
    return (
      <>
        <input
          ref={localInputRef}
          type="file"
          multiple
          accept={
            settings.includeLocalVideos
              ? 'audio/*,video/*,.mp3,.m4a,.wav,.flac,.ogg,.opus,.aac,.wma,.mp4,.mkv,.webm,.mov'
              : 'audio/*,.mp3,.m4a,.wav,.flac,.ogg,.opus,.aac,.wma'
          }
          className="hidden"
          onChange={handleImportPicked}
        />
        <MusicSettingsView
          onBack={() => setSettingsOpen(false)}
          onOpenDownloads={() => {
            setSettingsOpen(false);
            setTab('downloads');
          }}
          onOpenStats={() => {
            setSettingsOpen(false);
            setTab('stats');
          }}
          onOpenLocalImport={triggerLocalImport}
        />
      </>
    );
  }

  return (
    <div
      ref={scrollContainerRef}
      onScroll={handleContainerScroll}
      className="flex h-full flex-col overflow-y-auto bg-[#F8FAFC] dark:bg-[#070A14]"
    >
      {/* Hidden device file picker (audio + optional video like Meld) */}
      <input
        ref={localInputRef}
        type="file"
        multiple
        accept={
          settings.includeLocalVideos
            ? 'audio/*,video/*,.mp3,.m4a,.wav,.flac,.ogg,.opus,.aac,.wma,.mp4,.mkv,.webm,.mov'
            : 'audio/*,.mp3,.m4a,.wav,.flac,.ogg,.opus,.aac,.wma'
        }
        className="hidden"
        onChange={handleImportPicked}
      />

      {/* Android-first sticky header */}
      <header className="pt-safe sticky top-0 z-30 border-b border-slate-200/80 bg-white/92 px-3.5 py-2.5 backdrop-blur-md dark:border-[#24304A]/80 dark:bg-[#070A14]/92">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="truncate font-display text-[19px] font-extrabold leading-tight text-slate-900 dark:text-[#F8FAFC]">
              OXMI Music
            </h1>
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-[#94A3B8]">
              <span
                className={`inline-block h-1.5 w-1.5 rounded-full ${
                  effectiveOffline ? 'bg-amber-500' : 'bg-[#22C55E]'
                }`}
              />
              {effectiveOffline
                ? settings.offlineMode
                  ? 'Offline Mode ON'
                  : 'No internet · Offline Library'
                : `${savedSongs.length + localSongs.length} offline tracks ready`}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {/* One-tap Offline Mode toggle */}
            <button
              type="button"
              onClick={() => {
                const next = !settings.offlineMode;
                updateSettings({ offlineMode: next });
                if (next && tab === 'discover') setTab('downloads');
                showToast(next ? 'Offline mode enabled' : 'Back online mode', 'info');
              }}
              aria-label="Toggle offline mode"
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-2.5 text-[11px] font-bold transition active:scale-95 ${
                settings.offlineMode
                  ? 'bg-amber-500/20 text-amber-700 ring-1 ring-amber-500/40 dark:text-amber-300'
                  : 'bg-slate-100 text-slate-600 dark:bg-[#151D30] dark:text-[#CBD5E1]'
              }`}
            >
              <CloudOff className="h-3.5 w-3.5" />
              <span>Offline</span>
            </button>

            <button
              type="button"
              onClick={() => setEqOpen(true)}
              aria-label="Equalizer and speed"
              className={`relative flex h-9 w-9 items-center justify-center rounded-xl transition active:scale-95 ${
                equalizer.enabled || settings.playbackSpeed !== 1
                  ? 'bg-[#7C3AED]/15 text-[#7C3AED] dark:text-[#A78BFA]'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]'
              }`}
            >
              <Sliders className="h-4.5 w-4.5" />
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Music settings"
              className="relative flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 active:scale-95 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]"
            >
              <Settings className="h-5 w-5" />
              {(pendingQueue.length > 0 || failedCount > 0) && (
                <span
                  className={`absolute right-1.5 top-1.5 h-2 w-2 rounded-full ${
                    failedCount > 0 ? 'bg-[#EF4444]' : 'bg-[#22C55E] animate-pulse'
                  }`}
                />
              )}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-3xl space-y-4 px-3.5 py-3.5 pb-40 md:px-5 md:pb-28">
        {/* Search Input */}
        <div className="relative">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runSearch(query);
            }}
            className="relative"
          >
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-[#64748B]" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (submittedQuery) setSubmittedQuery('');
              }}
              placeholder={
                effectiveOffline
                  ? 'Search downloaded, local & playlists...'
                  : 'Search song, artist or album...'
              }
              className="min-h-[46px] w-full rounded-2xl border border-slate-200 bg-white pl-10 pr-10 text-sm text-slate-900 outline-none transition focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
            />
            {(query || submittedQuery) && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSubmittedQuery('');
                  setSuggestions([]);
                  setSearchResults([]);
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1B253D]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </form>

          {suggestions.length > 0 && !submittedQuery && !effectiveOffline && (
            <div className="absolute left-0 right-0 top-full z-20 mt-1.5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-[#24304A] dark:bg-[#111827]">
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void runSearch(s)}
                  className="flex min-h-[44px] w-full items-center gap-3 px-4 text-left text-sm text-slate-700 hover:bg-slate-50 dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]"
                >
                  <Search className="h-3.5 w-3.5 text-slate-400" />
                  <span className="truncate">{s}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* If offline & no internet banner */}
        {!isOnline && (
          <div className="flex items-center gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs font-medium text-amber-800 dark:text-amber-200">
            <WifiOff className="h-4 w-4 shrink-0" />
            <span>No internet connection — showing your offline downloads, cached songs & local files.</span>
          </div>
        )}

        {/* Active Search Results View */}
        {submittedQuery ? (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                {effectiveOffline ? 'Offline matches' : `Results for “${submittedQuery}”`}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSubmittedQuery('');
                  setSearchResults([]);
                }}
                className="text-xs font-bold text-[#7C3AED] dark:text-[#60A5FA]"
              >
                Clear
              </button>
            </div>
            {searching ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-[#7C3AED]" />
              </div>
            ) : (effectiveOffline ? offlineSearchMatches : searchResults).length === 0 ? (
              <EmptyOfflineCard
                icon={<Search className="h-6 w-6 text-[#64748B]" />}
                title="No matching tracks"
                subtitle={
                  effectiveOffline
                    ? 'Try searching another word or turn off Offline Mode.'
                    : 'Try searching a different song title or artist.'
                }
              />
            ) : (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#111827]">
                {(effectiveOffline ? offlineSearchMatches : searchResults).map((song, idx, arr) => (
                  <SongRow
                    key={song.id}
                    song={song}
                    active={currentSong?.id === song.id}
                    playing={currentSong?.id === song.id && isPlaying}
                    savedInfo={getSavedSong(song.id)}
                    bordered={idx > 0}
                    onPlay={() => playWithRadio(song)}
                    onDownload={song.isLocal || isSaved(song.id) ? undefined : () => {
                      const res = saveSong(song);
                      const t = getSaveToast(res);
                      showToast(t.msg, t.type);
                    }}
                    onMore={() => setActionSong({ song })}
                  />
                ))}
              </div>
            )}
          </section>
        ) : (
          <>
            {/* SEPARATED MOST-USED QUICK ACCESS HUB (Always easy to reach on Android!) */}
            <section aria-label="Most used offline features" className="space-y-2.5">
              <div className="flex items-center justify-between px-0.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
                  Quick Access
                </span>
                <span className="tabular-nums text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">
                  {formatBytes(
                    storageBreakdown.downloadsBytes +
                      storageBreakdown.localBytes +
                      storageBreakdown.cacheBytes
                  )}{' '}
                  used
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {/* Downloads Card */}
                <div
                  onClick={() => {
                    setActivePlaylistId(null);
                    setTab('downloads');
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && setTab('downloads')}
                  className={`relative flex min-h-[76px] cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border p-3 transition active:scale-[0.98] ${
                    tab === 'downloads'
                      ? 'border-[#22C55E]/60 bg-[#22C55E]/12'
                      : 'border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#111827]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#22C55E]/15 text-[#22C55E]">
                      <Download className="h-4 w-4" />
                    </span>
                    <span className="tabular-nums text-xs font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                      {savedSongs.length}
                    </span>
                  </div>
                  <div className="mt-1.5">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                      Downloads
                    </p>
                    <p className="truncate text-[10.5px] text-slate-500 dark:text-[#94A3B8]">
                      {runningItem
                        ? `Downloading ${runningItem.progress}%`
                        : pendingQueue.length > 0
                          ? `${pendingQueue.length} in queue`
                          : formatBytes(storageBreakdown.downloadsBytes)}
                    </p>
                  </div>
                  {runningItem && (
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#22C55E]/20">
                      <div
                        className="h-full bg-[#22C55E] transition-all"
                        style={{ width: `${runningItem.progress}%` }}
                      />
                    </div>
                  )}
                </div>

                {/* Local Files Card (with direct + Import!) */}
                <div
                  onClick={() => {
                    setActivePlaylistId(null);
                    setTab('local');
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && setTab('local')}
                  className={`flex min-h-[76px] cursor-pointer flex-col justify-between rounded-2xl border p-3 transition active:scale-[0.98] ${
                    tab === 'local'
                      ? 'border-[#7C3AED]/60 bg-[#7C3AED]/12'
                      : 'border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#111827]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#7C3AED]/15 text-[#7C3AED]">
                      <FolderOpen className="h-4 w-4" />
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerLocalImport();
                      }}
                      className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#7C3AED] px-2 text-[10.5px] font-bold text-white active:scale-95"
                    >
                      <Plus className="h-3 w-3" />
                      Add
                    </button>
                  </div>
                  <div className="mt-1.5">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                      Local Files
                    </p>
                    <p className="truncate text-[10.5px] text-slate-500 dark:text-[#94A3B8]">
                      {localSongs.length} files · {formatBytes(storageBreakdown.localBytes)}
                    </p>
                  </div>
                </div>

                {/* Liked Songs Card */}
                <div
                  onClick={() => {
                    setActivePlaylistId(null);
                    setTab('liked');
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && setTab('liked')}
                  className={`flex min-h-[76px] cursor-pointer flex-col justify-between rounded-2xl border p-3 transition active:scale-[0.98] ${
                    tab === 'liked'
                      ? 'border-[#EF4444]/60 bg-[#EF4444]/10'
                      : 'border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#111827]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EF4444]/15 text-[#EF4444]">
                      <Heart className="h-4 w-4 fill-[#EF4444]" />
                    </span>
                    {likedSongs.length > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          playQueue(likedSongs, 0);
                        }}
                        aria-label="Play liked songs"
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EF4444] text-white active:scale-95"
                      >
                        <Play className="ml-0.5 h-3 w-3" />
                      </button>
                    )}
                  </div>
                  <div className="mt-1.5">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                      Liked Songs
                    </p>
                    <p className="truncate text-[10.5px] text-slate-500 dark:text-[#94A3B8]">
                      {likedSongs.length} favorites
                    </p>
                  </div>
                </div>

                {/* Playlists Card (with direct + New!) */}
                <div
                  onClick={() => {
                    setActivePlaylistId(null);
                    setTab('playlists');
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && setTab('playlists')}
                  className={`flex min-h-[76px] cursor-pointer flex-col justify-between rounded-2xl border p-3 transition active:scale-[0.98] ${
                    tab === 'playlists'
                      ? 'border-[#2563EB]/60 bg-[#2563EB]/12'
                      : 'border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#111827]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#2563EB]/15 text-[#2563EB] dark:text-[#60A5FA]">
                      <ListMusic className="h-4 w-4" />
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setNewPlaylistOpen(true);
                      }}
                      className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#2563EB] px-2 text-[10.5px] font-bold text-white active:scale-95"
                    >
                      <Plus className="h-3 w-3" />
                      New
                    </button>
                  </div>
                  <div className="mt-1.5">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                      Playlists
                    </p>
                    <p className="truncate text-[10.5px] text-slate-500 dark:text-[#94A3B8]">
                      {playlists.length} offline lists
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Horizontal Thumb-Friendly Section Chips */}
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
              {(
                [
                  { id: 'discover', label: 'Discover' },
                  { id: 'downloads', label: `Downloads (${savedSongs.length})` },
                  { id: 'local', label: `Local (${localSongs.length})` },
                  { id: 'playlists', label: 'Playlists' },
                  { id: 'liked', label: 'Liked' },
                  { id: 'stats', label: 'Stats' },
                ] as Array<{ id: MusicTab; label: string }>
              ).map((chip) => {
                const active = tab === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => {
                      setActivePlaylistId(null);
                      setTab(chip.id);
                    }}
                    className={`min-h-[36px] shrink-0 rounded-full px-3.5 text-xs font-bold transition active:scale-95 ${
                      active
                        ? 'oxmi-brand-gradient text-white shadow-sm'
                        : 'border border-slate-200 bg-white text-slate-700 dark:border-[#24304A] dark:bg-[#111827] dark:text-[#CBD5E1]'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setEqOpen(true)}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 active:scale-95 dark:border-[#24304A] dark:bg-[#111827] dark:text-[#CBD5E1]"
              >
                <Sliders className="h-3.5 w-3.5 text-[#7C3AED]" />
                EQ{settings.playbackSpeed !== 1 ? ` · ${settings.playbackSpeed}x` : ''}
              </button>
            </div>

            {/* Live Download Queue Banner (shown whenever active/failed/paused!) */}
            {pendingQueue.length > 0 && tab !== 'downloads' && (
              <DownloadQueuePanel
                compact
                items={pendingQueue}
                onOpenAll={() => setTab('downloads')}
                onPauseAll={pauseAllDownloads}
                onResumeAll={resumeAllDownloads}
                onRetryFailed={retryFailedDownloads}
                onPauseOne={pauseDownload}
                onResumeOne={resumeDownload}
                onRetryOne={retryDownload}
                onRemoveOne={removeFromDownloadQueue}
                onClearCompleted={clearCompletedDownloads}
              />
            )}

            {/* TAB 1: DISCOVER */}
            {tab === 'discover' && (
              <div className="space-y-5">
                {/* Personalized "For You" Shelf (YouTube/Instagram-style local taste algorithm) */}
                {(forYouSongs.length > 0 || forYouLoading) && (
                  <section>
                    <div className="mb-2.5 flex items-center justify-between gap-2 px-0.5">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <Sparkles className="h-4 w-4 shrink-0 text-[#7C3AED]" />
                        <h2 className="truncate font-display text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                          Picked For Your Vibe
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => void refreshForYou()}
                        disabled={forYouLoading}
                        className="inline-flex min-h-[28px] shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 text-[10.5px] font-bold text-slate-700 active:scale-95 disabled:opacity-50 dark:border-[#24304A] dark:bg-[#111827] dark:text-[#CBD5E1]"
                      >
                        <RefreshCw className={`h-3 w-3 ${forYouLoading ? 'animate-spin' : ''}`} />
                        Refresh
                      </button>
                    </div>
                    {forYouLoading && forYouSongs.length === 0 ? (
                      <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-8 dark:border-[#24304A] dark:bg-[#111827]">
                        <Loader2 className="h-5 w-5 animate-spin text-[#7C3AED]" />
                      </div>
                    ) : (
                      <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
                        {forYouSongs.map((item, idx) => {
                          const song = item.song;
                          const active = currentSong?.id === song.id;
                          const saved = isSaved(song.id);
                          return (
                            <div
                              key={song.id}
                              className="w-[154px] shrink-0 rounded-2xl border border-slate-200 bg-white p-2 dark:border-[#24304A] dark:bg-[#111827]"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  playQueue(
                                    forYouSongs.map((r) => r.song),
                                    idx
                                  )
                                }
                                className="group block w-full text-left"
                              >
                                <div className="relative aspect-square overflow-hidden rounded-xl bg-slate-200 dark:bg-[#1B253D]">
                                  {song.thumbnailUrl ? (
                                    <img
                                      src={song.thumbnailUrl}
                                      alt={song.title}
                                      className="h-full w-full object-cover"
                                      referrerPolicy="no-referrer"
                                    />
                                  ) : (
                                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#7C3AED]/30 to-[#2563EB]/30 text-[#60A5FA]">
                                      <Music2 className="h-8 w-8" />
                                    </div>
                                  )}
                                  <span className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full oxmi-brand-gradient text-white shadow-lg">
                                    {active && isPlaying ? (
                                      <Pause className="h-3.5 w-3.5" />
                                    ) : (
                                      <Play className="ml-0.5 h-3.5 w-3.5" />
                                    )}
                                  </span>
                                  {saved && (
                                    <span className="absolute left-1.5 top-1.5 flex h-5.5 w-5.5 items-center justify-center rounded-full bg-black/65 text-[#22C55E]">
                                      <BookmarkCheck className="h-3 w-3" />
                                    </span>
                                  )}
                                </div>
                              </button>
                              <div className="mt-2">
                                <p
                                  className={`truncate text-xs font-bold ${
                                    active
                                      ? 'text-[#2563EB] dark:text-[#60A5FA]'
                                      : 'text-slate-900 dark:text-[#F8FAFC]'
                                  }`}
                                >
                                  {song.title}
                                </p>
                                <p className="truncate text-[10.5px] text-slate-500 dark:text-[#94A3B8]">
                                  {song.artist}
                                </p>
                                <p className="mt-1 truncate text-[10px] font-semibold text-[#7C3AED] dark:text-[#A78BFA]">
                                  {item.reason}
                                </p>
                                <div className="mt-1.5 flex items-center justify-between gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      markNotInterested(song);
                                      showToast('Got it — showing fewer songs like this', 'info');
                                    }}
                                    title="Not interested"
                                    aria-label="Not interested"
                                    className="inline-flex h-7 items-center gap-1 rounded-lg bg-slate-100 px-2 text-[10px] font-bold text-slate-600 active:scale-95 dark:bg-[#1B253D] dark:text-[#CBD5E1]"
                                  >
                                    <ThumbsDown className="h-3 w-3" />
                                    Hide
                                  </button>
                                  <div className="flex items-center gap-1">
                                    {!song.isLocal && !saved && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const res = saveSong(song);
                                          const t = getSaveToast(res);
                                          showToast(t.msg, t.type);
                                        }}
                                        aria-label="Download song"
                                        className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#22C55E]/15 text-[#22C55E] active:scale-95"
                                      >
                                        <Download className="h-3.5 w-3.5" />
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => setActionSong({ song })}
                                      aria-label="More options"
                                      className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1B253D]"
                                    >
                                      <MoreVertical className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                )}

                {/* Pinned Offline Playlists (Meld Speed Dial) */}
                {pinnedPlaylists.length > 0 && (
                  <section>
                    <h2 className="mb-2.5 flex items-center gap-1.5 px-0.5 font-display text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                      <Pin className="h-4 w-4 text-[#7C3AED]" />
                      Pinned Playlists
                    </h2>
                    <div className="grid grid-cols-2 gap-2.5">
                      {pinnedPlaylists.map((pl) => (
                        <button
                          key={pl.id}
                          type="button"
                          onClick={() => {
                            setActivePlaylistId(pl.id);
                            setTab('playlists');
                          }}
                          className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-2 text-left active:scale-[0.98] dark:border-[#24304A] dark:bg-[#111827]"
                        >
                          <PlaylistCollage playlist={pl} size={44} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-slate-900 dark:text-[#F8FAFC]">
                              {pl.name}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
                              {pl.songs.length} songs
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                {/* Recently Played */}
                {recentSongs.length > 0 && (
                  <section>
                    <div className="mb-2 flex items-center gap-2 px-0.5">
                      <History className="h-4 w-4 text-[#7C3AED]" />
                      <h2 className="font-display text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                        Recently Played
                      </h2>
                    </div>
                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#111827]">
                      {recentSongs.slice(0, 6).map((song, idx, arr) => (
                        <SongRow
                          key={song.id}
                          song={song}
                          active={currentSong?.id === song.id}
                          playing={currentSong?.id === song.id && isPlaying}
                          savedInfo={getSavedSong(song.id)}
                          bordered={idx > 0}
                          onPlay={() => playQueue(arr, idx)}
                          onDownload={
                            song.isLocal || isSaved(song.id)
                              ? undefined
                              : () => {
                                  const res = saveSong(song);
                                  const t = getSaveToast(res);
                                  showToast(t.msg, t.type);
                                }
                          }
                          onMore={() => setActionSong({ song })}
                        />
                      ))}
                    </div>
                  </section>
                )}

                {/* Online Shelves OR Offline Shortcut */}
                {effectiveOffline ? (
                  <EmptyOfflineCard
                    icon={<CloudOff className="h-7 w-7 text-amber-500" />}
                    title="You're in Offline Mode"
                    subtitle="Online shelves are paused to save data. Listen from Downloads, Local Files, or Playlists."
                    actionLabel="Open Downloads"
                    onAction={() => setTab('downloads')}
                  />
                ) : loadingHome ? (
                  <div className="flex justify-center py-12">
                    <Loader2 className="h-6 w-6 animate-spin text-[#7C3AED]" />
                  </div>
                ) : (
                  sections.map((section) => (
                    <section key={section.title}>
                      <h2 className="mb-2.5 px-0.5 font-display text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                        {section.title}
                      </h2>
                      <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
                        {section.songs.map((song, idx) => {
                          const active = currentSong?.id === song.id;
                          const saved = isSaved(song.id);
                          return (
                            <div key={song.id} className="w-[138px] shrink-0">
                              <button
                                type="button"
                                onClick={() => playQueue(section.songs, idx)}
                                className="group block w-full text-left"
                              >
                                <div className="relative aspect-square overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 dark:border-[#24304A] dark:bg-[#1B253D]">
                                  {song.thumbnailUrl ? (
                                    <img
                                      src={song.thumbnailUrl}
                                      alt={song.title}
                                      className="h-full w-full object-cover"
                                      referrerPolicy="no-referrer"
                                    />
                                  ) : (
                                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#7C3AED]/30 to-[#2563EB]/30 text-[#60A5FA]">
                                      <Music2 className="h-9 w-9" />
                                    </div>
                                  )}
                                  <span
                                    className={`absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full oxmi-brand-gradient text-white shadow-lg ${
                                      active ? 'opacity-100' : 'opacity-90'
                                    }`}
                                  >
                                    {active && isPlaying ? (
                                      <Pause className="h-3.5 w-3.5" />
                                    ) : (
                                      <Play className="ml-0.5 h-3.5 w-3.5" />
                                    )}
                                  </span>
                                  {saved && (
                                    <span className="absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/65 text-[#22C55E]">
                                      <BookmarkCheck className="h-3.5 w-3.5" />
                                    </span>
                                  )}
                                </div>
                              </button>
                              <div className="mt-1.5 flex items-start justify-between gap-1">
                                <button
                                  type="button"
                                  onClick={() => playQueue(section.songs, idx)}
                                  className="min-w-0 flex-1 text-left"
                                >
                                  <p
                                    className={`truncate text-xs font-bold ${
                                      active
                                        ? 'text-[#2563EB] dark:text-[#60A5FA]'
                                        : 'text-slate-900 dark:text-[#F8FAFC]'
                                    }`}
                                  >
                                    {song.title}
                                  </p>
                                  <p className="truncate text-[11px] text-slate-500 dark:text-[#94A3B8]">
                                    {song.artist}
                                  </p>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setActionSong({ song })}
                                  aria-label="More options"
                                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-[#151D30]"
                                >
                                  <MoreVertical className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  ))
                )}

                {/* Endless Infinite-Scroll YouTube Discover Feed */}
                {!effectiveOffline && (
                  <section className="space-y-2.5 pt-1">
                    <div className="flex items-center justify-between gap-2 px-0.5">
                      <div className="min-w-0">
                        <h2 className="flex items-center gap-1.5 font-display text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                          <Music2 className="h-4 w-4 shrink-0 text-[#7C3AED]" />
                          Keep Discovering on YouTube
                        </h2>
                        {discoverTopic && (
                          <p className="truncate text-[11px] text-slate-500 dark:text-[#94A3B8]">
                            {discoverSongs.length} full tracks · Latest: {discoverTopic}
                          </p>
                        )}
                      </div>
                      {discoverSongs.length > 0 && (
                        <button
                          type="button"
                          onClick={() => playQueue(discoverSongs, 0)}
                          className="inline-flex min-h-[30px] shrink-0 items-center gap-1 rounded-full oxmi-brand-gradient px-3 text-[11px] font-bold text-white shadow-sm active:scale-95"
                        >
                          <Play className="h-3 w-3" />
                          Play All
                        </button>
                      )}
                    </div>

                    {discoverSongs.length > 0 && (
                      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#111827]">
                        {discoverSongs.map((song, idx) => (
                          <SongRow
                            key={`${song.id}_${idx}`}
                            song={song}
                            active={currentSong?.id === song.id}
                            playing={currentSong?.id === song.id && isPlaying}
                            savedInfo={getSavedSong(song.id)}
                            bordered={idx > 0}
                            onPlay={() => playQueue(discoverSongs, idx)}
                            onDownload={
                              song.isLocal || isSaved(song.id)
                                ? undefined
                                : () => {
                                    const res = saveSong(song);
                                    const t = getSaveToast(res);
                                    showToast(t.msg, t.type);
                                  }
                            }
                            onMore={() => setActionSong({ song })}
                          />
                        ))}
                      </div>
                    )}

                    {/* Infinite-scroll sentinel */}
                    <div ref={discoverSentinelRef} className="flex flex-col items-center justify-center gap-2 py-5">
                      {discoverLoading ? (
                        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-[#94A3B8]">
                          <Loader2 className="h-4 w-4 animate-spin text-[#7C3AED]" />
                          Loading more YouTube songs...
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void loadMoreDiscover()}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 transition hover:border-[#7C3AED] active:scale-95 dark:border-[#24304A] dark:bg-[#111827] dark:text-[#CBD5E1]"
                        >
                          <RefreshCw className="h-3.5 w-3.5 text-[#7C3AED]" />
                          {discoverError ? 'Retry loading more songs' : 'Load more YouTube songs'}
                        </button>
                      )}
                    </div>
                  </section>
                )}
              </div>
            )}

            {/* TAB 2: DOWNLOADS (Meld DownloadsScreen) */}
            {tab === 'downloads' && (
              <div className="space-y-4">
                {pendingQueue.length > 0 && (
                  <DownloadQueuePanel
                    items={pendingQueue}
                    onPauseAll={pauseAllDownloads}
                    onResumeAll={resumeAllDownloads}
                    onRetryFailed={retryFailedDownloads}
                    onPauseOne={pauseDownload}
                    onResumeOne={resumeDownload}
                    onRetryOne={retryDownload}
                    onRemoveOne={removeFromDownloadQueue}
                    onClearCompleted={clearCompletedDownloads}
                  />
                )}

                <OfflineListToolbar
                  count={savedSongs.length}
                  sortMode={sortMode}
                  onSortChange={setSortMode}
                  onPlayAll={
                    savedSongs.length > 0
                      ? () => playQueue(sortSongs(savedSongs.map((s) => s.song), sortMode, savedSizeMap), 0)
                      : undefined
                  }
                  onShuffle={
                    savedSongs.length > 0
                      ? () => {
                          const list = [...savedSongs.map((s) => s.song)].sort(() => Math.random() - 0.5);
                          playQueue(list, 0);
                        }
                      : undefined
                  }
                  extraAction={
                    likedSongs.length > 0
                      ? {
                          label: 'Download Liked',
                          onClick: () => {
                            const added = enqueueManyDownloads(likedSongs);
                            showToast(
                              added > 0
                                ? `Queued ${added} liked songs for offline`
                                : 'All liked songs are already downloaded or queued',
                              'info'
                            );
                          },
                        }
                      : undefined
                  }
                />

                {savedSongs.length === 0 ? (
                  <EmptyOfflineCard
                    icon={<Download className="h-7 w-7 text-[#22C55E]" />}
                    title="No offline downloads yet"
                    subtitle="Tap the download button on any song or download your Liked Songs to listen without internet."
                    actionLabel="Import Local Files"
                    onAction={triggerLocalImport}
                  />
                ) : (
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#111827]">
                    {sortSongs(
                      savedSongs.map((s) => s.song),
                      sortMode,
                      savedSizeMap
                    ).map((song, idx, arr) => (
                      <SongRow
                        key={song.id}
                        song={song}
                        active={currentSong?.id === song.id}
                        playing={currentSong?.id === song.id && isPlaying}
                        savedInfo={getSavedSong(song.id)}
                        bordered={idx > 0}
                        onPlay={() => playQueue(arr, idx)}
                        onMore={() => setActionSong({ song })}
                      />
                    ))}
                  </div>
                )}

                {pausedCount > 0 && (
                  <p className="text-center text-[11px] text-slate-500 dark:text-[#94A3B8]">
                    {pausedCount} download{pausedCount === 1 ? '' : 's'} paused.
                  </p>
                )}
              </div>
            )}

            {/* TAB 3: LOCAL DEVICE FILES (Meld LocalFilesContent) */}
            {tab === 'local' && (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={triggerLocalImport}
                  className="flex min-h-[64px] w-full items-center justify-between gap-3 rounded-2xl border border-dashed border-[#7C3AED]/60 bg-[#7C3AED]/8 px-4 py-3 text-left transition active:scale-[0.99]"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl oxmi-brand-gradient text-white shadow-md">
                      <FilePlus2 className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                        Import songs from phone storage
                      </p>
                      <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                        MP3, M4A, WAV, FLAC, OGG{settings.includeLocalVideos ? ' + MP4/WebM videos' : ''}
                      </p>
                    </div>
                  </div>
                  <Plus className="h-5 w-5 shrink-0 text-[#7C3AED]" />
                </button>

                <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-[#24304A] dark:bg-[#111827]">
                  <span className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-[#CBD5E1]">
                    <Video className="h-4 w-4 text-[#7C3AED]" />
                    Include music videos as audio
                  </span>
                  <button
                    type="button"
                    onClick={() => updateSettings({ includeLocalVideos: !settings.includeLocalVideos })}
                    className={`relative inline-flex h-6 w-11 rounded-full transition-colors ${
                      settings.includeLocalVideos ? 'bg-[#7C3AED]' : 'bg-slate-300 dark:bg-[#24304A]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                        settings.includeLocalVideos ? 'translate-x-5.5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>

                <OfflineListToolbar
                  count={localSongs.length}
                  sortMode={sortMode}
                  onSortChange={setSortMode}
                  onPlayAll={
                    localSongs.length > 0
                      ? () => playQueue(sortSongs(localSongs, sortMode), 0)
                      : undefined
                  }
                  onShuffle={
                    localSongs.length > 0
                      ? () => playQueue([...localSongs].sort(() => Math.random() - 0.5), 0)
                      : undefined
                  }
                />

                {localSongs.length === 0 ? (
                  <EmptyOfflineCard
                    icon={<FolderOpen className="h-7 w-7 text-[#7C3AED]" />}
                    title="No local audio imported"
                    subtitle="Import songs from your Android storage to play 100% offline with full 5-band Equalizer, speed & custom cover art."
                    actionLabel="Choose Audio Files"
                    onAction={triggerLocalImport}
                  />
                ) : (
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#111827]">
                    {sortSongs(localSongs, sortMode).map((song, idx, arr) => (
                      <SongRow
                        key={song.id}
                        song={song}
                        active={currentSong?.id === song.id}
                        playing={currentSong?.id === song.id && isPlaying}
                        bordered={idx > 0}
                        onPlay={() => playQueue(arr, idx)}
                        onMore={() => setActionSong({ song })}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: OFFLINE PLAYLISTS */}
            {tab === 'playlists' && (
              activePlaylist ? (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => setActivePlaylistId(null)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-[#CBD5E1]"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    All Playlists
                  </button>

                  <div className="flex items-center gap-4 rounded-3xl border border-slate-200 bg-white p-4 dark:border-[#24304A] dark:bg-[#111827]">
                    <PlaylistCollage playlist={activePlaylist} size={76} />
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate font-display text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                        {activePlaylist.name}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                        {activePlaylist.songs.length} tracks · Offline playlist
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => setAddSongsPlaylist(activePlaylist)}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-xl oxmi-brand-gradient px-2.5 text-[11px] font-bold text-white active:scale-95"
                        >
                          <Plus className="h-3 w-3" />
                          Add Songs
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            togglePinPlaylist(activePlaylist.id);
                            showToast(
                              activePlaylist.pinned ? 'Unpinned playlist' : 'Pinned to Discover',
                              'info'
                            );
                          }}
                          className={`inline-flex min-h-[32px] items-center gap-1 rounded-xl px-2.5 text-[11px] font-bold ${
                            activePlaylist.pinned
                              ? 'bg-[#7C3AED] text-white'
                              : 'bg-slate-100 text-slate-700 dark:bg-[#1B253D] dark:text-[#CBD5E1]'
                          }`}
                        >
                          <Pin className="h-3 w-3" />
                          {activePlaylist.pinned ? 'Pinned' : 'Pin'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRenameTarget(activePlaylist);
                            setRenameText(activePlaylist.name);
                          }}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-xl bg-slate-100 px-2.5 text-[11px] font-bold text-slate-700 dark:bg-[#1B253D] dark:text-[#CBD5E1]"
                        >
                          <Edit3 className="h-3 w-3" />
                          Rename
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletePlaylistTarget(activePlaylist)}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-xl bg-red-500/10 px-2.5 text-[11px] font-bold text-[#EF4444]"
                        >
                          <Trash2 className="h-3 w-3" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>

                  {activePlaylist.songs.length > 0 && (
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => playQueue(activePlaylist.songs, 0)}
                        className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl oxmi-brand-gradient text-xs font-bold text-white"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Play All
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          playQueue([...activePlaylist.songs].sort(() => Math.random() - 0.5), 0)
                        }
                        className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white text-xs font-bold text-slate-800 dark:border-[#24304A] dark:bg-[#111827] dark:text-[#F8FAFC]"
                      >
                        <Shuffle className="h-3.5 w-3.5" />
                        Shuffle
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const added = downloadPlaylist(activePlaylist.id);
                          showToast(
                            added > 0
                              ? `Queued ${added} tracks for offline download`
                              : 'All tracks already saved or local',
                            'info'
                          );
                        }}
                        className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl border border-[#22C55E]/40 bg-[#22C55E]/10 text-xs font-bold text-[#22C55E]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Save All
                      </button>
                    </div>
                  )}

                  {activePlaylist.songs.length === 0 ? (
                    <EmptyOfflineCard
                      icon={<ListPlus className="h-7 w-7 text-[#2563EB] dark:text-[#60A5FA]" />}
                      title="Playlist is empty"
                      subtitle="Add songs from Downloads, Liked, Local files, or search online."
                      actionLabel="Add Songs"
                      onAction={() => setAddSongsPlaylist(activePlaylist)}
                    />
                  ) : (
                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#111827]">
                      {activePlaylist.songs.map((song, idx, arr) => (
                        <SongRow
                          key={`${song.id}_${idx}`}
                          song={song}
                          active={currentSong?.id === song.id}
                          playing={currentSong?.id === song.id && isPlaying}
                          savedInfo={getSavedSong(song.id)}
                          bordered={idx > 0}
                          onPlay={() => playQueue(arr, idx)}
                          onMore={() =>
                            setActionSong({
                              song,
                              onRemoveFromPlaylist: () => {
                                removeSongFromPlaylist(activePlaylist.id, song.id);
                                showToast('Removed from playlist', 'info');
                              },
                            })
                          }
                        />
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => setNewPlaylistOpen(true)}
                    className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl oxmi-brand-gradient text-sm font-bold text-white shadow-lg shadow-[#7C3AED]/20 active:scale-[0.99]"
                  >
                    <Plus className="h-4.5 w-4.5" />
                    Create Offline Playlist
                  </button>

                  {playlists.length === 0 ? (
                    <EmptyOfflineCard
                      icon={<ListMusic className="h-7 w-7 text-[#2563EB] dark:text-[#60A5FA]" />}
                      title="No offline playlists yet"
                      subtitle="Group downloaded songs, local files, and favorites into custom playlists that stay saved offline."
                    />
                  ) : (
                    <div className="space-y-2.5">
                      {playlists.map((pl) => (
                        <button
                          key={pl.id}
                          type="button"
                          onClick={() => setActivePlaylistId(pl.id)}
                          className="flex w-full items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-3 text-left active:scale-[0.99] dark:border-[#24304A] dark:bg-[#111827]"
                        >
                          <PlaylistCollage playlist={pl} size={56} />
                          <div className="min-w-0 flex-1">
                            <p className="flex items-center gap-1.5 truncate text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                              {pl.pinned && <Pin className="h-3.5 w-3.5 text-[#7C3AED]" />}
                              <span className="truncate">{pl.name}</span>
                            </p>
                            <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                              {pl.songs.length} tracks
                            </p>
                          </div>
                          <ArrowLeft className="h-4 w-4 rotate-180 text-slate-400" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            )}

            {/* TAB 5: LIKED SONGS */}
            {tab === 'liked' && (
              <div className="space-y-4">
                <OfflineListToolbar
                  count={likedSongs.length}
                  sortMode={sortMode}
                  onSortChange={setSortMode}
                  onPlayAll={
                    likedSongs.length > 0
                      ? () => playQueue(sortSongs(likedSongs, sortMode, savedSizeMap), 0)
                      : undefined
                  }
                  onShuffle={
                    likedSongs.length > 0
                      ? () => playQueue([...likedSongs].sort(() => Math.random() - 0.5), 0)
                      : undefined
                  }
                  extraAction={
                    likedSongs.length > 0
                      ? {
                          label: 'Download All',
                          onClick: () => {
                            const added = enqueueManyDownloads(likedSongs);
                            showToast(
                              added > 0
                                ? `Added ${added} songs to download queue`
                                : 'Already downloaded or queued',
                              'success'
                            );
                          },
                        }
                      : undefined
                  }
                />

                {likedSongs.length === 0 ? (
                  <EmptyOfflineCard
                    icon={<Heart className="h-7 w-7 text-[#EF4444]" />}
                    title="No liked songs yet"
                    subtitle="Tap the heart icon on any track to save it here."
                  />
                ) : (
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#111827]">
                    {sortSongs(likedSongs, sortMode, savedSizeMap).map((song, idx, arr) => (
                      <SongRow
                        key={song.id}
                        song={song}
                        active={currentSong?.id === song.id}
                        playing={currentSong?.id === song.id && isPlaying}
                        savedInfo={getSavedSong(song.id)}
                        bordered={idx > 0}
                        onPlay={() => playQueue(arr, idx)}
                        onDownload={
                          song.isLocal || isSaved(song.id)
                            ? undefined
                            : () => {
                                const res = saveSong(song);
                                const t = getSaveToast(res);
                                showToast(t.msg, t.type);
                              }
                        }
                        onMore={() => setActionSong({ song })}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 6: OFFLINE LISTENING STATS (Meld StatsScreen) */}
            {tab === 'stats' && <OfflineStatsPanel stats={stats} storageTotal={
              storageBreakdown.downloadsBytes + storageBreakdown.localBytes + storageBreakdown.cacheBytes
            } onPlay={(songs, idx) => playQueue(songs, idx)} />}
          </>
        )}
      </div>

      {/* Create Playlist Sheet with multi-select song picker */}
      <PlaylistSongPickerSheet
        open={newPlaylistOpen}
        mode="create"
        onClose={() => setNewPlaylistOpen(false)}
        onCreate={(name, desc, songs) => {
          const created = createPlaylist(name, desc, songs);
          setActivePlaylistId(created.id);
          setTab('playlists');
          showToast(
            songs.length > 0
              ? `Created "${created.name}" with ${songs.length} ${songs.length === 1 ? 'song' : 'songs'}`
              : `Created "${created.name}"`,
            'success'
          );
        }}
      />

      {/* Bulk Add Songs to existing playlist */}
      <PlaylistSongPickerSheet
        open={Boolean(addSongsPlaylist)}
        mode="add"
        targetPlaylist={addSongsPlaylist}
        onClose={() => setAddSongsPlaylist(null)}
        onAddSongs={(playlistId, songs) => {
          const added = addSongsToPlaylist(playlistId, songs);
          showToast(
            added > 0
              ? `Added ${added} ${added === 1 ? 'song' : 'songs'} to playlist`
              : 'Selected songs are already in this playlist',
            'success'
          );
        }}
      />

      {/* Rename Playlist Sheet */}
      <AndroidSheet
        open={Boolean(renameTarget)}
        onClose={() => setRenameTarget(null)}
        title="Rename Playlist"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!renameTarget || !renameText.trim()) return;
            renamePlaylist(renameTarget.id, renameText);
            setRenameTarget(null);
            showToast('Playlist renamed', 'success');
          }}
          className="space-y-4"
        >
          <input
            type="text"
            value={renameText}
            onChange={(e) => setRenameText(e.target.value)}
            autoFocus
            className="min-h-[48px] w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
          />
          <button
            type="submit"
            disabled={!renameText.trim()}
            className="min-h-[48px] w-full rounded-2xl oxmi-brand-gradient text-sm font-bold text-white disabled:opacity-40"
          >
            Save Name
          </button>
        </form>
      </AndroidSheet>

      <ConfirmSheet
        open={Boolean(deletePlaylistTarget)}
        title="Delete playlist?"
        message={`Delete "${deletePlaylistTarget?.name ?? ''}"? Your downloaded and local song files will remain safe.`}
        confirmLabel="Delete"
        danger
        onClose={() => setDeletePlaylistTarget(null)}
        onConfirm={() => {
          if (deletePlaylistTarget) {
            deletePlaylist(deletePlaylistTarget.id);
            setActivePlaylistId(null);
            showToast('Playlist deleted', 'info');
          }
        }}
      />

      <EqualizerSpeedSheet open={eqOpen} onClose={() => setEqOpen(false)} />
      <SongActionSheet
        song={actionSong?.song ?? null}
        savedInfo={actionSong ? getSavedSong(actionSong.song.id) : undefined}
        onClose={() => setActionSong(null)}
        onAddToPlaylist={(s) => setPlaylistPickSong(s)}
        onEditLocal={(s) => setEditLocalSong(s)}
        onRemoveFromPlaylist={actionSong?.onRemoveFromPlaylist}
      />
      <PlaylistPickerSheet song={playlistPickSong} onClose={() => setPlaylistPickSong(null)} />
      <LocalSongEditorSheet song={editLocalSong} onClose={() => setEditLocalSong(null)} />
    </div>
  );
}

function DownloadQueuePanel({
  items,
  compact = false,
  onOpenAll,
  onPauseAll,
  onResumeAll,
  onRetryFailed,
  onPauseOne,
  onResumeOne,
  onRetryOne,
  onRemoveOne,
  onClearCompleted,
}: {
  items: DownloadQueueItem[];
  compact?: boolean;
  onOpenAll?: () => void;
  onPauseAll: () => void;
  onResumeAll: () => void;
  onRetryFailed: () => void;
  onPauseOne: (id: string) => void;
  onResumeOne: (id: string) => void;
  onRetryOne: (id: string) => void;
  onRemoveOne: (id: string) => void;
  onClearCompleted: () => void;
}) {
  const hasRunning = items.some((i) => i.state === 'running' || i.state === 'queued');
  const hasPaused = items.some((i) => i.state === 'paused');
  const hasFailed = items.some((i) => i.state === 'failed');
  const shown = compact ? items.slice(0, 2) : items;

  return (
    <section className="overflow-hidden rounded-2xl border border-[#2563EB]/30 bg-white dark:bg-[#111827]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-3.5 py-2.5 dark:border-[#1E2942]">
        <div className="flex items-center gap-2">
          <Download className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]" />
          <span className="text-xs font-extrabold text-slate-900 dark:text-[#F8FAFC]">
            Download Queue ({items.length})
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {hasFailed && (
            <button
              type="button"
              onClick={onRetryFailed}
              className="rounded-lg bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-600 dark:text-amber-300"
            >
              Retry
            </button>
          )}
          {hasRunning ? (
            <button
              type="button"
              onClick={onPauseAll}
              className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:bg-[#1B253D] dark:text-[#CBD5E1]"
            >
              Pause All
            </button>
          ) : hasPaused ? (
            <button
              type="button"
              onClick={onResumeAll}
              className="rounded-lg bg-[#22C55E]/15 px-2.5 py-1 text-[11px] font-bold text-[#22C55E]"
            >
              Resume All
            </button>
          ) : null}
          {!compact && (
            <button
              type="button"
              onClick={onClearCompleted}
              className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-500 dark:bg-[#1B253D]"
            >
              Clean
            </button>
          )}
          {compact && onOpenAll && (
            <button
              type="button"
              onClick={onOpenAll}
              className="rounded-lg bg-[#2563EB]/15 px-2.5 py-1 text-[11px] font-bold text-[#2563EB] dark:text-[#60A5FA]"
            >
              View
            </button>
          )}
        </div>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-[#1E2942]">
        {shown.map((item) => (
          <div key={item.song.id} className="flex items-center gap-3 px-3.5 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-slate-900 dark:text-[#F8FAFC]">
                {item.song.title}
              </p>
              <div className="mt-1 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-[#1B253D]">
                  <div
                    className={`h-full transition-all ${
                      item.state === 'failed'
                        ? 'bg-[#EF4444]'
                        : item.state === 'paused'
                          ? 'bg-amber-500'
                          : 'bg-[#22C55E]'
                    }`}
                    style={{ width: `${Math.max(4, item.progress)}%` }}
                  />
                </div>
                <span className="shrink-0 tabular-nums text-[10px] font-bold text-slate-500 dark:text-[#94A3B8]">
                  {item.state === 'running'
                    ? item.downloadedBytes > 0
                      ? `${item.progress}% · ${formatBytes(item.downloadedBytes)}${item.totalBytes > 0 ? ` / ${formatBytes(item.totalBytes)}` : ''}`
                      : `${item.progress}%`
                    : item.state === 'failed'
                      ? 'Failed'
                      : item.state === 'paused'
                        ? 'Paused'
                        : 'Queued'}
                </span>
              </div>
              {item.state === 'failed' && item.error && (
                <p className="mt-0.5 flex items-center gap-1 text-[10px] text-[#EF4444]">
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  <span className="truncate">{item.error}</span>
                </p>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {item.state === 'running' || item.state === 'queued' ? (
                <button
                  type="button"
                  onClick={() => onPauseOne(item.song.id)}
                  aria-label="Pause download"
                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-[#1B253D] dark:text-[#CBD5E1]"
                >
                  <Pause className="h-3.5 w-3.5" />
                </button>
              ) : item.state === 'paused' ? (
                <button
                  type="button"
                  onClick={() => onResumeOne(item.song.id)}
                  aria-label="Resume download"
                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#22C55E]/15 text-[#22C55E]"
                >
                  <Play className="ml-0.5 h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onRetryOne(item.song.id)}
                  aria-label="Retry download"
                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-300"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onRemoveOne(item.song.id)}
                aria-label="Remove from queue"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1B253D]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function OfflineListToolbar({
  count,
  sortMode,
  onSortChange,
  onPlayAll,
  onShuffle,
  extraAction,
}: {
  count: number;
  sortMode: OfflineSortOption;
  onSortChange: (m: OfflineSortOption) => void;
  onPlayAll?: () => void;
  onShuffle?: () => void;
  extraAction?: { label: string; onClick: () => void };
}) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="tabular-nums text-xs font-bold text-slate-500 dark:text-[#94A3B8]">
          {count} {count === 1 ? 'track' : 'tracks'}
        </span>
        <div className="flex items-center gap-1.5">
          <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
          <select
            value={sortMode}
            onChange={(e) => onSortChange(e.target.value as OfflineSortOption)}
            className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 dark:border-[#24304A] dark:bg-[#111827] dark:text-[#CBD5E1]"
          >
            <option value="recent">Recent</option>
            <option value="title">Title</option>
            <option value="artist">Artist</option>
            <option value="duration">Duration</option>
            <option value="size">Size</option>
          </select>
        </div>
      </div>

      {(onPlayAll || onShuffle || extraAction) && (
        <div className="flex flex-wrap gap-2">
          {onPlayAll && (
            <button
              type="button"
              onClick={onPlayAll}
              className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-2xl oxmi-brand-gradient px-3 text-xs font-bold text-white active:scale-95"
            >
              <Play className="h-3.5 w-3.5" />
              Play All
            </button>
          )}
          {onShuffle && (
            <button
              type="button"
              onClick={onShuffle}
              className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800 active:scale-95 dark:border-[#24304A] dark:bg-[#111827] dark:text-[#F8FAFC]"
            >
              <Shuffle className="h-3.5 w-3.5" />
              Shuffle
            </button>
          )}
          {extraAction && (
            <button
              type="button"
              onClick={extraAction.onClick}
              className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-2xl border border-[#22C55E]/40 bg-[#22C55E]/10 px-3 text-xs font-bold text-[#22C55E] active:scale-95"
            >
              <Download className="h-3.5 w-3.5" />
              {extraAction.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function OfflineStatsPanel({
  stats,
  storageTotal,
  onPlay,
}: {
  stats: ReturnType<typeof useMusic>['stats'];
  storageTotal: number;
  onPlay: (songs: MusicSong[], idx: number) => void;
}) {
  const entries = Object.values(stats.tracks).sort(
    (a, b) => b.totalSeconds - a.totalSeconds || b.playCount - a.playCount
  );
  const topTracks = entries.slice(0, 10);
  const artistMap = new Map<string, { artist: string; seconds: number; plays: number }>();
  for (const e of entries) {
    const cur = artistMap.get(e.song.artist) ?? { artist: e.song.artist, seconds: 0, plays: 0 };
    cur.seconds += e.totalSeconds;
    cur.plays += e.playCount;
    artistMap.set(e.song.artist, cur);
  }
  const topArtists = Array.from(artistMap.values())
    .sort((a, b) => b.seconds - a.seconds || b.plays - a.plays)
    .slice(0, 5);

  const totalMins = Math.round(stats.totalSeconds / 60);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2.5">
        <StatTile label="Plays" value={String(stats.totalPlays)} />
        <StatTile label="Minutes" value={String(totalMins)} />
        <StatTile label="Offline" value={formatBytes(storageTotal)} />
      </div>

      {topArtists.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-[#24304A] dark:bg-[#111827]">
          <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC]">
            <BarChart3 className="h-4 w-4 text-[#7C3AED]" />
            Top Artists
          </h3>
          <div className="space-y-2.5">
            {topArtists.map((a, idx) => (
              <div key={a.artist} className="flex items-center justify-between text-xs">
                <span className="truncate font-semibold text-slate-800 dark:text-[#F8FAFC]">
                  {idx + 1}. {a.artist}
                </span>
                <span className="shrink-0 tabular-nums text-slate-500 dark:text-[#94A3B8]">
                  {a.plays} plays · {Math.round(a.seconds / 60)}m
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {topTracks.length === 0 ? (
        <EmptyOfflineCard
          icon={<BarChart3 className="h-7 w-7 text-[#22C55E]" />}
          title="No listening stats yet"
          subtitle="Play songs online or offline and your local listening stats will appear here."
        />
      ) : (
        <section>
          <h3 className="mb-2 px-0.5 font-display text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC]">
            Most Played Tracks
          </h3>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#111827]">
            {topTracks.map((entry, idx) => (
              <button
                key={entry.song.id}
                type="button"
                onClick={() => onPlay(topTracks.map((t) => t.song), idx)}
                className={`flex min-h-[58px] w-full items-center gap-3 px-4 py-2 text-left active:bg-slate-50 dark:active:bg-[#1B253D] ${
                  idx > 0 ? 'border-t border-slate-100 dark:border-[#1E2942]' : ''
                }`}
              >
                <span className="w-5 tabular-nums text-xs font-extrabold text-[#7C3AED]">
                  {idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-900 dark:text-[#F8FAFC]">
                    {entry.song.title}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-[#94A3B8]">
                    {entry.song.artist}
                  </p>
                </div>
                <span className="shrink-0 tabular-nums text-[11px] font-bold text-slate-500 dark:text-[#94A3B8]">
                  {entry.playCount}x · {Math.round(entry.totalSeconds / 60)}m
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center dark:border-[#24304A] dark:bg-[#111827]">
      <p className="tabular-nums font-display text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC]">
        {value}
      </p>
      <p className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">{label}</p>
    </div>
  );
}

function PlaylistCollage({ playlist, size = 56 }: { playlist: OfflinePlaylist; size?: number }) {
  const thumbs = playlist.songs.map((s) => s.thumbnailUrl).filter(Boolean).slice(0, 4) as string[];
  return (
    <div
      style={{ width: size, height: size }}
      className="shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 dark:border-[#24304A] dark:bg-[#1B253D]"
    >
      {thumbs.length >= 4 ? (
        <div className="grid h-full w-full grid-cols-2 grid-rows-2">
          {thumbs.map((src, i) => (
            <img key={i} src={src} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
          ))}
        </div>
      ) : thumbs.length >= 1 ? (
        <img src={thumbs[0]} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#7C3AED]/25 to-[#2563EB]/25 text-[#60A5FA]">
          <ListMusic className="h-5 w-5" />
        </div>
      )}
    </div>
  );
}

function EmptyOfflineCard({
  icon,
  title,
  subtitle,
  actionLabel,
  onAction,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center rounded-3xl border border-slate-200 bg-white px-6 py-10 text-center dark:border-[#24304A] dark:bg-[#111827]">
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 dark:bg-[#151D30]">
        {icon}
      </div>
      <h3 className="font-display text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC]">
        {title}
      </h3>
      <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500 dark:text-[#94A3B8]">
        {subtitle}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 min-h-[42px] rounded-2xl oxmi-brand-gradient px-5 text-xs font-bold text-white active:scale-95"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

function SongRow({
  song,
  active,
  playing,
  savedInfo,
  bordered,
  onPlay,
  onDownload,
  onMore,
}: {
  song: MusicSong;
  active: boolean;
  playing: boolean;
  savedInfo?: SavedSong;
  bordered: boolean;
  onPlay: () => void;
  onDownload?: () => void;
  onMore?: () => void;
}) {
  return (
    <div
      className={`flex min-h-[60px] w-full items-center gap-2.5 px-3 py-2 transition ${
        bordered ? 'border-t border-slate-100 dark:border-[#1E2942]' : ''
      } ${active ? 'bg-[#7C3AED]/6' : ''}`}
    >
      <button
        type="button"
        onClick={onPlay}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-slate-200 dark:bg-[#1B253D]">
          <OfflineArtwork
            songId={song.id}
            src={song.thumbnailUrl}
            alt={song.title}
            className="h-full w-full object-cover"
            fallback={
              <div className="flex h-full w-full items-center justify-center text-[#60A5FA]">
                {song.isVideo ? <Video className="h-5 w-5" /> : <Music2 className="h-5 w-5" />}
              </div>
            }
          />
          {active && playing && (
            <span className="absolute inset-0 flex items-end justify-center gap-0.5 bg-black/45 pb-2">
              <span className="h-2 w-0.5 animate-pulse bg-white" />
              <span className="h-4 w-0.5 animate-pulse bg-[#A78BFA]" />
              <span className="h-2.5 w-0.5 animate-pulse bg-[#60A5FA]" />
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p
            className={`truncate text-sm font-bold ${
              active ? 'text-[#2563EB] dark:text-[#60A5FA]' : 'text-slate-900 dark:text-[#F8FAFC]'
            }`}
          >
            {song.title}
          </p>
          <p className="flex items-center gap-1.5 truncate text-xs text-slate-500 dark:text-[#94A3B8]">
            <span className="truncate">{song.artist}</span>
            {song.durationSeconds ? (
              <span className="shrink-0 tabular-nums">
                · {DateFormatter.formatSeconds(song.durationSeconds)}
              </span>
            ) : null}
            {song.isLocal && (
              <span className="shrink-0 rounded bg-[#7C3AED]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#7C3AED] dark:text-[#A78BFA]">
                {song.isVideo ? 'VIDEO' : 'LOCAL'}
              </span>
            )}
            {!song.isLocal && savedInfo && (
              <span
                className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold ${
                  savedInfo.assetKind === 'full_audio'
                    ? 'bg-[#22C55E]/15 text-[#22C55E]'
                    : 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                }`}
              >
                {savedInfo.assetKind === 'full_audio'
                  ? `FULL · ${formatBytes(savedInfo.fileSizeBytes)}`
                  : '30s PREVIEW'}
              </span>
            )}
          </p>
        </div>
      </button>

      <div className="flex shrink-0 items-center">
        {onDownload && (
          <button
            type="button"
            onClick={onDownload}
            aria-label="Download offline"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 active:bg-slate-100 dark:active:bg-[#1B253D]"
          >
            <Download className="h-4 w-4" />
          </button>
        )}
        {onMore && (
          <button
            type="button"
            onClick={onMore}
            aria-label="More options"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 active:bg-slate-100 dark:active:bg-[#1B253D]"
          >
            <MoreVertical className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

export function MusicMiniPlayer() {
  const {
    currentSong,
    playbackSource,
    isPlaying,
    isBuffering,
    positionSec,
    durationSec,
    settings,
    togglePlay,
    next,
    previous,
    stopAndClear,
    setPlayerOpen,
  } = useMusic();

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  if (!currentSong) return null;
  const pct = durationSec > 0 ? Math.min(100, (positionSec / durationSec) * 100) : 0;
  const themeClass =
    settings.playerTheme === 'oled'
      ? 'dark oxmi-oled-surface border-white/10'
      : settings.playerTheme === 'cyberpunk'
        ? 'dark oxmi-cyber-surface border-[#00F0FF]/30'
        : settings.playerTheme === 'glass'
          ? 'dark oxmi-glass-surface border-white/15'
          : 'border-slate-200 bg-white/95 dark:border-[#24304A] dark:bg-[#111827]/95';

  return (
    <div
      className={`relative overflow-hidden border-t backdrop-blur-md ${themeClass}`}
      onTouchStart={(e) => {
        if (!settings.swipeGestures) return;
        const t = e.touches[0];
        if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
      }}
      onTouchEnd={(e) => {
        if (!settings.swipeGestures || !touchStartRef.current) return;
        const t = e.changedTouches[0];
        const start = touchStartRef.current;
        touchStartRef.current = null;
        if (!t) return;
        const dx = t.clientX - start.x;
        const dy = t.clientY - start.y;
        if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          if (dx < 0) next();
          else previous();
        }
      }}
    >
      <div className="relative z-10 h-0.5 w-full bg-slate-200 dark:bg-white/15">
        <div
          className="h-full oxmi-brand-gradient transition-[width] duration-150"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="relative z-10 flex items-center gap-2.5 px-3 py-2">
        <button
          type="button"
          onClick={() => setPlayerOpen(true)}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-slate-200 dark:bg-[#1B253D]">
            <OfflineArtwork
              songId={currentSong.id}
              src={currentSong.thumbnailUrl}
              alt={currentSong.title}
              className="h-full w-full object-cover"
              fallback={
                <div className="flex h-full w-full items-center justify-center text-[#60A5FA]">
                  <Music2 className="h-5 w-5" />
                </div>
              }
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-slate-900 dark:text-[#F8FAFC]">
              {currentSong.title}
            </p>
            <p className="flex items-center gap-1.5 truncate text-xs text-slate-500 dark:text-[#94A3B8]">
              <span className="truncate">{currentSong.artist}</span>
              {(playbackSource === 'offline_download' ||
                playbackSource === 'offline_cache' ||
                playbackSource === 'local') && (
                <span className="shrink-0 rounded bg-[#22C55E]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#22C55E]">
                  {playbackSource === 'local' ? 'LOCAL' : 'OFFLINE'}
                </span>
              )}
            </p>
          </div>
        </button>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="flex h-10 w-10 items-center justify-center rounded-full oxmi-brand-gradient text-white shadow-sm active:scale-95"
          >
            {isBuffering ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : isPlaying ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="ml-0.5 h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next track"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-700 active:bg-slate-100 dark:text-[#F8FAFC] dark:active:bg-[#1B253D]"
          >
            <SkipForward className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={stopAndClear}
            aria-label="Close player"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 active:bg-slate-100 dark:text-[#94A3B8] dark:active:bg-[#1B253D]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function FullPlayerModal() {
  const {
    queue,
    currentSong,
    playbackSource,
    isPlaying,
    isBuffering,
    positionSec,
    durationSec,
    shuffleEnabled,
    repeatMode,
    error,
    playerOpen,
    equalizer,
    audioLab,
    settings,
    setPlayerOpen,
    registerYtSlot,
    togglePlay,
    seek,
    next,
    previous,
    seekToIndex,
    setShuffle,
    cycleRepeat,
    stopAndClear,
    isLiked,
    toggleLike,
    isSaved,
    getSavedSong,
    saveSong,
    removeSavedSong,
    sleepMode,
    sleepEndsAt,
    setSleepTimer,
    setSleepTimerAt,
    getLyricsFor,
    getLyricsOffset,
    setLyricsOffset,
  } = useMusic();
  const { showToast } = useOxmi();

  const [showLyrics, setShowLyrics] = useState(false);
  const [lyricsFullscreen, setLyricsFullscreen] = useState(false);
  const [showQueue, setShowQueue] = useState(false);
  const [showSleep, setShowSleep] = useState(false);
  const [sleepCustomOpen, setSleepCustomOpen] = useState(false);
  const [sleepCustomTab, setSleepCustomTab] = useState<'duration' | 'clock'>('duration');
  const [customHours, setCustomHours] = useState(0);
  const [customMinutes, setCustomMinutes] = useState(25);
  const [customClockTime, setCustomClockTime] = useState(() => {
    const d = new Date(Date.now() + 30 * 60 * 1000);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  });
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [eqOpen, setEqOpen] = useState(false);
  const [audioLabOpen, setAudioLabOpen] = useState(false);
  const [shareCardOpen, setShareCardOpen] = useState(false);
  const [lyricsEditorOpen, setLyricsEditorOpen] = useState(false);
  const [playlistPickOpen, setPlaylistPickOpen] = useState(false);
  const [lyricsRaw, setLyricsRaw] = useState<string | null>(null);
  const [lyricsLoading, setLyricsLoading] = useState(false);
  const artSwipeRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (sleepMode !== 'minutes' || !sleepEndsAt) return;
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [sleepMode, sleepEndsAt]);

  const lyricsForIdRef = useRef<string | null>(null);
  const lyricsReqSeqRef = useRef(0);
  const ytContainerRef = useRef<HTMLDivElement | null>(null);
  const modalScrollRef = useRef<HTMLDivElement | null>(null);
  const modalHeaderRef = useRef<HTMLElement | null>(null);

  const loadLyrics = React.useCallback(
    (song: MusicSong, force = false) => {
      if (!force && lyricsForIdRef.current === song.id) return;
      lyricsForIdRef.current = song.id;
      const reqId = ++lyricsReqSeqRef.current;
      setLyricsRaw(null);
      setLyricsLoading(true);
      getLyricsFor(song, force)
        .then((res) => {
          if (lyricsReqSeqRef.current !== reqId) return;
          setLyricsRaw(res);
          setLyricsLoading(false);
        })
        .catch(() => {
          if (lyricsReqSeqRef.current !== reqId) return;
          setLyricsLoading(false);
        });
    },
    [getLyricsFor]
  );

  useEffect(() => {
    if (
      playerOpen &&
      !showLyrics &&
      !lyricsFullscreen &&
      !showSleep &&
      !eqOpen &&
      !audioLabOpen &&
      !shareCardOpen &&
      !lyricsEditorOpen &&
      !playlistPickOpen &&
      playbackSource === 'youtube' &&
      ytContainerRef.current
    ) {
      registerYtSlot({
        slot: ytContainerRef.current,
        scrollContainer: modalScrollRef.current,
        header: modalHeaderRef.current,
      });
    } else {
      registerYtSlot(null);
    }
    return () => registerYtSlot(null);
  }, [
    playerOpen,
    showLyrics,
    lyricsFullscreen,
    showSleep,
    eqOpen,
    audioLabOpen,
    shareCardOpen,
    lyricsEditorOpen,
    playlistPickOpen,
    playbackSource,
    registerYtSlot,
  ]);

  useEffect(() => {
    if (!playerOpen || !currentSong) return;
    if (!showLyrics && !lyricsFullscreen && !lyricsEditorOpen) return;
    loadLyrics(currentSong, false);
  }, [playerOpen, showLyrics, lyricsFullscreen, lyricsEditorOpen, currentSong, loadLyrics]);

  if (!playerOpen || !currentSong) return null;

  const liked = isLiked(currentSong.id);
  const saved = isSaved(currentSong.id);
  const savedInfo = getSavedSong(currentSong.id);
  const offsetMs = getLyricsOffset(currentSong.id);
  const lines = lyricsRaw ? parseLyrics(lyricsRaw) : [];
  const hasTiming = lines.some((l) => l.timeMs !== null);
  let activeLineIdx = -1;
  if (hasTiming) {
    const ms = positionSec * 1000 + offsetMs;
    for (let i = 0; i < lines.length; i++) {
      const t = lines[i].timeMs;
      if (t !== null && t <= ms) activeLineIdx = i;
    }
  }

  const sourceBadge =
    playbackSource === 'local'
      ? 'Local File'
      : playbackSource === 'offline_download'
        ? 'Offline Full'
        : playbackSource === 'offline_cache'
          ? 'Cached Offline'
          : playbackSource === 'youtube'
            ? 'YouTube Full'
            : playbackSource === 'audius' || playbackSource === 'jiosaavn'
              ? 'Full Audio'
              : playbackSource === 'preview'
                ? 'Unavailable'
                : 'Offline';

  const sleepRemainingSec =
    sleepMode === 'minutes' && sleepEndsAt
      ? Math.max(0, Math.ceil((sleepEndsAt - nowTick) / 1000))
      : 0;

  const formatCountdown = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const sleepLabel =
    sleepMode === 'off'
      ? 'Sleep'
      : sleepMode === 'endOfTrack'
        ? 'End'
        : sleepEndsAt
          ? sleepRemainingSec >= 3600
            ? `${Math.floor(sleepRemainingSec / 3600)}h${Math.floor((sleepRemainingSec % 3600) / 60)}m`
            : `${Math.max(1, Math.ceil(sleepRemainingSec / 60))}m`
          : 'Timer';

  const activeLyricQuote =
    activeLineIdx >= 0 && lines[activeLineIdx]?.text ? lines[activeLineIdx].text : '';
  const hasActiveAudioLab =
    audioLab.spatial8D ||
    audioLab.reverbPreset !== 'off' ||
    audioLab.mono ||
    Math.abs(audioLab.balance) > 0.02;
  const quickSeekStep = Math.max(5, settings.quickSeekSeconds || 10);
  const playerThemeClass =
    settings.playerTheme === 'oled'
      ? 'dark oxmi-oled-surface'
      : settings.playerTheme === 'cyberpunk'
        ? 'dark oxmi-cyber-surface'
        : settings.playerTheme === 'glass'
          ? 'dark oxmi-glass-surface'
          : 'bg-[#F8FAFC] dark:bg-[#070A14]';
  const headerThemeClass =
    settings.playerTheme === 'oled'
      ? 'border-white/10 bg-black/85'
      : settings.playerTheme === 'cyberpunk'
        ? 'border-[#00F0FF]/25 bg-[#07051A]/85'
        : settings.playerTheme === 'glass'
          ? 'border-white/15 bg-black/45'
          : 'border-slate-200/80 bg-white/90 dark:border-[#24304A]/80 dark:bg-[#070A14]/90';

  const handleArtTouchStart = (e: React.TouchEvent) => {
    if (!settings.swipeGestures) return;
    const t = e.touches[0];
    if (t) artSwipeRef.current = { x: t.clientX, y: t.clientY };
  };
  const handleArtTouchEnd = (e: React.TouchEvent) => {
    if (!settings.swipeGestures || !artSwipeRef.current) return;
    const t = e.changedTouches[0];
    const start = artSwipeRef.current;
    artSwipeRef.current = null;
    if (!t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 58 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) next();
      else previous();
    }
  };

  return (
    <div
      ref={modalScrollRef}
      className={`fixed inset-0 z-50 flex flex-col overflow-y-auto ${playerThemeClass}`}
    >
      <header
        ref={modalHeaderRef}
        className={`pt-safe sticky top-0 z-10 flex items-center justify-between border-b px-3 py-2.5 backdrop-blur-md ${headerThemeClass}`}
      >
        <button
          type="button"
          onClick={() => setPlayerOpen(false)}
          aria-label="Collapse player"
          className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 dark:text-[#CBD5E1]"
        >
          <ChevronDown className="h-6 w-6" />
        </button>

        <div className="flex flex-col items-center">
          <span className="font-display text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-[#F8FAFC]">
            Now Playing
          </span>
          <span className="text-[10.5px] font-semibold text-[#22C55E]">
            {sourceBadge}
            {settings.playbackSpeed !== 1 ? ` · ${settings.playbackSpeed}x` : ''}
            {equalizer.enabled ? ' · EQ' : ''}
            {audioLab.spatial8D ? ' · 8D' : audioLab.reverbPreset !== 'off' ? ' · REV' : ''}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setShowLyrics((v) => !v);
              setLyricsFullscreen(false);
            }}
            className={`inline-flex h-9 items-center gap-1 rounded-xl px-2.5 text-xs font-bold transition ${
              showLyrics
                ? 'oxmi-brand-gradient text-white'
                : 'bg-slate-100 text-slate-700 dark:bg-[#151D30] dark:text-[#CBD5E1]'
            }`}
          >
            <Mic2 className="h-3.5 w-3.5" />
            <span>Lyrics</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setLyricsFullscreen(false);
              stopAndClear();
            }}
            aria-label="Stop music"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 dark:text-[#CBD5E1]"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>
      </header>

      <div className="pb-safe relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col items-center px-5 py-5 pb-12">
        {!showLyrics ? (
          playbackSource === 'youtube' ? (
            <div
              ref={ytContainerRef}
              onTouchStart={handleArtTouchStart}
              onTouchEnd={handleArtTouchEnd}
              className="relative aspect-video w-full overflow-hidden rounded-3xl border border-slate-200 bg-black shadow-2xl dark:border-[#24304A]"
            >
              {currentSong.thumbnailUrl ? (
                <img
                  src={currentSong.thumbnailUrl}
                  alt={currentSong.title}
                  className="h-full w-full object-cover opacity-55"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#7C3AED]/30 to-[#2563EB]/30 text-[#60A5FA]">
                  <Music2 className="h-14 w-14" />
                </div>
              )}
              <div className="absolute inset-0 flex items-center justify-center bg-black/35">
                <Loader2 className="h-8 w-8 animate-spin text-white" />
              </div>
            </div>
          ) : (
            <div
              onTouchStart={handleArtTouchStart}
              onTouchEnd={handleArtTouchEnd}
              className="aspect-square max-h-[340px] w-full overflow-hidden rounded-3xl border border-slate-200 bg-slate-200 shadow-2xl dark:border-[#24304A] dark:bg-[#1B253D]"
            >
              <OfflineArtwork
                songId={currentSong.id}
                src={currentSong.thumbnailUrl}
                alt={currentSong.title}
                className="h-full w-full object-cover"
                fallback={
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#7C3AED]/30 to-[#2563EB]/30 text-[#60A5FA]">
                    <Music2 className="h-20 w-20" />
                  </div>
                }
              />
            </div>
          )
        ) : (
          <div className="w-full space-y-2.5">
            <Lyrics3DStage
              song={currentSong}
              lines={lines}
              hasTiming={hasTiming}
              activeLineIdx={activeLineIdx}
              loading={lyricsLoading}
              isPlaying={isPlaying}
              positionSec={Math.max(0, positionSec + offsetMs / 1000)}
              durationSec={durationSec}
              fontScale={settings.lyricsScale}
              textAlign={settings.lyricsAlign}
              onSeek={seek}
              onToggleFullscreen={() => setLyricsFullscreen(true)}
              onRetry={() => loadLyrics(currentSong, true)}
            />
            {/* Meld Lyrics Offset & Offline Editor bar */}
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 dark:border-[#24304A] dark:bg-[#111827]">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setLyricsOffset(currentSong.id, offsetMs - 100)}
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-[#1B253D] dark:text-[#F8FAFC]"
                  aria-label="Sync earlier"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[52px] text-center tabular-nums text-[11px] font-bold text-slate-600 dark:text-[#CBD5E1]">
                  {offsetMs > 0 ? `+${(offsetMs / 1000).toFixed(1)}` : (offsetMs / 1000).toFixed(1)}s
                </span>
                <button
                  type="button"
                  onClick={() => setLyricsOffset(currentSong.id, offsetMs + 100)}
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-[#1B253D] dark:text-[#F8FAFC]"
                  aria-label="Sync later"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                {offsetMs !== 0 && (
                  <button
                    type="button"
                    onClick={() => setLyricsOffset(currentSong.id, 0)}
                    className="p-1 text-slate-400"
                    aria-label="Reset offset"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setLyricsEditorOpen(true)}
                className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#7C3AED]/15 px-2.5 text-[11px] font-bold text-[#7C3AED] dark:text-[#A78BFA]"
              >
                <Edit3 className="h-3 w-3" />
                Edit Offline
              </button>
            </div>
          </div>
        )}

        <div className="mt-5 w-full text-center">
          <h2 className="line-clamp-2 font-display text-xl font-extrabold text-slate-900 dark:text-[#F8FAFC]">
            {currentSong.title}
          </h2>
          <p className="mt-1 truncate text-sm text-slate-500 dark:text-[#94A3B8]">
            {currentSong.artist}
            {savedInfo ? ` · ${formatBytes(savedInfo.fileSizeBytes)}` : ''}
          </p>
        </div>

        {/* Seek bar */}
        <div className="mt-5 w-full">
          <input
            type="range"
            min={0}
            max={durationSec || 30}
            step={0.1}
            value={Math.min(positionSec, durationSec || 30)}
            onChange={(e) => seek(parseFloat(e.target.value))}
            className="oxmi-slider w-full"
            style={{
              background: `linear-gradient(to right, #7C3AED ${(positionSec / (durationSec || 30)) * 100}%, rgba(100,116,139,0.28) ${(positionSec / (durationSec || 30)) * 100}%)`,
              height: '4px',
              borderRadius: '9999px',
            }}
          />
          <div className="mt-1.5 flex items-center justify-between tabular-nums text-xs text-slate-500 dark:text-[#94A3B8]">
            <span>{DateFormatter.formatSeconds(positionSec)}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => seek(Math.max(0, positionSec - quickSeekStep))}
                className="rounded-lg bg-slate-200/75 px-2 py-0.5 text-[10.5px] font-bold text-slate-700 active:scale-95 dark:bg-white/10 dark:text-[#CBD5E1]"
              >
                -{quickSeekStep}s
              </button>
              <button
                type="button"
                onClick={() => seek(Math.min(durationSec || positionSec + quickSeekStep, positionSec + quickSeekStep))}
                className="rounded-lg bg-slate-200/75 px-2 py-0.5 text-[10.5px] font-bold text-slate-700 active:scale-95 dark:bg-white/10 dark:text-[#CBD5E1]"
              >
                +{quickSeekStep}s
              </button>
            </div>
            <span>{DateFormatter.formatSeconds(durationSec)}</span>
          </div>
        </div>

        {/* Primary Android Thumb Controls */}
        <div className="mt-4 flex w-full items-center justify-between">
          <button
            type="button"
            onClick={() => setShuffle(!shuffleEnabled)}
            aria-label="Shuffle"
            className={`flex h-11 w-11 items-center justify-center rounded-xl ${
              shuffleEnabled ? 'text-[#7C3AED]' : 'text-slate-500 dark:text-[#94A3B8]'
            }`}
          >
            <Shuffle className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={previous}
            aria-label="Previous"
            className="flex h-12 w-12 items-center justify-center rounded-xl text-slate-900 active:scale-90 dark:text-[#F8FAFC]"
          >
            <SkipBack className="h-7 w-7" />
          </button>
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="flex h-16 w-16 items-center justify-center rounded-full oxmi-brand-gradient text-white shadow-xl shadow-[#7C3AED]/30 transition active:scale-95"
          >
            {isBuffering ? (
              <Loader2 className="h-7 w-7 animate-spin" />
            ) : isPlaying ? (
              <Pause className="h-7 w-7" />
            ) : (
              <Play className="ml-1 h-7 w-7" />
            )}
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next"
            className="flex h-12 w-12 items-center justify-center rounded-xl text-slate-900 active:scale-90 dark:text-[#F8FAFC]"
          >
            <SkipForward className="h-7 w-7" />
          </button>
          <button
            type="button"
            onClick={cycleRepeat}
            aria-label="Repeat"
            className={`flex h-11 w-11 items-center justify-center rounded-xl ${
              repeatMode !== 'off' ? 'text-[#7C3AED]' : 'text-slate-500 dark:text-[#94A3B8]'
            }`}
          >
            {repeatMode === 'one' ? <Repeat1 className="h-5 w-5" /> : <Repeat className="h-5 w-5" />}
          </button>
        </div>

        {/* Separated Android Action Bar */}
        <div className="mt-5 grid w-full grid-cols-5 gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 dark:border-[#24304A] dark:bg-[#111827]">
          <PlayerToolButton
            icon={
              <Heart
                className={`h-4.5 w-4.5 ${liked ? 'fill-[#EF4444] text-[#EF4444]' : ''}`}
              />
            }
            label="Like"
            active={liked}
            onClick={() => toggleLike(currentSong)}
          />
          {!currentSong.isLocal ? (
            <PlayerToolButton
              icon={
                saved ? (
                  <BookmarkCheck className="h-4.5 w-4.5 text-[#22C55E]" />
                ) : (
                  <Download className="h-4.5 w-4.5" />
                )
              }
              label={saved ? 'Saved' : 'Save'}
              active={saved}
              onClick={() => {
                if (saved) {
                  removeSavedSong(currentSong.id);
                  showToast('Removed offline copy', 'info');
                } else {
                  const res = saveSong(currentSong);
                  const t = getSaveToast(res);
                  showToast(t.msg, t.type);
                }
              }}
            />
          ) : (
            <PlayerToolButton
              icon={<ListPlus className="h-4.5 w-4.5" />}
              label="List"
              onClick={() => setPlaylistPickOpen(true)}
            />
          )}
          <PlayerToolButton
            icon={<Sliders className="h-4.5 w-4.5" />}
            label={settings.playbackSpeed !== 1 ? `${settings.playbackSpeed}x` : 'EQ'}
            active={equalizer.enabled || settings.playbackSpeed !== 1}
            onClick={() => setEqOpen(true)}
          />
          <PlayerToolButton
            icon={<Moon className="h-4.5 w-4.5" />}
            label={sleepLabel}
            active={sleepMode !== 'off'}
            onClick={() => setShowSleep(true)}
          />
          <PlayerToolButton
            icon={<ListMusic className="h-4.5 w-4.5" />}
            label="Queue"
            active={showQueue}
            onClick={() => setShowQueue((q) => !q)}
          />
        </div>

        {/* Secondary Quick Row */}
        <div className="mt-2.5 flex w-full gap-2">
          <button
            type="button"
            onClick={() => setPlaylistPickOpen(true)}
            className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 dark:border-[#24304A] dark:bg-[#111827] dark:text-[#CBD5E1]"
          >
            <ListPlus className="h-3.5 w-3.5 text-[#7C3AED]" />
            Playlist
          </button>
          <button
            type="button"
            onClick={() => {
              setShowLyrics(true);
              setLyricsFullscreen(true);
            }}
            className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 dark:border-[#24304A] dark:bg-[#111827] dark:text-[#CBD5E1]"
          >
            <Mic2 className="h-3.5 w-3.5 text-[#2563EB] dark:text-[#60A5FA]" />
            3D Lyrics
          </button>
          <button
            type="button"
            onClick={() => setAudioLabOpen(true)}
            className={`inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl border px-2.5 text-xs font-bold transition ${
              hasActiveAudioLab
                ? 'border-[#38BDF8]/50 bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#7DD3FC]'
                : 'border-slate-200 bg-white text-slate-700 dark:border-[#24304A] dark:bg-[#111827] dark:text-[#CBD5E1]'
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            Lab
          </button>
          <button
            type="button"
            onClick={() => setShareCardOpen(true)}
            aria-label="Share card PNG"
            className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 dark:border-[#24304A] dark:bg-[#111827] dark:text-[#CBD5E1]"
          >
            <Share2 className="h-3.5 w-3.5 text-[#22C55E]" />
          </button>
          <button
            type="button"
            onClick={() => setEqOpen(true)}
            className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 dark:border-[#24304A] dark:bg-[#111827] dark:text-[#CBD5E1]"
          >
            <Gauge className="h-3.5 w-3.5 text-[#22C55E]" />
            {settings.playbackSpeed}x
          </button>
        </div>

        {error && <p className="mt-3 text-center text-xs text-[#EF4444]">{error}</p>}

        {showQueue && queue.length > 0 && (
          <div className="mt-5 w-full space-y-2">
            <h3 className="font-display text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC]">
              Up Next ({queue.length})
            </h3>
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#111827]">
              {queue.map((s, idx) => (
                <SongRow
                  key={`${s.id}_${idx}`}
                  song={s}
                  active={s.id === currentSong.id}
                  playing={s.id === currentSong.id && isPlaying}
                  savedInfo={getSavedSong(s.id)}
                  bordered={idx > 0}
                  onPlay={() => seekToIndex(idx)}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Sleep Timer Android Bottom Sheet */}
      <AndroidSheet
        open={showSleep}
        onClose={() => {
          setShowSleep(false);
          setSleepCustomOpen(false);
        }}
        title="Sleep Timer"
        subtitle={
          sleepMode === 'minutes' && sleepEndsAt
            ? `Music stops in ${formatCountdown(sleepRemainingSec)}`
            : sleepMode === 'endOfTrack'
              ? 'Music stops after the current track'
              : 'Music pauses automatically when the timer ends.'
        }
      >
        {!sleepCustomOpen ? (
          <div className="space-y-1">
            {(
              [
                { mode: 'off', label: 'Off' },
                { mode: 'minutes', minutes: 15, label: '15 minutes' },
                { mode: 'minutes', minutes: 30, label: '30 minutes' },
                { mode: 'minutes', minutes: 45, label: '45 minutes' },
                { mode: 'minutes', minutes: 60, label: '60 minutes' },
                { mode: 'endOfTrack', label: 'End of track' },
              ] as Array<{ mode: SleepTimerMode; minutes?: number; label: string }>
            ).map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => {
                  setSleepTimer(opt.mode, opt.minutes);
                  setShowSleep(false);
                  showToast(`Sleep timer: ${opt.label}`, 'info');
                }}
                className="flex min-h-[48px] w-full items-center justify-between rounded-2xl px-4 text-sm font-semibold text-slate-800 active:bg-slate-100 dark:text-[#F8FAFC] dark:active:bg-[#1B253D]"
              >
                <span>{opt.label}</span>
                {((opt.mode === 'off' && sleepMode === 'off') ||
                  (opt.mode === 'endOfTrack' && sleepMode === 'endOfTrack')) && (
                  <Check className="h-4 w-4 text-[#7C3AED]" />
                )}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setSleepCustomOpen(true)}
              className="mt-1 flex min-h-[50px] w-full items-center justify-between rounded-2xl border border-[#7C3AED]/35 bg-[#7C3AED]/10 px-4 text-sm font-bold text-[#7C3AED] active:bg-[#7C3AED]/20 dark:text-[#A78BFA]"
            >
              <span>Custom time...</span>
              <span className="tabular-nums text-xs opacity-85">
                {sleepMode === 'minutes' && sleepEndsAt ? formatCountdown(sleepRemainingSec) : 'Set'}
              </span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1 dark:bg-[#151D30]">
              <button
                type="button"
                onClick={() => setSleepCustomTab('duration')}
                className={`min-h-[38px] rounded-xl text-xs font-bold transition ${
                  sleepCustomTab === 'duration'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-[#24304A] dark:text-white'
                    : 'text-slate-500 dark:text-[#94A3B8]'
                }`}
              >
                After Duration
              </button>
              <button
                type="button"
                onClick={() => setSleepCustomTab('clock')}
                className={`min-h-[38px] rounded-xl text-xs font-bold transition ${
                  sleepCustomTab === 'clock'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-[#24304A] dark:text-white'
                    : 'text-slate-500 dark:text-[#94A3B8]'
                }`}
              >
                At Clock Time
              </button>
            </div>

            {sleepCustomTab === 'duration' ? (
              <div className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold text-slate-500 dark:text-[#94A3B8]">
                      Hours
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={12}
                      value={customHours}
                      onChange={(e) =>
                        setCustomHours(Math.max(0, Math.min(12, Number(e.target.value) || 0)))
                      }
                      className="tabular-nums min-h-[48px] w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 text-center text-lg font-extrabold text-slate-900 outline-none focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-white"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold text-slate-500 dark:text-[#94A3B8]">
                      Minutes
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={59}
                      value={customMinutes}
                      onChange={(e) =>
                        setCustomMinutes(Math.max(0, Math.min(59, Number(e.target.value) || 0)))
                      }
                      className="tabular-nums min-h-[48px] w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 text-center text-lg font-extrabold text-slate-900 outline-none focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-white"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    { label: '5m', h: 0, m: 5 },
                    { label: '10m', h: 0, m: 10 },
                    { label: '20m', h: 0, m: 20 },
                    { label: '90m', h: 1, m: 30 },
                    { label: '2h', h: 2, m: 0 },
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => {
                        setCustomHours(chip.h);
                        setCustomMinutes(chip.m);
                      }}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 active:scale-95 dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#CBD5E1]"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSleepCustomOpen(false)}
                    className="min-h-[46px] flex-1 rounded-2xl border border-slate-200 bg-white text-xs font-bold text-slate-700 dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#CBD5E1]"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const totalMins = customHours * 60 + customMinutes;
                      if (totalMins < 1) {
                        showToast('Please set at least 1 minute.', 'error');
                        return;
                      }
                      setSleepTimer('minutes', totalMins);
                      setSleepCustomOpen(false);
                      setShowSleep(false);
                      const label =
                        customHours > 0
                          ? `${customHours}h ${customMinutes}m`
                          : `${totalMins}m`;
                      showToast(`Sleep timer set: ${label}`, 'success');
                    }}
                    className="min-h-[46px] flex-[2] rounded-2xl oxmi-brand-gradient text-xs font-bold text-white shadow-lg shadow-[#7C3AED]/25"
                  >
                    Start Timer
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3.5">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-500 dark:text-[#94A3B8]">
                    Stop playback automatically at
                  </span>
                  <input
                    type="time"
                    value={customClockTime}
                    onChange={(e) => setCustomClockTime(e.target.value)}
                    className="tabular-nums min-h-[52px] w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-center text-2xl font-extrabold text-slate-900 outline-none focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-white"
                  />
                </label>
                <p className="text-center text-[11px] text-slate-500 dark:text-[#94A3B8]">
                  Agar selected time nikal chuka hai, to agle din automatically stop hoga.
                </p>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSleepCustomOpen(false)}
                    className="min-h-[46px] flex-1 rounded-2xl border border-slate-200 bg-white text-xs font-bold text-slate-700 dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#CBD5E1]"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const [hhStr, mmStr] = customClockTime.split(':');
                      const hh = Number.parseInt(hhStr ?? '', 10);
                      const mm = Number.parseInt(mmStr ?? '', 10);
                      if (!Number.isFinite(hh) || !Number.isFinite(mm)) {
                        showToast('Please select a valid time.', 'error');
                        return;
                      }
                      const target = new Date();
                      target.setHours(hh, mm, 0, 0);
                      if (target.getTime() <= Date.now() + 10_000) {
                        target.setDate(target.getDate() + 1);
                      }
                      setSleepTimerAt(target.getTime());
                      setSleepCustomOpen(false);
                      setShowSleep(false);
                      showToast(
                        `Music will stop at ${target.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
                        'success'
                      );
                    }}
                    className="min-h-[46px] flex-[2] rounded-2xl oxmi-brand-gradient text-xs font-bold text-white shadow-lg shadow-[#7C3AED]/25"
                  >
                    Set Stop Time
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </AndroidSheet>

      <EqualizerSpeedSheet open={eqOpen} onClose={() => setEqOpen(false)} />
      <AudioLabSheet open={audioLabOpen} onClose={() => setAudioLabOpen(false)} />
      <ShareCardSheet
        song={currentSong}
        lyricQuote={activeLyricQuote}
        open={shareCardOpen}
        onClose={() => setShareCardOpen(false)}
      />
      <PlaylistPickerSheet song={playlistPickOpen ? currentSong : null} onClose={() => setPlaylistPickOpen(false)} />
      <LyricsEditorSheet
        song={currentSong}
        initialLyrics={lyricsRaw ?? ''}
        open={lyricsEditorOpen}
        onClose={() => setLyricsEditorOpen(false)}
        onSaved={(text) => setLyricsRaw(text)}
      />

      {lyricsFullscreen && (
        <Lyrics3DStage
          song={currentSong}
          lines={lines}
          hasTiming={hasTiming}
          activeLineIdx={activeLineIdx}
          loading={lyricsLoading}
          isPlaying={isPlaying}
          positionSec={Math.max(0, positionSec + offsetMs / 1000)}
          durationSec={durationSec}
          fullscreen
          fontScale={settings.lyricsScale}
          textAlign={settings.lyricsAlign}
          onSeek={seek}
          onTogglePlay={togglePlay}
          onPrev={previous}
          onNext={next}
          onCloseFullscreen={() => setLyricsFullscreen(false)}
          onRetry={() => loadLyrics(currentSong, true)}
        />
      )}
    </div>
  );
}

function PlayerToolButton({
  icon,
  label,
  active = false,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-bold transition active:scale-95 ${
        active
          ? 'bg-[#7C3AED]/12 text-[#7C3AED] dark:text-[#A78BFA]'
          : 'text-slate-600 dark:text-[#CBD5E1]'
      }`}
    >
      {icon}
      <span className="truncate">{label}</span>
    </button>
  );
}
