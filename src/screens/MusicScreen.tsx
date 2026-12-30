import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookmarkCheck,
  Check,
  ChevronDown,
  Download,
  Folder,
  Heart,
  History,
  ListMusic,
  Loader2,
  Mic2,
  Moon,
  Music2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Search,
  Settings,
  Shuffle,
  SkipBack,
  SkipForward,
  Sliders,
  Sparkles,
  Trash2,
  Wifi,
  X,
} from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { useOxmi } from '../context/OxmiContext';
import {
  fetchHomeMusicSections,
  fetchMusicSuggestions,
  parseLyrics,
  searchMusicSongs,
} from '../services/musicApi';
import type { AudioQuality, MusicSection, MusicSong, SleepTimerMode } from '../types/models';
import { DateFormatter } from '../utils/helpers';
import { Lyrics3DStage } from '../components/Lyrics3DStage';

export function MusicScreen() {
  const {
    currentSong,
    isPlaying,
    savedSongs,
    likedSongs,
    recentSongs,
    isSaved,
    playQueue,
  } = useMusic();

  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [searchResults, setSearchResults] = useState<MusicSong[]>([]);
  const [searching, setSearching] = useState(false);
  const [sections, setSections] = useState<MusicSection[]>([]);
  const [loadingHome, setLoadingHome] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    let active = true;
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
  }, []);

  useEffect(() => {
    if (!query.trim() || submittedQuery) {
      setSuggestions([]);
      return;
    }
    const timer = window.setTimeout(() => {
      fetchMusicSuggestions(query).then(setSuggestions);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [query, submittedQuery]);

  const runSearch = async (term: string) => {
    const q = term.trim();
    if (!q) return;
    setQuery(q);
    setSubmittedQuery(q);
    setSuggestions([]);
    setSearching(true);
    try {
      const songs = await searchMusicSongs(q, 20);
      setSearchResults(songs);
    } finally {
      setSearching(false);
    }
  };

  if (settingsOpen) {
    return <MusicSettingsView onBack={() => setSettingsOpen(false)} />;
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-[#F8FAFC] dark:bg-[#070A14]">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200/80 bg-white/85 px-4 py-3 backdrop-blur-md dark:border-[#24304A]/80 dark:bg-[#070A14]/85 md:px-6">
        <h1 className="font-display text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC]">
          OXMI Music
        </h1>
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          title="Music settings"
          aria-label="Music settings"
          className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]"
        >
          <Settings className="h-5 w-5" />
        </button>
      </header>

      <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-4 pb-40 md:px-6 md:pb-28">
        {/* Search Input */}
        <div className="relative">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSearch(query);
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
              placeholder="Search song, artist or album..."
              className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-10 pr-10 text-sm text-slate-900 outline-none transition focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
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
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </form>

          {suggestions.length > 0 && !submittedQuery && (
            <div className="absolute left-0 right-0 top-full z-20 mt-1.5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-[#24304A] dark:bg-[#111827]">
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => runSearch(s)}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50 dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]"
                >
                  <Search className="h-3.5 w-3.5 text-slate-400" />
                  <span className="truncate">{s}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Search Results */}
        {submittedQuery ? (
          <section className="space-y-3">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-[#F8FAFC]">
              Results for “{submittedQuery}”
            </h2>
            {searching ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-[#7C3AED]" />
              </div>
            ) : searchResults.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500 dark:text-[#94A3B8]">
                No matching tracks found. Try another search.
              </p>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#151D30]">
                {searchResults.map((song, idx) => (
                  <SongRow
                    key={song.id}
                    song={song}
                    active={currentSong?.id === song.id}
                    playing={currentSong?.id === song.id && isPlaying}
                    saved={isSaved(song.id)}
                    bordered={idx > 0}
                    onPlay={() => playQueue(searchResults, idx)}
                  />
                ))}
              </div>
            )}
          </section>
        ) : (
          <>
            {/* Saved inside OXMI */}
            {savedSongs.length > 0 && (
              <SongListSection
                title="Saved in OXMI"
                icon={<BookmarkCheck className="h-4 w-4 text-[#22C55E]" />}
                songs={savedSongs.map((s) => s.song)}
                currentSongId={currentSong?.id}
                isPlaying={isPlaying}
                isSaved={isSaved}
                onPlay={playQueue}
              />
            )}

            {/* Recently Played */}
            {recentSongs.length > 0 && (
              <SongListSection
                title="Recently played"
                icon={<History className="h-4 w-4 text-[#7C3AED]" />}
                songs={recentSongs.slice(0, 6)}
                currentSongId={currentSong?.id}
                isPlaying={isPlaying}
                isSaved={isSaved}
                onPlay={playQueue}
              />
            )}

            {/* Liked Songs */}
            {likedSongs.length > 0 && (
              <SongListSection
                title="Liked songs"
                icon={<Heart className="h-4 w-4 text-[#EF4444]" />}
                songs={likedSongs.slice(0, 8)}
                currentSongId={currentSong?.id}
                isPlaying={isPlaying}
                isSaved={isSaved}
                onPlay={playQueue}
              />
            )}

            {/* Curated Shelves */}
            {loadingHome ? (
              <div className="flex justify-center py-14">
                <Loader2 className="h-7 w-7 animate-spin text-[#7C3AED]" />
              </div>
            ) : (
              sections.map((section) => (
                <section key={section.title}>
                  <h2 className="mb-3 px-0.5 font-display text-base font-bold text-slate-900 dark:text-[#F8FAFC]">
                    {section.title}
                  </h2>
                  <div className="flex gap-3.5 overflow-x-auto pb-2">
                    {section.songs.map((song, idx) => {
                      const active = currentSong?.id === song.id;
                      return (
                        <button
                          key={song.id}
                          type="button"
                          onClick={() => playQueue(section.songs, idx)}
                          className="group w-36 shrink-0 text-left sm:w-40"
                        >
                          <div className="relative aspect-square overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 dark:border-[#24304A] dark:bg-[#1B253D]">
                            {song.thumbnailUrl ? (
                              <img
                                src={song.thumbnailUrl}
                                alt={song.title}
                                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#7C3AED]/30 to-[#2563EB]/30 text-[#60A5FA]">
                                <Music2 className="h-10 w-10" />
                              </div>
                            )}
                            <span
                              className={`absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full oxmi-brand-gradient text-white shadow-lg transition ${
                                active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                              }`}
                            >
                              {active && isPlaying ? (
                                <Pause className="h-4 w-4" />
                              ) : (
                                <Play className="ml-0.5 h-4 w-4" />
                              )}
                            </span>
                          </div>
                          <p
                            className={`mt-2 truncate text-[13.5px] font-semibold ${
                              active ? 'text-[#2563EB] dark:text-[#60A5FA]' : 'text-slate-900 dark:text-[#F8FAFC]'
                            }`}
                          >
                            {song.title}
                          </p>
                          <p className="truncate text-xs text-slate-500 dark:text-[#94A3B8]">
                            {song.artist}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))
            )}
          </>
        )}
      </div>
    </div>
  );
}

function SongListSection({
  title,
  icon,
  songs,
  currentSongId,
  isPlaying,
  isSaved,
  onPlay,
}: {
  title: string;
  icon: React.ReactNode;
  songs: MusicSong[];
  currentSongId?: string;
  isPlaying: boolean;
  isSaved: (id: string) => boolean;
  onPlay: (list: MusicSong[], idx: number) => void;
}) {
  return (
    <section>
      <div className="mb-2.5 flex items-center gap-2 px-0.5">
        {icon}
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-[#F8FAFC]">
          {title}
        </h2>
      </div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#151D30]">
        {songs.map((song, idx) => (
          <SongRow
            key={song.id}
            song={song}
            active={currentSongId === song.id}
            playing={currentSongId === song.id && isPlaying}
            saved={isSaved(song.id)}
            bordered={idx > 0}
            onPlay={() => onPlay(songs, idx)}
          />
        ))}
      </div>
    </section>
  );
}

function SongRow({
  song,
  active,
  playing,
  saved,
  bordered,
  onPlay,
}: {
  song: MusicSong;
  active: boolean;
  playing: boolean;
  saved: boolean;
  bordered: boolean;
  onPlay: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onPlay}
      className={`flex w-full items-center gap-3.5 px-4 py-2.5 text-left transition hover:bg-slate-50 dark:hover:bg-[#1B253D]/70 ${
        bordered ? 'border-t border-slate-100 dark:border-[#24304A]' : ''
      }`}
    >
      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-slate-200 dark:bg-[#1B253D]">
        {song.thumbnailUrl ? (
          <img
            src={song.thumbnailUrl}
            alt={song.title}
            className="h-full w-full object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[#60A5FA]">
            <Music2 className="h-5 w-5" />
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p
          className={`truncate text-sm font-semibold ${
            active ? 'text-[#2563EB] dark:text-[#60A5FA]' : 'text-slate-900 dark:text-[#F8FAFC]'
          }`}
        >
          {song.title}
        </p>
        <p className="truncate text-xs text-slate-500 dark:text-[#94A3B8]">
          {song.artist}
          {song.durationSeconds ? ` · ${DateFormatter.formatSeconds(song.durationSeconds)}` : ''}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {saved && <BookmarkCheck className="h-4 w-4 text-[#22C55E]" />}
        {active && playing && (
          <span className="inline-flex h-4 items-end gap-0.5">
            <span className="h-2 w-0.5 animate-pulse bg-[#7C3AED]" />
            <span className="h-4 w-0.5 animate-pulse bg-[#2563EB]" />
            <span className="h-2.5 w-0.5 animate-pulse bg-[#60A5FA]" />
          </span>
        )}
      </div>
    </button>
  );
}

export function MusicMiniPlayer() {
  const {
    currentSong,
    isPlaying,
    isBuffering,
    positionSec,
    durationSec,
    togglePlay,
    next,
    stopAndClear,
    setPlayerOpen,
  } = useMusic();

  if (!currentSong) return null;
  const pct = durationSec > 0 ? Math.min(100, (positionSec / durationSec) * 100) : 0;

  return (
    <div className="border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-[#24304A] dark:bg-[#111827]/95">
      <div className="h-0.5 w-full bg-slate-200 dark:bg-[#24304A]">
        <div
          className="h-full oxmi-brand-gradient transition-[width] duration-150"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex items-center gap-3 px-3 py-2">
        <button
          type="button"
          onClick={() => setPlayerOpen(true)}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-slate-200 dark:bg-[#1B253D]">
            {currentSong.thumbnailUrl ? (
              <img
                src={currentSong.thumbnailUrl}
                alt={currentSong.title}
                className="h-full w-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[#60A5FA]">
                <Music2 className="h-5 w-5" />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
              {currentSong.title}
            </p>
            <p className="truncate text-xs text-slate-500 dark:text-[#94A3B8]">
              {currentSong.artist}
            </p>
          </div>
        </button>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="flex h-9 w-9 items-center justify-center rounded-full oxmi-brand-gradient text-white shadow-sm"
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
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]"
          >
            <SkipForward className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={stopAndClear}
            aria-label="Close player"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:bg-[#1B253D]"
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
    saveSong,
    removeSavedSong,
    sleepMode,
    sleepEndsAt,
    setSleepTimer,
    getLyricsFor,
  } = useMusic();
  const { showToast } = useOxmi();

  const [showLyrics, setShowLyrics] = useState(false);
  const [lyricsFullscreen, setLyricsFullscreen] = useState(false);
  const [showQueue, setShowQueue] = useState(false);
  const [showSleep, setShowSleep] = useState(false);
  const [lyricsRaw, setLyricsRaw] = useState<string | null>(null);
  const [lyricsLoading, setLyricsLoading] = useState(false);
  const lyricsForIdRef = React.useRef<string | null>(null);
  const lyricsReqSeqRef = React.useRef(0);
  const ytContainerRef = React.useRef<HTMLDivElement | null>(null);
  const modalScrollRef = React.useRef<HTMLDivElement | null>(null);
  const modalHeaderRef = React.useRef<HTMLElement | null>(null);

  const loadLyrics = React.useCallback(
    (song: MusicSong, force = false) => {
      if (!force && lyricsForIdRef.current === song.id) return;
      lyricsForIdRef.current = song.id;
      const reqId = ++lyricsReqSeqRef.current;
      setLyricsRaw(null);
      setLyricsLoading(true);
      getLyricsFor(song)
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
  }, [playerOpen, showLyrics, lyricsFullscreen, showSleep, playbackSource, registerYtSlot]);

  useEffect(() => {
    if (!playerOpen || !currentSong) return;
    if (!showLyrics && !lyricsFullscreen) return;
    loadLyrics(currentSong, false);
  }, [playerOpen, showLyrics, lyricsFullscreen, currentSong, loadLyrics]);

  if (!playerOpen || !currentSong) return null;

  const liked = isLiked(currentSong.id);
  const saved = isSaved(currentSong.id);
  const lines = lyricsRaw ? parseLyrics(lyricsRaw) : [];
  const hasTiming = lines.some((l) => l.timeMs !== null);
  let activeLineIdx = -1;
  if (hasTiming) {
    const ms = positionSec * 1000;
    for (let i = 0; i < lines.length; i++) {
      const t = lines[i].timeMs;
      if (t !== null && t <= ms) activeLineIdx = i;
    }
  }

  const sleepLabel =
    sleepMode === 'off'
      ? 'Sleep'
      : sleepMode === 'endOfTrack'
        ? 'End'
        : sleepEndsAt
          ? `${Math.max(1, Math.ceil((sleepEndsAt - Date.now()) / 60000))}m`
          : 'Timer';

  return (
    <div
      ref={modalScrollRef}
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#F8FAFC] dark:bg-[#070A14]"
    >
      <header
        ref={modalHeaderRef}
        className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200/80 bg-white/85 px-4 py-3 backdrop-blur-md dark:border-[#24304A]/80 dark:bg-[#070A14]/85"
      >
        <button
          type="button"
          onClick={() => setPlayerOpen(false)}
          aria-label="Collapse player"
          className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]"
        >
          <ChevronDown className="h-6 w-6" />
        </button>
        <span className="font-display text-sm font-bold text-slate-900 dark:text-[#F8FAFC]">
          Now Playing
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setShowLyrics((v) => !v);
              setLyricsFullscreen(false);
            }}
            title="3D Lyrics"
            aria-label="Toggle 3D lyrics"
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition ${
              showLyrics
                ? 'oxmi-brand-gradient text-white shadow-md shadow-[#7C3AED]/30'
                : 'border border-slate-200 bg-slate-100/80 text-slate-700 hover:bg-slate-200/70 dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#CBD5E1] dark:hover:bg-[#1B253D]'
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
            title="Stop music"
            aria-label="Stop music"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center px-6 py-6 pb-12">
        {!showLyrics ? (
          playbackSource === 'youtube' ? (
            <div
              ref={ytContainerRef}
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
            <div className="aspect-square w-full overflow-hidden rounded-3xl border border-slate-200 bg-slate-200 shadow-2xl dark:border-[#24304A] dark:bg-[#1B253D]">
              {currentSong.thumbnailUrl ? (
                <img
                  src={currentSong.thumbnailUrl}
                  alt={currentSong.title}
                  className="h-full w-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#7C3AED]/30 to-[#2563EB]/30 text-[#60A5FA]">
                  <Music2 className="h-20 w-20" />
                </div>
              )}
            </div>
          )
        ) : (
          <Lyrics3DStage
            song={currentSong}
            lines={lines}
            hasTiming={hasTiming}
            activeLineIdx={activeLineIdx}
            loading={lyricsLoading}
            isPlaying={isPlaying}
            positionSec={positionSec}
            durationSec={durationSec}
            onSeek={seek}
            onToggleFullscreen={() => setLyricsFullscreen(true)}
            onRetry={() => loadLyrics(currentSong, true)}
          />
        )}

        <div className="mt-6 w-full text-center">
          <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-[#F8FAFC]">
            {currentSong.title}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-[#94A3B8]">
            {currentSong.artist}
            {playbackSource === 'youtube' || playbackSource === 'audius'
              ? ' · Full track'
              : playbackSource === 'preview'
                ? ' · 30s preview'
                : ''}
          </p>
        </div>

        {/* Seek bar */}
        <div className="mt-6 w-full">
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
          <div className="mt-1.5 flex justify-between tabular-nums text-xs text-slate-500 dark:text-[#94A3B8]">
            <span>{DateFormatter.formatSeconds(positionSec)}</span>
            <span>{DateFormatter.formatSeconds(durationSec)}</span>
          </div>
        </div>

        {/* Playback Controls */}
        <div className="mt-5 flex w-full items-center justify-between">
          <button
            type="button"
            onClick={() => setShuffle(!shuffleEnabled)}
            aria-label="Shuffle"
            className={`p-2 ${shuffleEnabled ? 'text-[#7C3AED]' : 'text-slate-500 dark:text-[#94A3B8]'}`}
          >
            <Shuffle className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={previous}
            aria-label="Previous"
            className="p-2 text-slate-900 dark:text-[#F8FAFC]"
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
            className="p-2 text-slate-900 dark:text-[#F8FAFC]"
          >
            <SkipForward className="h-7 w-7" />
          </button>
          <button
            type="button"
            onClick={cycleRepeat}
            aria-label="Repeat"
            className={`p-2 ${repeatMode !== 'off' ? 'text-[#7C3AED]' : 'text-slate-500 dark:text-[#94A3B8]'}`}
          >
            {repeatMode === 'one' ? <Repeat1 className="h-5 w-5" /> : <Repeat className="h-5 w-5" />}
          </button>
        </div>

        {/* Actions row */}
        <div className="mt-5 flex w-full items-center justify-around">
          <button
            type="button"
            onClick={() => toggleLike(currentSong)}
            aria-label="Like song"
            className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-[#151D30]"
          >
            <Heart
              className={`h-5 w-5 ${liked ? 'fill-[#EF4444] text-[#EF4444]' : 'text-slate-600 dark:text-[#CBD5E1]'}`}
            />
          </button>
          <button
            type="button"
            onClick={() => {
              if (saved) {
                removeSavedSong(currentSong.id);
                showToast('Removed from OXMI library', 'info');
              } else {
                saveSong(currentSong);
                showToast('Saved inside OXMI Music', 'success');
              }
            }}
            aria-label="Save inside OXMI"
            className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-[#151D30]"
          >
            {saved ? (
              <BookmarkCheck className="h-5 w-5 text-[#22C55E]" />
            ) : (
              <Download className="h-5 w-5 text-slate-600 dark:text-[#CBD5E1]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setShowSleep(true)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-[#151D30] ${
              sleepMode !== 'off' ? 'text-[#7C3AED] dark:text-[#60A5FA]' : 'text-slate-600 dark:text-[#CBD5E1]'
            }`}
          >
            <Moon className="h-4 w-4" />
            <span>{sleepLabel}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowLyrics(true);
              setLyricsFullscreen(true);
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-[#151D30] ${
              showLyrics || lyricsFullscreen
                ? 'text-[#7C3AED] dark:text-[#60A5FA]'
                : 'text-slate-600 dark:text-[#CBD5E1]'
            }`}
          >
            <Mic2 className="h-4 w-4" />
            <span>3D Lyrics</span>
          </button>
          <button
            type="button"
            onClick={() => setShowQueue((q) => !q)}
            aria-label="Toggle queue"
            className={`flex h-10 w-10 items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-[#151D30] ${
              showQueue ? 'text-[#7C3AED] dark:text-[#60A5FA]' : 'text-slate-600 dark:text-[#CBD5E1]'
            }`}
          >
            <ListMusic className="h-5 w-5" />
          </button>
        </div>

        {error && <p className="mt-3 text-center text-xs text-[#EF4444]">{error}</p>}

        {showQueue && queue.length > 0 && (
          <div className="mt-6 w-full space-y-2">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-[#F8FAFC]">
              Up Next
            </h3>
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#151D30]">
              {queue.map((s, idx) => (
                <SongRow
                  key={`${s.id}_${idx}`}
                  song={s}
                  active={s.id === currentSong.id}
                  playing={s.id === currentSong.id && isPlaying}
                  saved={isSaved(s.id)}
                  bordered={idx > 0}
                  onPlay={() => seekToIndex(idx)}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Sleep Timer Sheet */}
      {showSleep && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setShowSleep(false)}
        >
          <div
            className="w-full max-w-sm rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-[#24304A] dark:bg-[#111827] sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#F8FAFC]">
              Sleep Timer
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-[#94A3B8]">
              Music will pause automatically when the timer ends.
            </p>
            <div className="mt-4 space-y-1">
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
                  className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]"
                >
                  <span>{opt.label}</span>
                  {((opt.mode === 'off' && sleepMode === 'off') ||
                    (opt.mode === 'endOfTrack' && sleepMode === 'endOfTrack')) && (
                    <Check className="h-4 w-4 text-[#7C3AED]" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen 3D Lyrics Cinema Overlay */}
      {lyricsFullscreen && (
        <Lyrics3DStage
          song={currentSong}
          lines={lines}
          hasTiming={hasTiming}
          activeLineIdx={activeLineIdx}
          loading={lyricsLoading}
          isPlaying={isPlaying}
          positionSec={positionSec}
          durationSec={durationSec}
          fullscreen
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

function MusicSettingsView({ onBack }: { onBack: () => void }) {
  const { settings, savedSongs, updateSettings, clearSavedSongs } = useMusic();
  const { showToast } = useOxmi();

  const totalBytes = savedSongs.reduce((sum, s) => sum + s.fileSizeBytes, 0);
  const sizeLabel = `${(totalBytes / (1024 * 1024)).toFixed(1)} MB`;

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-[#F8FAFC] dark:bg-[#070A14]">
      <header className="sticky top-0 z-10 flex items-center gap-2.5 border-b border-slate-200 bg-white px-4 py-3 dark:border-[#24304A] dark:bg-[#0B0F1B]">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="font-display text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC]">
          Music Settings
        </h1>
      </header>

      <div className="mx-auto w-full max-w-xl space-y-4 px-4 py-6 pb-28">
        <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white dark:divide-[#24304A] dark:border-[#24304A] dark:bg-[#151D30]">
          <div className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <Sliders className="h-5 w-5 text-[#7C3AED]" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
                  Audio quality
                </p>
                <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                  Choose streaming quality preference
                </p>
              </div>
            </div>
            <select
              value={settings.audioQuality}
              onChange={(e) => updateSettings({ audioQuality: e.target.value as AudioQuality })}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:border-[#24304A] dark:bg-[#111827] dark:text-[#F8FAFC]"
            >
              <option value="auto">Auto</option>
              <option value="high">High</option>
              <option value="low">Low</option>
            </select>
          </div>

          <ToggleRow
            icon={<Sparkles className="h-5 w-5 text-[#7C3AED]" />}
            title="Automatic suggestions"
            subtitle="Play similar radio tracks when queue ends"
            checked={settings.autoRadio}
            onChange={(v) => updateSettings({ autoRadio: v })}
          />
          <ToggleRow
            icon={<Mic2 className="h-5 w-5 text-[#7C3AED]" />}
            title="Lyrics"
            subtitle="Show lyrics button in player"
            checked={settings.showLyrics}
            onChange={(v) => updateSettings({ showLyrics: v })}
          />
        </div>

        <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white dark:divide-[#24304A] dark:border-[#24304A] dark:bg-[#151D30]">
          <div className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <Moon className="h-5 w-5 text-[#7C3AED]" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
                  Default sleep timer
                </p>
                <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                  Preset duration for sleep timer
                </p>
              </div>
            </div>
            <select
              value={settings.sleepMinutes}
              onChange={(e) => updateSettings({ sleepMinutes: Number(e.target.value) })}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:border-[#24304A] dark:bg-[#111827] dark:text-[#F8FAFC]"
            >
              {[15, 30, 45, 60].map((m) => (
                <option key={m} value={m}>
                  {m} min
                </option>
              ))}
            </select>
          </div>
          <ToggleRow
            icon={<Wifi className="h-5 w-5 text-[#7C3AED]" />}
            title="Download on Wi-Fi only"
            subtitle="Pause offline saves on cellular data"
            checked={settings.wifiOnlyDownload}
            onChange={(v) => updateSettings({ wifiOnlyDownload: v })}
          />
          <div className="flex items-center gap-3 p-4">
            <Folder className="h-5 w-5 text-[#7C3AED]" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
                Saved in OXMI
              </p>
              <p className="tabular-nums text-xs text-slate-500 dark:text-[#94A3B8]">
                {savedSongs.length} tracks · {sizeLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={savedSongs.length === 0}
            onClick={() => {
              clearSavedSongs();
              showToast('Cleared saved tracks', 'info');
            }}
            className="flex w-full items-center gap-3 p-4 text-left text-sm font-semibold text-[#EF4444] transition hover:bg-red-500/5 disabled:opacity-40"
          >
            <Trash2 className="h-5 w-5" />
            <span>Clear all saved tracks</span>
          </button>
        </div>

        <p className="px-1 text-xs leading-relaxed text-slate-500 dark:text-[#64748B]">
          Saved tracks remain inside OXMI CHAT. Search, suggestions, and full playback are powered directly by YouTube / YouTube Music with Audius fallback, and lyrics load from LRCLIB.
        </p>
      </div>
    </div>
  );
}

function ToggleRow({
  icon,
  title,
  subtitle,
  checked,
  onChange,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 p-4 text-left"
    >
      <div className="flex items-center gap-3">
        {icon}
        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">{title}</p>
          <p className="text-xs text-slate-500 dark:text-[#94A3B8]">{subtitle}</p>
        </div>
      </div>
      <span
        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked ? 'bg-[#7C3AED]' : 'bg-slate-300 dark:bg-[#24304A]'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
            checked ? 'translate-x-5.5' : 'translate-x-0.5'
          }`}
        />
      </span>
    </button>
  );
}
