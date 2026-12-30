import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Loader2,
  Music2,
  Search,
  X,
} from 'lucide-react';
import type { MusicSong, OfflinePlaylist } from '../types/models';
import { useMusic } from '../context/MusicContext';
import { searchMusicSongs } from '../services/musicApi';
import { AndroidSheet } from './MusicOfflineModals';

type PickerSource = 'all' | 'downloads' | 'local' | 'liked' | 'recent' | 'online';

function formatDur(sec?: number): string {
  if (!sec || !Number.isFinite(sec) || sec <= 0) return '';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function PlaylistSongPickerSheet({
  open,
  mode,
  targetPlaylist,
  onClose,
  onCreate,
  onAddSongs,
}: {
  open: boolean;
  mode: 'create' | 'add';
  targetPlaylist?: OfflinePlaylist | null;
  onClose: () => void;
  onCreate?: (name: string, description: string, songs: MusicSong[]) => void;
  onAddSongs?: (playlistId: string, songs: MusicSong[]) => void;
}) {
  const { savedSongs, localSongs, likedSongs, recentSongs, effectiveOffline } = useMusic();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [source, setSource] = useState<PickerSource>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [onlineResults, setOnlineResults] = useState<MusicSong[]>([]);
  const [onlineLoading, setOnlineLoading] = useState(false);
  const [selectedMap, setSelectedMap] = useState<Map<string, MusicSong>>(new Map());

  useEffect(() => {
    if (!open) return;
    setName('');
    setDescription('');
    setSource('all');
    setSearchTerm('');
    setOnlineResults([]);
    setSelectedMap(new Map());
  }, [open, targetPlaylist?.id, mode]);

  const existingIds = useMemo(() => {
    if (mode === 'add' && targetPlaylist) {
      return new Set(targetPlaylist.songs.map((s) => s.id));
    }
    return new Set<string>();
  }, [mode, targetPlaylist]);

  const localPools = useMemo(() => {
    const downloads = savedSongs.map((s) => s.song);
    const seen = new Set<string>();
    const all: MusicSong[] = [];
    for (const s of [...downloads, ...localSongs, ...likedSongs, ...recentSongs]) {
      if (!s?.id || seen.has(s.id)) continue;
      seen.add(s.id);
      all.push(s);
    }
    return { all, downloads, local: localSongs, liked: likedSongs, recent: recentSongs };
  }, [savedSongs, localSongs, likedSongs, recentSongs]);

  useEffect(() => {
    if (!open || source !== 'online' || effectiveOffline) return;
    const q = searchTerm.trim();
    if (!q) {
      setOnlineResults([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      setOnlineLoading(true);
      try {
        const res = await searchMusicSongs(q, 18);
        setOnlineResults(res);
      } catch {
        setOnlineResults([]);
      } finally {
        setOnlineLoading(false);
      }
    }, 380);
    return () => window.clearTimeout(timer);
  }, [open, source, searchTerm, effectiveOffline]);

  const visibleSongs = useMemo(() => {
    const base =
      source === 'online'
        ? onlineResults
        : source === 'downloads'
          ? localPools.downloads
          : source === 'local'
            ? localPools.local
            : source === 'liked'
              ? localPools.liked
              : source === 'recent'
                ? localPools.recent
                : localPools.all;

    const clean = searchTerm.trim().toLowerCase();
    const filtered =
      source === 'online' || !clean
        ? base
        : base.filter(
            (s) =>
              s.title.toLowerCase().includes(clean) ||
              s.artist.toLowerCase().includes(clean) ||
              (s.album ?? '').toLowerCase().includes(clean)
          );

    return filtered.filter((s) => !existingIds.has(s.id));
  }, [source, onlineResults, localPools, searchTerm, existingIds]);

  const toggleSong = (song: MusicSong) => {
    setSelectedMap((prev) => {
      const next = new Map(prev);
      if (next.has(song.id)) next.delete(song.id);
      else next.set(song.id, song);
      return next;
    });
  };

  const selectAllVisible = () => {
    setSelectedMap((prev) => {
      const next = new Map(prev);
      for (const s of visibleSongs) next.set(s.id, s);
      return next;
    });
  };

  const clearSelection = () => setSelectedMap(new Map());

  const selectedCount = selectedMap.size;
  const canSubmit = mode === 'create' ? name.trim().length > 0 : selectedCount > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const chosen = Array.from(selectedMap.values());
    if (mode === 'create') {
      if (!name.trim()) return;
      onCreate?.(name.trim(), description.trim(), chosen);
      onClose();
    } else if (targetPlaylist && chosen.length > 0) {
      onAddSongs?.(targetPlaylist.id, chosen);
      onClose();
    }
  };

  const chips: Array<{ id: PickerSource; label: string }> = [
    { id: 'all', label: `All (${localPools.all.filter((s) => !existingIds.has(s.id)).length})` },
    { id: 'downloads', label: 'Downloads' },
    { id: 'liked', label: 'Liked' },
    { id: 'local', label: 'Local' },
    { id: 'recent', label: 'Recent' },
    ...(effectiveOffline ? [] : [{ id: 'online' as const, label: 'Online Search' }]),
  ];

  return (
    <AndroidSheet
      open={open}
      onClose={onClose}
      title={mode === 'create' ? 'New Offline Playlist' : `Add Songs`}
      subtitle={
        mode === 'create'
          ? 'Name your playlist & pick songs right away'
          : targetPlaylist
            ? `Adding to "${targetPlaylist.name}"`
            : undefined
      }
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode === 'create' && (
          <div className="space-y-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Playlist name (e.g., Night Drive, Gym)"
              autoFocus
              className="min-h-[46px] w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
            />
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional description or mood note"
              className="min-h-[40px] w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-xs text-slate-900 outline-none focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
            />
          </div>
        )}

        {/* Source filter chips */}
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
          {chips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setSource(chip.id)}
              className={`min-h-[32px] shrink-0 rounded-full px-3 text-[11px] font-bold transition ${
                source === chip.id
                  ? 'oxmi-brand-gradient text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#CBD5E1]'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Search input */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={
              source === 'online'
                ? 'Search YouTube / songs to add...'
                : 'Filter saved, liked, or local songs...'
            }
            className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-slate-50 pl-10 pr-9 text-xs text-slate-900 outline-none focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200 dark:hover:bg-[#24304A]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Selection status row */}
        <div className="flex items-center justify-between px-0.5 text-[11px]">
          <span className="font-bold text-slate-600 dark:text-[#CBD5E1]">
            {selectedCount} selected
          </span>
          <div className="flex items-center gap-2">
            {visibleSongs.length > 0 && (
              <button
                type="button"
                onClick={selectAllVisible}
                className="font-bold text-[#7C3AED] dark:text-[#A78BFA]"
              >
                Select all
              </button>
            )}
            {selectedCount > 0 && (
              <button
                type="button"
                onClick={clearSelection}
                className="font-bold text-slate-500 dark:text-[#94A3B8]"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Multi-select song list */}
        <div className="max-h-[38vh] overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50/70 dark:border-[#24304A] dark:bg-[#0B0F1B]/70">
          {source === 'online' && onlineLoading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-500 dark:text-[#94A3B8]">
              <Loader2 className="h-4 w-4 animate-spin text-[#7C3AED]" />
              Searching songs...
            </div>
          ) : visibleSongs.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-xs font-semibold text-slate-600 dark:text-[#CBD5E1]">
                {source === 'online'
                  ? searchTerm.trim()
                    ? 'No matching songs found'
                    : 'Type a song or artist name to search online'
                  : localPools.all.length === 0
                    ? 'No saved or liked songs yet — switch to Online Search to add songs!'
                    : 'No matching songs left to add'}
              </p>
              {source !== 'online' && !effectiveOffline && (
                <button
                  type="button"
                  onClick={() => setSource('online')}
                  className="mt-2.5 inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-[#7C3AED]/15 px-3 text-xs font-bold text-[#7C3AED] dark:text-[#A78BFA]"
                >
                  <Search className="h-3.5 w-3.5" />
                  Search Online Songs
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-200/70 dark:divide-[#1E2942]">
              {visibleSongs.map((song) => {
                const checked = selectedMap.has(song.id);
                const dur = formatDur(song.durationSeconds);
                return (
                  <button
                    key={song.id}
                    type="button"
                    onClick={() => toggleSong(song)}
                    className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition ${
                      checked
                        ? 'bg-[#7C3AED]/12 dark:bg-[#7C3AED]/20'
                        : 'hover:bg-slate-100/80 dark:hover:bg-[#151D30]'
                    }`}
                  >
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-slate-200 dark:bg-[#1B253D]">
                      {song.thumbnailUrl ? (
                        <img
                          src={song.thumbnailUrl}
                          alt={song.title}
                          className="h-full w-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[#7C3AED]">
                          <Music2 className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-slate-900 dark:text-[#F8FAFC]">
                        {song.title}
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-[#94A3B8]">
                        {song.artist}
                        {dur ? ` · ${dur}` : ''}
                      </p>
                    </div>
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition ${
                        checked
                          ? 'border-[#7C3AED] bg-[#7C3AED] text-white'
                          : 'border-slate-300 bg-white dark:border-[#334155] dark:bg-[#111827]'
                      }`}
                    >
                      {checked && <Check className="h-3.5 w-3.5" />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Sticky submit action */}
        <button
          type="submit"
          disabled={!canSubmit}
          className="min-h-[48px] w-full rounded-2xl oxmi-brand-gradient text-sm font-bold text-white shadow-lg shadow-[#7C3AED]/20 disabled:opacity-40"
        >
          {mode === 'create'
            ? selectedCount > 0
              ? `Create Playlist (${selectedCount} ${selectedCount === 1 ? 'song' : 'songs'})`
              : 'Create Empty Playlist'
            : selectedCount > 0
              ? `Add ${selectedCount} ${selectedCount === 1 ? 'Song' : 'Songs'}`
              : 'Select Songs to Add'}
        </button>
      </form>
    </AndroidSheet>
  );
}
