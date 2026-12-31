import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BarChart3,
  CloudOff,
  Download,
  FileDown,
  FileUp,
  FolderOpen,
  Gauge,
  Hand,
  HardDrive,
  Headphones,
  Heart,
  History,
  Image as ImageIcon,
  ListMusic,
  Mic2,
  Moon,
  Palette,
  RefreshCw,
  Search,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Type,
  Video,
  Wifi,
  Wrench,
  X,
} from 'lucide-react';
import {
  ARTWORK_CACHE_LIMITS_MB,
  REVERB_PRESETS,
  SONG_CACHE_LIMITS_MB,
  type AudioQuality,
  type LyricsAlign,
  type LyricsScale,
  type MusicStartupTab,
  type OfflineSortOption,
  type PlayerThemeStyle,
} from '../types/models';
import { useMusic } from '../context/MusicContext';
import { useOxmi } from '../context/OxmiContext';
import { formatBytes } from '../services/offlineStore';
import { getTasteSummary, TASTE_PROFILE_STORAGE_KEY } from '../services/recommendationEngine';
import { estimateBrowserStorageQuota } from '../services/echoAudioLab';
import { ConfirmSheet, EqualizerSpeedSheet } from './MusicOfflineModals';
import { AudioLabSheet } from './EchoAudioLabSheet';

function limitLabel(mb: number): string {
  if (mb <= 0) return 'Unlimited';
  if (mb >= 1024) return `${(mb / 1024).toFixed(mb % 1024 === 0 ? 0 : 1)} GB`;
  return `${mb} MB`;
}

