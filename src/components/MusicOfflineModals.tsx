import React, { useRef, useState } from 'react';
import {
  BookmarkCheck,
  Check,
  Download,
  Edit3,
  Gauge,
  Heart,
  ImagePlus,
  ListMusic,
  ListPlus,
  Minus,
  Music2,
  Play,
  Plus,
  RotateCcw,
  Sliders,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import {
  EQUALIZER_PRESETS,
  type EqualizerPresetId,
  type MusicSong,
  type SavedSong,
} from '../types/models';
import { useMusic } from '../context/MusicContext';
import { useOxmi } from '../context/OxmiContext';
import { formatBytes, readImageAsDataUrl } from '../services/offlineStore';
import { DateFormatter } from '../utils/helpers';

const EQ_LABELS = ['60Hz', '230Hz', '910Hz', '3.6k', '14k'];
const SPEED_PRESETS = [0.75, 0.85, 1, 1.15, 1.25, 1.5, 2];

export function AndroidSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/65 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] border border-slate-200 bg-white pb-safe shadow-2xl dark:border-[#24304A] dark:bg-[#0F1524] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-[#2A3754] sm:hidden" />
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-[#1E2942]">
          <div className="min-w-0">
            <h3 className="truncate font-display text-base font-extrabold text-slate-900 dark:text-[#F8FAFC]">
              {title}
            </h3>
            {subtitle && (
              <p className="truncate text-xs text-slate-500 dark:text-[#94A3B8]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:bg-[#1B253D]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmSheet({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  danger = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <AndroidSheet open={open} onClose={onClose} title={title}>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-[#CBD5E1]">{message}</p>
      <div className="mt-5 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[46px] rounded-2xl border border-slate-200 bg-slate-50 text-sm font-bold text-slate-700 active:scale-[0.98] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#CBD5E1]"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className={`min-h-[46px] rounded-2xl text-sm font-bold text-white active:scale-[0.98] ${
            danger ? 'bg-[#EF4444]' : 'oxmi-brand-gradient'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </AndroidSheet>
  );
}

export function EqualizerSpeedSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const {
    equalizer,
    settings,
    playbackSource,
    setEqualizerEnabled,
    setEqualizerPreset,
    setEqualizerBand,
    setEqualizerPreamp,
    setNormalizeVolume,
    setPlaybackSpeed,
    updateSettings,
  } = useMusic();

  const eqActiveOnSource =
    playbackSource === 'local' ||
    playbackSource === 'offline_download' ||
    playbackSource === 'offline_cache' ||
    playbackSource === 'jiosaavn' ||
    playbackSource === 'audius' ||
    playbackSource === null;

  return (
    <AndroidSheet
      open={open}
      onClose={onClose}
      title="Equalizer & Audio"
      subtitle="Meld-style 5-band EQ, tempo & silence skip"
    >
      <div className="space-y-5">
        {!eqActiveOnSource && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-700 dark:text-amber-300">
            5-band EQ & skip silence apply to Local Files, Downloaded, Cached, and direct Full Audio streams. Speed works on YouTube too.
          </div>
        )}

        {/* EQ Master Toggle */}
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-[#24304A] dark:bg-[#151D30]">
          <div className="flex items-center gap-3">
            <Sliders className="h-5 w-5 text-[#7C3AED]" />
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-[#F8FAFC]">5-Band Equalizer</p>
              <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                {equalizer.enabled ? `Active · ${EQUALIZER_PRESETS[equalizer.preset].label}` : 'Bypassed'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setEqualizerEnabled(!equalizer.enabled)}
            aria-label="Toggle equalizer"
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
              equalizer.enabled ? 'bg-[#7C3AED]' : 'bg-slate-300 dark:bg-[#24304A]'
            }`}
          >
            <span
              className={`h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                equalizer.enabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Presets */}
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
            EQ Presets
          </p>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(EQUALIZER_PRESETS) as EqualizerPresetId[])
              .filter((k) => k !== 'custom')
              .map((presetId) => {
                const active = equalizer.enabled && equalizer.preset === presetId;
                return (
                  <button
                    key={presetId}
                    type="button"
                    onClick={() => setEqualizerPreset(presetId)}
                    className={`min-h-[34px] rounded-xl px-3 text-xs font-bold transition active:scale-95 ${
                      active
                        ? 'oxmi-brand-gradient text-white shadow-sm'
                        : 'border border-slate-200 bg-white text-slate-700 dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#CBD5E1]'
                    }`}
                  >
                    {EQUALIZER_PRESETS[presetId].label}
                  </button>
                );
              })}
          </div>
        </div>

        {/* 5 Band Sliders */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-[#24304A] dark:bg-[#151D30]">
          <div className="space-y-3">
            {EQ_LABELS.map((label, idx) => {
              const val = equalizer.bands[idx] ?? 0;
              return (
                <div key={label} className="flex items-center gap-3">
                  <span className="w-11 text-xs font-bold text-slate-600 dark:text-[#CBD5E1]">
                    {label}
                  </span>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={1}
                    value={val}
                    onChange={(e) => setEqualizerBand(idx, Number(e.target.value))}
                    className="oxmi-slider flex-1"
                    style={{
                      background: `linear-gradient(to right, #7C3AED ${((val + 12) / 24) * 100}%, rgba(100,116,139,0.28) ${((val + 12) / 24) * 100}%)`,
                      height: '4px',
                      borderRadius: '9999px',
                    }}
                  />
                  <span className="w-10 text-right tabular-nums text-xs font-bold text-slate-700 dark:text-[#F8FAFC]">
                    {val > 0 ? `+${val}` : val}dB
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 border-t border-slate-200 pt-3 dark:border-[#24304A]">
            <div className="flex items-center gap-3">
              <Volume2 className="h-4 w-4 text-[#7C3AED]" />
              <span className="w-12 text-xs font-semibold text-slate-600 dark:text-[#CBD5E1]">
                Preamp
              </span>
              <input
                type="range"
                min={-6}
                max={6}
                step={1}
                value={equalizer.preampDb}
                onChange={(e) => setEqualizerPreamp(Number(e.target.value))}
                className="oxmi-slider flex-1"
                style={{
                  background: `linear-gradient(to right, #2563EB ${((equalizer.preampDb + 6) / 12) * 100}%, rgba(100,116,139,0.28) ${((equalizer.preampDb + 6) / 12) * 100}%)`,
                  height: '4px',
                  borderRadius: '9999px',
                }}
              />
              <span className="w-10 text-right tabular-nums text-xs font-bold text-slate-700 dark:text-[#F8FAFC]">
                {equalizer.preampDb > 0 ? `+${equalizer.preampDb}` : equalizer.preampDb}dB
              </span>
            </div>
          </div>
        </div>

        {/* Speed / Tempo */}
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-[#24304A] dark:bg-[#151D30]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Gauge className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]" />
              <span className="text-sm font-bold text-slate-900 dark:text-[#F8FAFC]">
                Tempo / Speed
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="tabular-nums text-sm font-extrabold text-[#7C3AED] dark:text-[#60A5FA]">
                {settings.playbackSpeed.toFixed(2).replace(/\.00$/, '')}x
              </span>
              {settings.playbackSpeed !== 1 && (
                <button
                  type="button"
                  onClick={() => setPlaybackSpeed(1)}
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-200 dark:hover:bg-[#24304A]"
                  aria-label="Reset speed"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <input
            type="range"
            min={0.5}
            max={2}
            step={0.05}
            value={settings.playbackSpeed}
            onChange={(e) => setPlaybackSpeed(Number(e.target.value))}
            className="oxmi-slider w-full"
            style={{
              background: `linear-gradient(to right, #7C3AED ${((settings.playbackSpeed - 0.5) / 1.5) * 100}%, rgba(100,116,139,0.28) ${((settings.playbackSpeed - 0.5) / 1.5) * 100}%)`,
              height: '4px',
              borderRadius: '9999px',
            }}
          />

          <div className="flex flex-wrap gap-1.5">
            {SPEED_PRESETS.map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setPlaybackSpeed(sp)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold tabular-nums transition ${
                  Math.abs(settings.playbackSpeed - sp) < 0.01
                    ? 'oxmi-brand-gradient text-white'
                    : 'bg-white text-slate-600 dark:bg-[#0F1524] dark:text-[#CBD5E1]'
                }`}
              >
                {sp}x
              </button>
            ))}
          </div>
        </div>

        {/* Audio Toggles */}
        <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white dark:divide-[#24304A] dark:border-[#24304A] dark:bg-[#151D30]">
          <MiniToggle
            label="Normalize volume"
            desc="Boost quieter offline tracks evenly"
            checked={equalizer.normalizeVolume}
            onChange={setNormalizeVolume}
          />
          <MiniToggle
            label="Preserve pitch"
            desc="Keep vocals natural when changing speed"
            checked={settings.preservePitch}
            onChange={(v) => updateSettings({ preservePitch: v })}
          />
          <MiniToggle
            label="Skip silence"
            desc="Auto-jump silent intros/gaps (offline audio)"
            checked={settings.skipSilence}
            onChange={(v) => updateSettings({ skipSilence: v })}
          />
        </div>
      </div>
    </AndroidSheet>
  );
}

function MiniToggle({
  label,
  desc,
  checked,
  onChange,
}: {
  label: string;
  desc: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex min-h-[54px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left"
    >
      <div>
        <p className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">{label}</p>
        <p className="text-xs text-slate-500 dark:text-[#94A3B8]">{desc}</p>
      </div>
      <span
        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked ? 'bg-[#7C3AED]' : 'bg-slate-300 dark:bg-[#24304A]'
        }`}
      >
        <span
          className={`mt-0.5 inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5.5' : 'translate-x-0.5'
          }`}
        />
      </span>
    </button>
  );
}

export function PlaylistPickerSheet({
  song,
  onClose,
}: {
  song: MusicSong | null;
  onClose: () => void;
}) {
  const { playlists, createPlaylist, addSongToPlaylist, removeSongFromPlaylist } = useMusic();
  const { showToast } = useOxmi();
  const [newName, setNewName] = useState('');

  if (!song) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newName.trim();
    if (!clean) return;
    const pl = createPlaylist(clean);
    addSongToPlaylist(pl.id, song);
    setNewName('');
    showToast(`Added to "${pl.name}"`, 'success');
    onClose();
  };

  return (
    <AndroidSheet
      open={Boolean(song)}
      onClose={onClose}
      title="Add to Offline Playlist"
      subtitle={song.title}
    >
      <form onSubmit={handleCreate} className="mb-4 flex gap-2">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New playlist name..."
          className="min-h-[44px] flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 outline-none focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
        />
        <button
          type="submit"
          disabled={!newName.trim()}
          className="min-h-[44px] rounded-2xl oxmi-brand-gradient px-4 text-xs font-bold text-white disabled:opacity-40"
        >
          <Plus className="h-4 w-4" />
        </button>
      </form>

      {playlists.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-500 dark:text-[#94A3B8]">
          Create your first offline playlist above.
        </p>
      ) : (
        <div className="space-y-1.5">
          {playlists.map((pl) => {
            const exists = pl.songs.some((s) => s.id === song.id);
            return (
              <button
                key={pl.id}
                type="button"
                onClick={() => {
                  if (exists) {
                    removeSongFromPlaylist(pl.id, song.id);
                    showToast(`Removed from "${pl.name}"`, 'info');
                  } else {
                    addSongToPlaylist(pl.id, song);
                    showToast(`Added to "${pl.name}"`, 'success');
                  }
                }}
                className="flex min-h-[52px] w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-left active:scale-[0.99] dark:border-[#24304A] dark:bg-[#151D30]"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900 dark:text-[#F8FAFC]">
                    {pl.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                    {pl.songs.length} tracks
                  </p>
                </div>
                {exists ? (
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#22C55E]/15 text-[#22C55E]">
                    <Check className="h-4 w-4" />
                  </span>
                ) : (
                  <Plus className="h-4 w-4 text-slate-400" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </AndroidSheet>
  );
}

export function LocalSongEditorSheet({
  song,
  onClose,
}: {
  song: MusicSong | null;
  onClose: () => void;
}) {
  const { updateLocalSong } = useMusic();
  const { showToast } = useOxmi();
  const coverRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState(song?.title ?? '');
  const [artist, setArtist] = useState(song?.artist ?? '');
  const [album, setAlbum] = useState(song?.album ?? '');
  const [thumb, setThumb] = useState(song?.thumbnailUrl ?? '');

  React.useEffect(() => {
    setTitle(song?.title ?? '');
    setArtist(song?.artist ?? '');
    setAlbum(song?.album ?? '');
    setThumb(song?.thumbnailUrl ?? '');
  }, [song]);

  if (!song) return null;

  const handleCoverPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImageAsDataUrl(file, 512);
      setThumb(dataUrl);
    } catch {
      showToast('Could not read image', 'error');
    }
    e.target.value = '';
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateLocalSong(song.id, {
      title: title.trim() || song.title,
      artist: artist.trim() || 'Local Device',
      album: album.trim() || 'Local Storage',
      thumbnailUrl: thumb || undefined,
    });
    showToast('Updated local track', 'success');
    onClose();
  };

  return (
    <AndroidSheet open={Boolean(song)} onClose={onClose} title="Edit Local File" subtitle={song.localFileName}>
      <form onSubmit={handleSave} className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 dark:border-[#24304A] dark:bg-[#1B253D]">
            {thumb ? (
              <img src={thumb} alt={title} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[#60A5FA]">
                <Music2 className="h-8 w-8" />
              </div>
            )}
          </div>
          <div className="space-y-2">
            <input
              ref={coverRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleCoverPick}
            />
            <button
              type="button"
              onClick={() => coverRef.current?.click()}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-bold text-slate-800 dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
            >
              <ImagePlus className="h-4 w-4 text-[#7C3AED]" />
              Choose Cover
            </button>
            {thumb && (
              <button
                type="button"
                onClick={() => setThumb('')}
                className="block text-xs font-semibold text-[#EF4444]"
              >
                Remove cover
              </button>
            )}
          </div>
        </div>

        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-slate-500 dark:text-[#94A3B8]">Title</span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="min-h-[44px] w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 outline-none focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-slate-500 dark:text-[#94A3B8]">Artist</span>
          <input
            type="text"
            value={artist}
            onChange={(e) => setArtist(e.target.value)}
            className="min-h-[44px] w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 outline-none focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-slate-500 dark:text-[#94A3B8]">Album</span>
          <input
            type="text"
            value={album}
            onChange={(e) => setAlbum(e.target.value)}
            className="min-h-[44px] w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 outline-none focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
          />
        </label>

        <button
          type="submit"
          className="min-h-[48px] w-full rounded-2xl oxmi-brand-gradient text-sm font-bold text-white shadow-lg shadow-[#7C3AED]/25"
        >
          Save Changes
        </button>
      </form>
    </AndroidSheet>
  );
}

export function LyricsEditorSheet({
  song,
  initialLyrics,
  open,
  onClose,
  onSaved,
}: {
  song: MusicSong;
  initialLyrics: string;
  open: boolean;
  onClose: () => void;
  onSaved: (text: string) => void;
}) {
  const { saveCustomLyrics, getLyricsOffset, setLyricsOffset } = useMusic();
  const { showToast } = useOxmi();
  const [text, setText] = useState(initialLyrics);
  const offsetMs = getLyricsOffset(song.id);

  React.useEffect(() => {
    setText(initialLyrics);
  }, [initialLyrics, open]);

  const handleSave = async () => {
    await saveCustomLyrics(song.id, text.trim());
    onSaved(text.trim());
    showToast('Lyrics saved offline', 'success');
    onClose();
  };

  return (
    <AndroidSheet open={open} onClose={onClose} title="Offline Lyrics & Sync" subtitle={song.title}>
      <div className="space-y-4">
        {/* Sync Offset */}
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-[#24304A] dark:bg-[#151D30]">
          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-[#F8FAFC]">Timing Offset</p>
            <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">Shift synced lyrics earlier/later</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLyricsOffset(song.id, offsetMs - 100)}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-slate-700 shadow-sm dark:bg-[#0F1524] dark:text-[#F8FAFC]"
              aria-label="Earlier"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-12 text-center tabular-nums text-xs font-extrabold text-[#7C3AED] dark:text-[#60A5FA]">
              {offsetMs > 0 ? `+${(offsetMs / 1000).toFixed(1)}` : (offsetMs / 1000).toFixed(1)}s
            </span>
            <button
              type="button"
              onClick={() => setLyricsOffset(song.id, offsetMs + 100)}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-slate-700 shadow-sm dark:bg-[#0F1524] dark:text-[#F8FAFC]"
              aria-label="Later"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-slate-500 dark:text-[#94A3B8]">
            Paste LRC ([00:12.50] line) or plain lyrics
          </span>
          <textarea
            rows={9}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="[00:00.00] First line of song..."
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs leading-relaxed text-slate-900 outline-none focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
          />
        </label>

        <button
          type="button"
          onClick={handleSave}
          className="min-h-[48px] w-full rounded-2xl oxmi-brand-gradient text-sm font-bold text-white"
        >
          Save Lyrics Offline
        </button>
      </div>
    </AndroidSheet>
  );
}

export function SongActionSheet({
  song,
  savedInfo,
  onClose,
  onAddToPlaylist,
  onEditLocal,
  onRemoveFromPlaylist,
}: {
  song: MusicSong | null;
  savedInfo?: SavedSong;
  onClose: () => void;
  onAddToPlaylist: (song: MusicSong) => void;
  onEditLocal?: (song: MusicSong) => void;
  onRemoveFromPlaylist?: () => void;
}) {
  const {
    isLiked,
    toggleLike,
    isSaved,
    saveSong,
    removeSavedSong,
    removeLocalSong,
    playNext,
    addToQueue,
    playQueue,
  } = useMusic();
  const { showToast } = useOxmi();

  if (!song) return null;
  const liked = isLiked(song.id);
  const saved = isSaved(song.id);

  const badgeText = song.isLocal
    ? song.isVideo
      ? 'Local Video Audio'
      : 'Local File'
    : savedInfo?.assetKind === 'full_audio'
      ? `Offline Full · ${formatBytes(savedInfo.fileSizeBytes)}`
      : savedInfo?.assetKind === 'preview_audio'
        ? `Offline 30s Preview · ${formatBytes(savedInfo.fileSizeBytes)}`
        : song.durationSeconds
          ? DateFormatter.formatSeconds(song.durationSeconds)
          : 'Stream';

  return (
    <AndroidSheet open={Boolean(song)} onClose={onClose} title={song.title} subtitle={`${song.artist} · ${badgeText}`}>
      <div className="space-y-1">
        <ActionItem
          icon={<Play className="h-4 w-4" />}
          label="Play now"
          onClick={() => {
            playQueue([song], 0);
            onClose();
          }}
        />
        <ActionItem
          icon={<ListMusic className="h-4 w-4" />}
          label="Play next"
          onClick={() => {
            playNext(song);
            showToast('Queued to play next', 'info');
            onClose();
          }}
        />
        <ActionItem
          icon={<ListPlus className="h-4 w-4" />}
          label="Add to queue"
          onClick={() => {
            addToQueue(song);
            showToast('Added to queue', 'info');
            onClose();
          }}
        />
        <ActionItem
          icon={<Heart className={`h-4 w-4 ${liked ? 'fill-[#EF4444] text-[#EF4444]' : ''}`} />}
          label={liked ? 'Remove from Liked Songs' : 'Add to Liked Songs'}
          onClick={() => {
            toggleLike(song);
            onClose();
          }}
        />
        <ActionItem
          icon={<ListPlus className="h-4 w-4 text-[#7C3AED]" />}
          label="Add to Offline Playlist"
          onClick={() => {
            const target = song;
            onClose();
            onAddToPlaylist(target);
          }}
        />

        {!song.isLocal && (
          <ActionItem
            icon={
              saved ? (
                <BookmarkCheck className="h-4 w-4 text-[#22C55E]" />
              ) : (
                <Download className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]" />
              )
            }
            label={saved ? 'Remove offline download' : 'Download for offline'}
            danger={saved}
            onClick={() => {
              if (saved) {
                removeSavedSong(song.id);
                showToast('Removed offline copy', 'info');
              } else {
                const res = saveSong(song);
                if (res === 'queued') showToast('Downloading full audio for offline...', 'success');
                else if (res === 'offline') showToast('Queued — will download when online', 'info');
                else if (res === 'wifi_only') showToast('Paused — Wi-Fi only mode is ON', 'info');
                else if (res === 'already_saved') showToast('Already downloaded offline', 'info');
                else showToast('Already in download queue', 'info');
              }
              onClose();
            }}
          />
        )}

        {song.isLocal && onEditLocal && (
          <ActionItem
            icon={<Edit3 className="h-4 w-4 text-[#7C3AED]" />}
            label="Edit title, artist & cover"
            onClick={() => {
              const target = song;
              onClose();
              onEditLocal(target);
            }}
          />
        )}

        {onRemoveFromPlaylist && (
          <ActionItem
            icon={<Trash2 className="h-4 w-4" />}
            label="Remove from this playlist"
            danger
            onClick={() => {
              onRemoveFromPlaylist();
              onClose();
            }}
          />
        )}

        {song.isLocal && (
          <ActionItem
            icon={<Trash2 className="h-4 w-4" />}
            label="Delete local file from OXMI"
            danger
            onClick={() => {
              void removeLocalSong(song.id);
              showToast('Removed local file', 'info');
              onClose();
            }}
          />
        )}
      </div>
    </AndroidSheet>
  );
}

function ActionItem({
  icon,
  label,
  danger = false,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-[48px] w-full items-center gap-3.5 rounded-2xl px-3.5 text-left text-sm font-semibold transition active:bg-slate-100 dark:active:bg-[#1B253D] ${
        danger ? 'text-[#EF4444]' : 'text-slate-800 dark:text-[#F8FAFC]'
      }`}
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 dark:bg-[#151D30]">
        {icon}
      </span>
      <span>{label}</span>
    </button>
  );
}