export function MusicSettingsView({
  onBack,
  onOpenDownloads,
  onOpenStats,
  onOpenLocalImport,
}: {
  onBack: () => void;
  onOpenDownloads: () => void;
  onOpenStats: () => void;
  onOpenLocalImport: () => void;
}) {
  const {
    settings,
    equalizer,
    savedSongs,
    localSongs,
    downloadQueue,
    storageBreakdown,
    lastBackupAt,
    updateSettings,
    clearSavedSongs,
    clearLocalSongs,
    clearAudioCache,
    clearArtworkCache,
    clearLyricsCache,
    clearOrphanedStorage,
    exportBackupJson,
    importBackupJson,
    saveBackupSnapshot,
    restoreBackupSnapshot,
    resetStats,
    tasteProfile,
    exportTasteProfileJson,
    resetTasteProfile,
    audioLab,
    updateAudioLab,
    resetAudioEngine,
    clearTempPlaybackCache,
    verifyOfflineIntegrity,
  } = useMusic();
  const { showToast } = useOxmi();

  const [eqOpen, setEqOpen] = useState(false);
  const [audioLabOpen, setAudioLabOpen] = useState(false);
  const [settingsQuery, setSettingsQuery] = useState('');
  const [storageQuota, setStorageQuota] = useState<{ usageBytes: number; quotaBytes: number } | null>(null);
  const [checkingIntegrity, setCheckingIntegrity] = useState(false);
  const [confirmAction, setConfirmAction] = useState<
    null | 'downloads' | 'cache' | 'artwork' | 'lyrics' | 'local' | 'stats' | 'taste'
  >(null);
  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');
  const importRef = useRef<HTMLInputElement | null>(null);
  const tasteSummary = getTasteSummary(tasteProfile);

  useEffect(() => {
    let active = true;
    void estimateBrowserStorageQuota().then((q) => {
      if (active) setStorageQuota(q);
    });
    return () => {
      active = false;
    };
  }, [
    storageBreakdown.downloadsBytes,
    storageBreakdown.cacheBytes,
    storageBreakdown.localBytes,
    storageBreakdown.artworkBytes,
    storageBreakdown.lyricsBytes,
  ]);

  const normQuery = settingsQuery.trim().toLowerCase();
  const matchesSection = (...keywords: string[]) => {
    if (!normQuery) return true;
    return keywords.some((k) => k.toLowerCase().includes(normQuery));
  };

  const audioLabSummary = useMemo(() => {
    const parts: string[] = [];
    if (audioLab.reverbPreset !== 'off') parts.push(`Reverb: ${REVERB_PRESETS[audioLab.reverbPreset].label}`);
    if (audioLab.spatial8D) parts.push('8D');
    if (audioLab.mono) parts.push('Mono');
    if (Math.abs(audioLab.balance) > 0.02) {
      parts.push(audioLab.balance < 0 ? `L ${Math.round(Math.abs(audioLab.balance) * 100)}%` : `R ${Math.round(audioLab.balance * 100)}%`);
    }
    if (audioLab.limiterEnabled) parts.push('Limiter');
    if (audioLab.fadeMs > 0) parts.push(`${audioLab.fadeMs}ms fade`);
    return parts.length > 0 ? parts.join(' · ') : 'Balance, Reverb, 8D Spatial, Mono & Limiter';
  }, [audioLab]);

  const totalUsed =
    storageBreakdown.downloadsBytes +
    storageBreakdown.cacheBytes +
    storageBreakdown.localBytes +
    storageBreakdown.artworkBytes +
    storageBreakdown.lyricsBytes;

  const pctOf = (v: number) => (totalUsed > 0 ? Math.max(2, (v / totalUsed) * 100) : 0);
  const activeQueueCount = downloadQueue.filter(
    (d) => d.state === 'queued' || d.state === 'running' || d.state === 'paused' || d.state === 'failed'
  ).length;

  const songLimitIdx = Math.max(
    0,
    SONG_CACHE_LIMITS_MB.indexOf(settings.maxSongCacheMb as (typeof SONG_CACHE_LIMITS_MB)[number])
  );
  const artLimitIdx = Math.max(
    0,
    ARTWORK_CACHE_LIMITS_MB.indexOf(settings.maxArtworkCacheMb as (typeof ARTWORK_CACHE_LIMITS_MB)[number])
  );

  const handleExportBackup = async () => {
    try {
      const json = await exportBackupJson();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `oxmi-music-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Backup exported successfully', 'success');
    } catch {
      showToast('Failed to export backup', 'error');
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = await importBackupJson(text, restoreMode);
      showToast(
        `Restored ${res.playlists} playlists, ${res.likes} likes, ${res.lyrics} lyrics`,
        'success'
      );
    } catch {
      showToast('Invalid backup JSON file', 'error');
    }
    e.target.value = '';
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-[#F8FAFC] dark:bg-[#070A14]">
      <header className="pt-safe sticky top-0 z-20 flex items-center gap-2.5 border-b border-slate-200/80 bg-white/90 px-3 py-3 backdrop-blur-md dark:border-[#24304A]/80 dark:bg-[#0B0F1B]/90">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC]">
            Music & Offline Settings
          </h1>
          <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
            Storage, Downloads, Local Files, EQ & Backup
          </p>
        </div>
      </header>

      <div className="mx-auto w-full max-w-xl space-y-5 px-4 py-4 pb-32">
        {/* Live Settings Search */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={settingsQuery}
            onChange={(e) => setSettingsQuery(e.target.value)}
            placeholder="Search settings (reverb, 8D, wake lock, theme, backup)…"
            className="min-h-[44px] w-full rounded-2xl border border-slate-200 bg-white pl-10 pr-9 text-sm font-medium text-slate-900 shadow-xs outline-none transition focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#111827] dark:text-[#F8FAFC]"
          />
          {settingsQuery && (
            <button
              type="button"
              onClick={() => setSettingsQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1B253D]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* 1. STORAGE OVERVIEW CARD (Meld StorageSettingsScreen) */}
        {matchesSection('storage', 'usage', 'offline storage', 'clean', 'downloads', 'cache', 'local', 'artwork', 'lyrics') && (
        <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-[#24304A] dark:bg-[#111827]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7C3AED]/15 text-[#7C3AED]">
                <HardDrive className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                  Offline Storage Usage
                </h2>
                <p className="tabular-nums text-xs text-slate-500 dark:text-[#94A3B8]">
                  {formatBytes(totalUsed)} stored inside OXMI
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                const freed = await clearOrphanedStorage();
                showToast(
                  freed > 0 ? `Cleaned ${formatBytes(freed)} unused data` : 'Storage is already clean',
                  'info'
                );
              }}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-slate-100 px-3 text-xs font-bold text-slate-700 active:scale-95 dark:bg-[#1B253D] dark:text-[#CBD5E1]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Clean
            </button>
          </div>

          {/* Segmented Bar */}
          <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#1B253D]">
            {storageBreakdown.downloadsBytes > 0 && (
              <div
                className="h-full bg-[#22C55E]"
                style={{ width: `${pctOf(storageBreakdown.downloadsBytes)}%` }}
              />
            )}
            {storageBreakdown.localBytes > 0 && (
              <div
                className="h-full bg-[#7C3AED]"
                style={{ width: `${pctOf(storageBreakdown.localBytes)}%` }}
              />
            )}
            {storageBreakdown.cacheBytes > 0 && (
              <div
                className="h-full bg-[#2563EB]"
                style={{ width: `${pctOf(storageBreakdown.cacheBytes)}%` }}
              />
            )}
            {storageBreakdown.artworkBytes > 0 && (
              <div
                className="h-full bg-[#F59E0B]"
                style={{ width: `${pctOf(storageBreakdown.artworkBytes)}%` }}
              />
            )}
            {storageBreakdown.lyricsBytes > 0 && (
              <div
                className="h-full bg-[#38BDF8]"
                style={{ width: `${pctOf(storageBreakdown.lyricsBytes)}%` }}
              />
            )}
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-2 text-xs">
            <LegendItem color="bg-[#22C55E]" label={`Downloads (${savedSongs.length})`} value={formatBytes(storageBreakdown.downloadsBytes)} />
            <LegendItem color="bg-[#7C3AED]" label={`Local (${localSongs.length})`} value={formatBytes(storageBreakdown.localBytes)} />
            <LegendItem color="bg-[#2563EB]" label={`Song cache (${storageBreakdown.cacheCount})`} value={formatBytes(storageBreakdown.cacheBytes)} />
            <LegendItem color="bg-[#F59E0B]" label={`Artwork (${storageBreakdown.artworkCount})`} value={formatBytes(storageBreakdown.artworkBytes)} />
            <LegendItem color="bg-[#38BDF8]" label={`Lyrics (${storageBreakdown.lyricsCount})`} value={formatBytes(storageBreakdown.lyricsBytes)} />
          </div>
        </section>
        )}

        {/* 2. OFFLINE & DOWNLOADS */}
        {matchesSection('offline', 'download', 'wifi', 'liked', 'auto-cache', 'queue', 'mobile data') && (
        <SettingsGroup title="Offline & Downloads">
          <ToggleRow
            icon={<CloudOff className="h-5 w-5 text-[#7C3AED]" />}
            title="Offline mode"
            subtitle="Only show & play downloaded, cached and local tracks"
            checked={settings.offlineMode}
            onChange={(v) => updateSettings({ offlineMode: v })}
          />
          <ToggleRow
            icon={<Wifi className="h-5 w-5 text-[#2563EB] dark:text-[#60A5FA]" />}
            title="Download on Wi-Fi only"
            subtitle="Pause offline downloads & auto-cache on mobile data"
            checked={settings.wifiOnlyDownload}
            onChange={(v) => updateSettings({ wifiOnlyDownload: v })}
          />
          <ToggleRow
            icon={<Heart className="h-5 w-5 text-[#EF4444]" />}
            title="Auto-download liked songs"
            subtitle="Queue every newly liked track for offline listening"
            checked={settings.autoDownloadLiked}
            onChange={(v) => updateSettings({ autoDownloadLiked: v })}
          />
          <ToggleRow
            icon={<Download className="h-5 w-5 text-[#22C55E]" />}
            title="Auto-cache played songs"
            subtitle="Keep recently streamed tracks cached offline"
            checked={settings.autoCachePlayed}
            onChange={(v) => updateSettings({ autoCachePlayed: v })}
          />
          <NavRow
            icon={<ListMusic className="h-5 w-5 text-[#7C3AED]" />}
            title="Download queue manager"
            subtitle={activeQueueCount > 0 ? `${activeQueueCount} pending / active downloads` : 'No active downloads'}
            onClick={onOpenDownloads}
          />
        </SettingsGroup>
        )}

        {/* 3. CACHE LIMITS (Meld SongCacheLimitsMb) */}
        {matchesSection('cache', 'limit', 'cleanup', 'song cache', 'artwork cache', 'lru', 'clear', 'lyrics cache', 'downloads') && (
        <SettingsGroup title="Cache Limits & Cleanup">
          <div className="space-y-2 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <HardDrive className="h-4.5 w-4.5 text-[#2563EB] dark:text-[#60A5FA]" />
                <span className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
                  Max song cache size
                </span>
              </div>
              <span className="tabular-nums text-xs font-extrabold text-[#7C3AED] dark:text-[#60A5FA]">
                {limitLabel(settings.maxSongCacheMb)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={SONG_CACHE_LIMITS_MB.length - 1}
              step={1}
              value={songLimitIdx}
              onChange={(e) =>
                updateSettings({ maxSongCacheMb: SONG_CACHE_LIMITS_MB[Number(e.target.value)] })
              }
              className="oxmi-slider w-full"
              style={{
                background: `linear-gradient(to right, #7C3AED ${(songLimitIdx / (SONG_CACHE_LIMITS_MB.length - 1)) * 100}%, rgba(100,116,139,0.28) ${(songLimitIdx / (SONG_CACHE_LIMITS_MB.length - 1)) * 100}%)`,
                height: '4px',
                borderRadius: '9999px',
              }}
            />
            <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
              Oldest played cache auto-clears first (LRU). Explicit downloads are never removed.
            </p>
          </div>

          <div className="space-y-2 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ImageIcon className="h-4.5 w-4.5 text-[#F59E0B]" />
                <span className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
                  Max artwork cache
                </span>
              </div>
              <span className="tabular-nums text-xs font-extrabold text-[#F59E0B]">
                {limitLabel(settings.maxArtworkCacheMb)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={ARTWORK_CACHE_LIMITS_MB.length - 1}
              step={1}
              value={artLimitIdx}
              onChange={(e) =>
                updateSettings({ maxArtworkCacheMb: ARTWORK_CACHE_LIMITS_MB[Number(e.target.value)] })
              }
              className="oxmi-slider w-full"
              style={{
                background: `linear-gradient(to right, #F59E0B ${(artLimitIdx / (ARTWORK_CACHE_LIMITS_MB.length - 1)) * 100}%, rgba(100,116,139,0.28) ${(artLimitIdx / (ARTWORK_CACHE_LIMITS_MB.length - 1)) * 100}%)`,
                height: '4px',
                borderRadius: '9999px',
              }}
            />
          </div>

          <ClearRow
            label={`Clear song cache (${formatBytes(storageBreakdown.cacheBytes)})`}
            disabled={storageBreakdown.cacheCount === 0}
            onClick={() => setConfirmAction('cache')}
          />
          <ClearRow
            label={`Clear artwork cache (${formatBytes(storageBreakdown.artworkBytes)})`}
            disabled={storageBreakdown.artworkCount === 0}
            onClick={() => setConfirmAction('artwork')}
          />
          <ClearRow
            label={`Clear offline lyrics cache (${storageBreakdown.lyricsCount})`}
            disabled={storageBreakdown.lyricsCount === 0}
            onClick={() => setConfirmAction('lyrics')}
          />
          <ClearRow
            label={`Clear all downloads (${savedSongs.length})`}
            disabled={savedSongs.length === 0}
            onClick={() => setConfirmAction('downloads')}
          />
        </SettingsGroup>
        )}

        {/* 4. LOCAL DEVICE FILES */}
        {matchesSection('local', 'files', 'video', 'mp4', 'import', 'sort', 'device storage') && (
        <SettingsGroup title="Local Files">
          <ToggleRow
            icon={<Video className="h-5 w-5 text-[#7C3AED]" />}
            title="Include videos as audio"
            subtitle="Allow importing MP4/WebM/MKV music videos from phone"
            checked={settings.includeLocalVideos}
            onChange={(v) => updateSettings({ includeLocalVideos: v })}
          />
          <div className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <FolderOpen className="h-5 w-5 text-[#7C3AED]" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
                  Default offline sort
                </p>
                <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                  Applied to Downloads & Local Files
                </p>
              </div>
            </div>
            <select
              value={settings.defaultOfflineSort}
              onChange={(e) =>
                updateSettings({ defaultOfflineSort: e.target.value as OfflineSortOption })
              }
              className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-800 dark:border-[#24304A] dark:bg-[#0B0F1B] dark:text-[#F8FAFC]"
            >
              <option value="recent">Recent</option>
              <option value="title">Title</option>
              <option value="artist">Artist</option>
              <option value="duration">Duration</option>
              <option value="size">File Size</option>
            </select>
          </div>
          <NavRow
            icon={<FileUp className="h-5 w-5 text-[#22C55E]" />}
            title="Import songs from device storage"
            subtitle={`${localSongs.length} local files saved inside OXMI`}
            onClick={onOpenLocalImport}
          />
          <ClearRow
            label={`Remove all local files (${localSongs.length})`}
            disabled={localSongs.length === 0}
            onClick={() => setConfirmAction('local')}
          />
        </SettingsGroup>
        )}

        {/* 5. PLAYBACK, EQUALIZER & LYRICS */}
        {matchesSection('playback', 'audio', 'equalizer', 'eq', 'tempo', 'speed', 'skip silence', 'quality', 'radio', 'lyrics', 'sleep timer') && (
        <SettingsGroup title="Playback & Audio">
          <NavRow
            icon={<Sliders className="h-5 w-5 text-[#7C3AED]" />}
            title="Equalizer, Tempo & Skip Silence"
            subtitle={`${equalizer.enabled ? 'EQ On' : 'EQ Off'} · Speed ${settings.playbackSpeed}x${settings.skipSilence ? ' · Skip silence' : ''}`}
            onClick={() => setEqOpen(true)}
          />
          <div className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <Gauge className="h-5 w-5 text-[#2563EB] dark:text-[#60A5FA]" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
                  Audio quality
                </p>
                <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                  Streaming & download preference
                </p>
              </div>
            </div>
            <select
              value={settings.audioQuality}
              onChange={(e) => updateSettings({ audioQuality: e.target.value as AudioQuality })}
              className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-800 dark:border-[#24304A] dark:bg-[#0B0F1B] dark:text-[#F8FAFC]"
            >
              <option value="auto">Auto</option>
              <option value="high">High</option>
              <option value="low">Low</option>
            </select>
          </div>
          <ToggleRow
            icon={<Sparkles className="h-5 w-5 text-[#7C3AED]" />}
            title="Automatic radio suggestions"
            subtitle="Keep playing similar tracks when queue ends"
            checked={settings.autoRadio}
            onChange={(v) => updateSettings({ autoRadio: v })}
          />
          <ToggleRow
            icon={<Mic2 className="h-5 w-5 text-[#7C3AED]" />}
            title="Auto-cache lyrics offline"
            subtitle="Store synced lyrics on device for offline view"
            checked={settings.autoCacheLyrics}
            onChange={(v) => updateSettings({ autoCacheLyrics: v })}
          />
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
              className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-800 dark:border-[#24304A] dark:bg-[#0B0F1B] dark:text-[#F8FAFC]"
            >
              {[15, 30, 45, 60].map((m) => (
                <option key={m} value={m}>
                  {m} min
                </option>
              ))}
            </select>
          </div>
        </SettingsGroup>
        )}

        {/* 5b. AUDIO LAB & SIGNAL PATH (Echo Music offline DSP) */}
        {matchesSection('audio lab', 'signal path', 'reverb', '8d', 'spatial', 'balance', 'mono', 'limiter', 'fade', 'dsp', 'crossmix', 'echo') && (
        <SettingsGroup title="Audio Lab & Signal Path">
          <NavRow
            icon={<Activity className="h-5 w-5 text-[#38BDF8]" />}
            title="Audio Lab & Live Signal Path"
            subtitle={audioLabSummary}
            onClick={() => setAudioLabOpen(true)}
          />
        </SettingsGroup>
        )}

        {/* 5c. PLAYER UTILITIES (Echo Music offline controls) */}
        {matchesSection('utilities', 'quick seek', 'wake lock', 'screen awake', 'disconnect', 'headphone', 'bluetooth', 'sleep fade', 'haptic', 'vibration', 'swipe', 'gesture', 'startup', 'tab', 'echo') && (
        <SettingsGroup title="Player Utilities">
          <div className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <RefreshCw className="h-5 w-5 text-[#7C3AED]" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
                  Quick seek step
                </p>
                <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                  Skip backward/forward button interval in player
                </p>
              </div>
            </div>
            <select
              value={settings.quickSeekSeconds}
              onChange={(e) => updateSettings({ quickSeekSeconds: Number(e.target.value) })}
              className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-800 dark:border-[#24304A] dark:bg-[#0B0F1B] dark:text-[#F8FAFC]"
            >
              {[5, 10, 15, 30].map((s) => (
                <option key={s} value={s}>
                  {s}s
                </option>
              ))}
            </select>
          </div>
          <ToggleRow
            icon={<Sun className="h-5 w-5 text-[#F59E0B]" />}
            title="Keep screen awake"
            subtitle="Prevent screen sleep while music is playing (Wake Lock)"
            checked={settings.keepScreenAwake}
            onChange={(v) => updateSettings({ keepScreenAwake: v })}
          />
          <ToggleRow
            icon={<Headphones className="h-5 w-5 text-[#2563EB] dark:text-[#60A5FA]" />}
            title="Pause on device disconnect"
            subtitle="Auto-pause when headphones or Bluetooth unplug"
            checked={settings.pauseOnDeviceDisconnect}
            onChange={(v) => updateSettings({ pauseOnDeviceDisconnect: v })}
          />
          <ToggleRow
            icon={<Moon className="h-5 w-5 text-[#7C3AED]" />}
            title="Sleep timer fade-out"
            subtitle="Gently fade volume over final 10s before pausing"
            checked={audioLab.sleepFadeOut}
            onChange={(v) => updateAudioLab({ sleepFadeOut: v })}
          />
          <ToggleRow
            icon={<Smartphone className="h-5 w-5 text-[#22C55E]" />}
            title="Haptic feedback"
            subtitle="Subtle vibration tap on play/pause controls"
            checked={settings.hapticFeedback}
            onChange={(v) => updateSettings({ hapticFeedback: v })}
          />
          <ToggleRow
            icon={<Hand className="h-5 w-5 text-[#38BDF8]" />}
            title="Swipe gestures"
            subtitle="Swipe left/right on artwork or mini-player to skip tracks"
            checked={settings.swipeGestures}
            onChange={(v) => updateSettings({ swipeGestures: v })}
          />
          <div className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <Sparkles className="h-5 w-5 text-[#7C3AED]" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
                  Default startup tab
                </p>
                <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                  Which music tab opens first
                </p>
              </div>
            </div>
            <select
              value={settings.startupTab}
              onChange={(e) => updateSettings({ startupTab: e.target.value as MusicStartupTab })}
              className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-800 dark:border-[#24304A] dark:bg-[#0B0F1B] dark:text-[#F8FAFC]"
            >
              <option value="discover">Discover</option>
              <option value="downloads">Downloads</option>
              <option value="local">Local</option>
              <option value="playlists">Playlists</option>
              <option value="liked">Liked</option>
              <option value="stats">Stats</option>
            </select>
          </div>
        </SettingsGroup>
        )}

        {/* 5d. APPEARANCE & LYRICS STYLE (Echo Music themes) */}
        {matchesSection('appearance', 'theme', 'oled', 'cyberpunk', 'glass', 'liquid glass', 'lyrics', 'font', 'scale', 'align', 'size', 'echo') && (
        <SettingsGroup title="Appearance & Lyrics Style">
          <div className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <Palette className="h-5 w-5 text-[#FF2E93]" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
                  Player theme
                </p>
                <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                  Surface style for mini & full player
                </p>
              </div>
            </div>
            <select
              value={settings.playerTheme}
              onChange={(e) => updateSettings({ playerTheme: e.target.value as PlayerThemeStyle })}
              className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-800 dark:border-[#24304A] dark:bg-[#0B0F1B] dark:text-[#F8FAFC]"
            >
              <option value="default">Default</option>
              <option value="oled">OLED Black</option>
              <option value="cyberpunk">Cyberpunk Neon</option>
              <option value="glass">Liquid Glass</option>
            </select>
          </div>
          <div className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <Type className="h-5 w-5 text-[#7C3AED]" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
                  Lyrics font scale
                </p>
                <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                  Text size inside 3D synced lyrics
                </p>
              </div>
            </div>
            <select
              value={settings.lyricsScale}
              onChange={(e) => updateSettings({ lyricsScale: e.target.value as LyricsScale })}
              className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-800 dark:border-[#24304A] dark:bg-[#0B0F1B] dark:text-[#F8FAFC]"
            >
              <option value="compact">Compact</option>
              <option value="normal">Normal</option>
              <option value="large">Large</option>
              <option value="xl">Extra Large</option>
            </select>
          </div>
          <div className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <Mic2 className="h-5 w-5 text-[#38BDF8]" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
                  Lyrics alignment
                </p>
                <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                  Center or left-aligned stage text
                </p>
              </div>
            </div>
            <div className="flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#0B0F1B]">
              {(['center', 'left'] as LyricsAlign[]).map((align) => (
                <button
                  key={align}
                  type="button"
                  onClick={() => updateSettings({ lyricsAlign: align })}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize transition ${
                    settings.lyricsAlign === align
                      ? 'oxmi-brand-gradient text-white'
                      : 'text-slate-600 dark:text-[#94A3B8]'
                  }`}
                >
                  {align}
                </button>
              ))}
            </div>
          </div>
        </SettingsGroup>
        )}

        {/* 6. BACKUP, RESTORE & STATS (Meld BackupRestoreScreen + StatsScreen) */}
        {matchesSection('backup', 'restore', 'json', 'snapshot', 'stats', 'listening', 'export', 'import') && (
        <SettingsGroup title="Backup, Restore & Stats">
          <div className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600 dark:text-[#CBD5E1]">
                Restore mode
              </span>
              <div className="flex gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-[#0B0F1B]">
                {(['merge', 'replace'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setRestoreMode(m)}
                    className={`rounded-lg px-3 py-1 text-xs font-bold capitalize transition ${
                      restoreMode === m
                        ? 'oxmi-brand-gradient text-white'
                        : 'text-slate-600 dark:text-[#94A3B8]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleExportBackup}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-800 active:scale-95 dark:border-[#24304A] dark:bg-[#1B253D] dark:text-[#F8FAFC]"
              >
                <FileDown className="h-4 w-4 text-[#22C55E]" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => importRef.current?.click()}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-800 active:scale-95 dark:border-[#24304A] dark:bg-[#1B253D] dark:text-[#F8FAFC]"
              >
                <FileUp className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]" />
                Import JSON
              </button>
              <input
                ref={importRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={handleImportFile}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={async () => {
                  await saveBackupSnapshot();
                  showToast('Local snapshot saved', 'success');
                }}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#7C3AED]/12 text-xs font-bold text-[#7C3AED] dark:text-[#A78BFA]"
              >
                <History className="h-3.5 w-3.5" />
                Save Snapshot
              </button>
              <button
                type="button"
                onClick={async () => {
                  const res = await restoreBackupSnapshot();
                  if (!res) showToast('No local snapshot found', 'info');
                  else showToast(`Restored ${res.playlists} playlists & ${res.likes} likes`, 'success');
                }}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-slate-100 text-xs font-bold text-slate-700 dark:bg-[#1B253D] dark:text-[#CBD5E1]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Restore Snapshot
              </button>
            </div>
            {lastBackupAt && (
              <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
                Last backup: {new Date(lastBackupAt).toLocaleString()}
              </p>
            )}
            <p className="text-[10.5px] leading-relaxed text-slate-500 dark:text-[#64748B]">
              Backups include playlists, likes, recents, lyrics, sync offsets, EQ, stats & settings. Downloaded audio files stay stored directly on this device.
            </p>
          </div>

          <NavRow
            icon={<BarChart3 className="h-5 w-5 text-[#22C55E]" />}
            title="Listening stats (offline)"
            subtitle="View top tracks, artists & play time"
            onClick={onOpenStats}
          />
          <ClearRow
            label="Reset listening stats"
            disabled={false}
            onClick={() => setConfirmAction('stats')}
          />
        </SettingsGroup>
        )}

        {/* TASTE & RECOMMENDATIONS ALGORITHM (Single localStorage JSON file) */}
        {matchesSection('taste', 'recommendations', 'algorithm', 'artists', 'moods', 'genres', 'export taste') && (
        <SettingsGroup title="Taste & Recommendations">
          <div className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#7C3AED]/15 text-[#7C3AED]">
                  <Sparkles className="h-4.5 w-4.5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-[#F8FAFC]">
                    Personal Music Algorithm
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
                    Learns from plays, likes, downloads & fast skips ({tasteSummary.currentBucketLabel} vibe)
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-slate-50 p-2 dark:bg-[#151D30]">
                <p className="tabular-nums text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                  {tasteSummary.totalPlays}
                </p>
                <p className="text-[10px] font-semibold text-slate-500 dark:text-[#94A3B8]">Plays</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-2 dark:bg-[#151D30]">
                <p className="tabular-nums text-sm font-extrabold text-[#22C55E]">
                  {tasteSummary.totalLikes}
                </p>
                <p className="text-[10px] font-semibold text-slate-500 dark:text-[#94A3B8]">Likes</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-2 dark:bg-[#151D30]">
                <p className="tabular-nums text-sm font-extrabold text-amber-500">
                  {tasteSummary.totalSkips}
                </p>
                <p className="text-[10px] font-semibold text-slate-500 dark:text-[#94A3B8]">Skips</p>
              </div>
            </div>

            {tasteSummary.topArtists.length > 0 && (
              <div>
                <p className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
                  Top Artists
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {tasteSummary.topArtists.map((a) => (
                    <span
                      key={a.name}
                      className="rounded-lg bg-[#7C3AED]/12 px-2.5 py-1 text-[11px] font-bold text-[#7C3AED] dark:text-[#A78BFA]"
                    >
                      {a.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {tasteSummary.topTags.length > 0 && (
              <div>
                <p className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
                  Top Moods & Genres
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {tasteSummary.topTags.map((t) => (
                    <span
                      key={t.tag}
                      className="rounded-lg bg-[#2563EB]/12 px-2.5 py-1 text-[11px] font-bold capitalize text-[#2563EB] dark:text-[#60A5FA]"
                    >
                      {t.tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                try {
                  const json = exportTasteProfileJson();
                  const blob = new Blob([json], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `oxmi-taste-profile-${new Date().toISOString().slice(0, 10)}.json`;
                  document.body.appendChild(a);
                  a.click();
                  a.remove();
                  URL.revokeObjectURL(url);
                  showToast('Taste profile JSON exported', 'success');
                } catch {
                  showToast('Failed to export taste file', 'error');
                }
              }}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-800 active:scale-[0.99] dark:border-[#24304A] dark:bg-[#1B253D] dark:text-[#F8FAFC]"
            >
              <FileDown className="h-4 w-4 text-[#7C3AED]" />
              Export Taste File (JSON)
            </button>

            <p className="text-[10.5px] leading-relaxed text-slate-500 dark:text-[#64748B]">
              Saved privately on this device in one local file (<code className="font-mono">{TASTE_PROFILE_STORAGE_KEY}</code>). Hidden tracks: {tasteSummary.dismissedCount}.
            </p>
          </div>
          <ClearRow
            label="Reset recommendations"
            disabled={tasteSummary.totalInteractions === 0 && tasteSummary.dismissedCount === 0}
            onClick={() => setConfirmAction('taste')}
          />
        </SettingsGroup>
        )}

        {/* TROUBLESHOOT & DIAGNOSTICS (Echo Music safe recovery) */}
        {matchesSection('troubleshoot', 'diagnostics', 'reset audio', 'repair', 'integrity', 'quota', 'temp', 'fix', 'echo') && (
        <SettingsGroup title="Troubleshoot & Diagnostics">
          {storageQuota && storageQuota.quotaBytes > 0 && (
            <div className="space-y-1.5 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-[#CBD5E1]">
                  Browser Storage Quota
                </span>
                <span className="tabular-nums font-bold text-slate-900 dark:text-[#F8FAFC]">
                  {formatBytes(storageQuota.usageBytes)} / {formatBytes(storageQuota.quotaBytes)}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#1B253D]">
                <div
                  className="h-full rounded-full oxmi-brand-gradient transition-all"
                  style={{
                    width: `${Math.min(100, Math.max(1, (storageQuota.usageBytes / storageQuota.quotaBytes) * 100))}%`,
                  }}
                />
              </div>
              <p className="text-[10.5px] text-slate-500 dark:text-[#64748B]">
                Safe diagnostics — never deletes your library, downloads or playlists.
              </p>
            </div>
          )}
          <NavRow
            icon={<Wrench className="h-5 w-5 text-[#F59E0B]" />}
            title="Reset audio engine"
            subtitle="Re-apply Web Audio DSP graph & resume suspended context"
            onClick={() => {
              const status = resetAudioEngine();
              showToast(`Audio engine reset (${status})`, 'success');
            }}
          />
          <NavRow
            icon={<RefreshCw className="h-5 w-5 text-[#2563EB] dark:text-[#60A5FA]" />}
            title="Clear temp playback cache"
            subtitle="Drops stale stream resolvers & artwork URL cache"
            onClick={() => {
              const cleared = clearTempPlaybackCache();
              showToast(
                cleared > 0 ? `Cleared ${cleared} temporary entries` : 'No temporary cache to clear',
                'info'
              );
            }}
          />
          <NavRow
            icon={<ShieldCheck className="h-5 w-5 text-[#22C55E]" />}
            title={checkingIntegrity ? 'Verifying offline integrity…' : 'Verify offline integrity'}
            subtitle="Checks downloaded & local IndexedDB audio blobs"
            onClick={() => {
              if (checkingIntegrity) return;
              setCheckingIntegrity(true);
              void verifyOfflineIntegrity()
                .then((res) => {
                  showToast(
                    res.repaired > 0
                      ? `Verified ${res.healthy} tracks, repaired ${res.repaired} broken refs (${formatBytes(res.totalBytes)})`
                      : `All ${res.healthy} offline tracks healthy (${formatBytes(res.totalBytes)})`,
                    'success'
                  );
                })
                .catch(() => showToast('Integrity check failed', 'error'))
                .finally(() => setCheckingIntegrity(false));
            }}
          />
        </SettingsGroup>
        )}

        <p className="px-1 text-center text-[11px] leading-relaxed text-slate-500 dark:text-[#64748B]">
          All downloads, cached audio, local files, playlists, lyrics, EQ presets, Audio Lab DSP, taste profile and stats are stored privately inside OXMI CHAT on your device.
        </p>
      </div>

      <EqualizerSpeedSheet open={eqOpen} onClose={() => setEqOpen(false)} />
      <AudioLabSheet open={audioLabOpen} onClose={() => setAudioLabOpen(false)} />

      <ConfirmSheet
        open={confirmAction !== null}
        title={
          confirmAction === 'downloads'
            ? 'Clear all downloads?'
            : confirmAction === 'cache'
              ? 'Clear song cache?'
              : confirmAction === 'artwork'
                ? 'Clear artwork cache?'
                : confirmAction === 'lyrics'
                  ? 'Clear offline lyrics?'
                  : confirmAction === 'local'
                    ? 'Remove all local files?'
                    : confirmAction === 'taste'
                      ? 'Reset music recommendations?'
                      : 'Reset listening stats?'
        }
        message={
          confirmAction === 'downloads'
            ? 'All explicitly downloaded offline songs will be deleted from OXMI storage.'
            : confirmAction === 'cache'
              ? 'Temporarily cached streams will be cleared. Your downloads and local files stay safe.'
              : confirmAction === 'artwork'
                ? 'Cached album covers will be cleared and re-fetched when online.'
                : confirmAction === 'lyrics'
                  ? 'Saved offline lyrics (including custom edits) will be cleared.'
                  : confirmAction === 'local'
                    ? 'Imported local files will be removed from OXMI (your original phone files are never deleted).'
                    : confirmAction === 'taste'
                      ? 'Your local taste profile file will be cleared and recommendations will start fresh.'
                      : 'Your total play count and listening time history will be reset.'
        }
        confirmLabel="Clear"
        danger
        onClose={() => setConfirmAction(null)}
        onConfirm={() => {
          if (confirmAction === 'downloads') {
            void clearSavedSongs();
            showToast('Cleared all downloads', 'info');
          } else if (confirmAction === 'cache') {
            void clearAudioCache();
            showToast('Song cache cleared', 'info');
          } else if (confirmAction === 'artwork') {
            void clearArtworkCache();
            showToast('Artwork cache cleared', 'info');
          } else if (confirmAction === 'lyrics') {
            void clearLyricsCache();
            showToast('Offline lyrics cleared', 'info');
          } else if (confirmAction === 'local') {
            void clearLocalSongs();
            showToast('Local files removed from OXMI', 'info');
          } else if (confirmAction === 'taste') {
            resetTasteProfile();
            showToast('Music recommendations reset', 'info');
          } else if (confirmAction === 'stats') {
            resetStats();
            showToast('Listening stats reset', 'info');
          }
        }}
      />
    </div>
  );
}

function SettingsGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 px-1 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
        {title}
      </h2>
      <div className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200 bg-white dark:divide-[#1E2942] dark:border-[#24304A] dark:bg-[#111827]">
        {children}
      </div>
    </section>
  );
}

function LegendItem({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-2.5 py-1.5 dark:bg-[#151D30]">
      <span className="flex min-w-0 items-center gap-1.5">
        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${color}`} />
        <span className="truncate text-slate-600 dark:text-[#CBD5E1]">{label}</span>
      </span>
      <span className="shrink-0 tabular-nums font-bold text-slate-900 dark:text-[#F8FAFC]">
        {value}
      </span>
    </div>
  );
}

function NavRow({
  icon,
  title,
  subtitle,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[58px] w-full items-center justify-between gap-3 p-4 text-left transition active:bg-slate-50 dark:active:bg-[#151D30]"
    >
      <div className="flex min-w-0 items-center gap-3">
        {icon}
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">{title}</p>
          <p className="truncate text-xs text-slate-500 dark:text-[#94A3B8]">{subtitle}</p>
        </div>
      </div>
      <ArrowLeft className="h-4 w-4 shrink-0 rotate-180 text-slate-400" />
    </button>
  );
}

function ClearRow({
  label,
  disabled,
  onClick,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex min-h-[48px] w-full items-center gap-3 px-4 text-left text-sm font-semibold text-[#EF4444] transition active:bg-red-500/5 disabled:opacity-40"
    >
      <Trash2 className="h-4.5 w-4.5" />
      <span>{label}</span>
    </button>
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
      className="flex min-h-[58px] w-full items-center justify-between gap-3 p-4 text-left"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="shrink-0">{icon}</span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">{title}</p>
          <p className="truncate text-xs text-slate-500 dark:text-[#94A3B8]">{subtitle}</p>
        </div>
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
