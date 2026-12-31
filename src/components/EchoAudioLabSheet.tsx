import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Download,
  Headphones,
  Loader2,
  RotateCcw,
  Share2,
  ShieldCheck,
  Sparkles,
  Volume2,
  Waves,
} from 'lucide-react';
import {
  REVERB_PRESETS,
  type MusicSong,
  type ReverbPresetId,
} from '../types/models';
import { useMusic } from '../context/MusicContext';
import { useOxmi } from '../context/OxmiContext';
import { Capacitor } from '@capacitor/core';
import {
  downloadPngCard,
  renderShareCard,
  shareOrDownloadPng,
  type ShareCardStyle,
} from '../services/echoAudioLab';
import { AndroidSheet } from './MusicOfflineModals';

const REVERB_IDS: ReverbPresetId[] = ['off', 'room', 'studio', 'hall', 'plate', 'ambient'];

export function AudioLabSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const {
    audioLab,
    equalizer,
    playbackSource,
    updateAudioLab,
    resetAudioLab,
  } = useMusic();
  const { showToast } = useOxmi();

  const signalNodes = useMemo(
    () => [
      { label: 'Source', active: true },
      { label: 'Preamp', active: equalizer.preampDb !== 0 },
      { label: '5-Band EQ', active: equalizer.enabled },
      { label: 'Reverb', active: audioLab.reverbPreset !== 'off' && audioLab.reverbMix > 0 },
      { label: '8D', active: audioLab.spatial8D },
      { label: 'Pan', active: Math.abs(audioLab.balance) > 0.02 },
      { label: 'Mono', active: audioLab.mono },
      { label: 'Limiter', active: audioLab.limiterEnabled },
      { label: 'Out', active: true },
    ],
    [
      equalizer.preampDb,
      equalizer.enabled,
      audioLab.reverbPreset,
      audioLab.reverbMix,
      audioLab.spatial8D,
      audioLab.balance,
      audioLab.mono,
      audioLab.limiterEnabled,
    ]
  );

  const balancePct = Math.round(audioLab.balance * 100);
  const balanceText =
    Math.abs(balancePct) <= 1
      ? 'Center'
      : balancePct < 0
        ? `L ${Math.abs(balancePct)}%`
        : `R ${balancePct}%`;

  return (
    <AndroidSheet
      open={open}
      onClose={onClose}
      title="Audio Lab & Signal Path"
      subtitle="Real-time offline Web Audio DSP chain"
    >
      <div className="space-y-4 pb-2">
        {playbackSource === 'youtube' && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-[11.5px] leading-relaxed text-amber-800 dark:text-amber-200">
            Live DSP effects (Reverb, Balance, Mono, 8D, Limiter & Fade) run directly on{' '}
            <strong>Local Files, Downloads, Cached Audio</strong> and CORS-safe streams. YouTube iframe audio bypasses Web Audio due to browser security.
          </div>
        )}

        {/* Live Signal Path */}
        <section className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-[#24304A] dark:bg-[#0B0F1B]">
          <div className="mb-2 flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
            <Activity className="h-3.5 w-3.5 text-[#7C3AED]" />
            <span>Live Signal Path</span>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            {signalNodes.map((node, i) => (
              <React.Fragment key={node.label}>
                <span
                  className={`rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                    node.active
                      ? 'bg-[#7C3AED]/15 text-[#7C3AED] ring-1 ring-[#7C3AED]/30 dark:text-[#C4B5FD]'
                      : 'bg-slate-200/70 text-slate-500 dark:bg-[#151D30] dark:text-[#64748B]'
                  }`}
                >
                  {node.label}
                </span>
                {i < signalNodes.length - 1 && (
                  <span className="text-[10px] text-slate-400">→</span>
                )}
              </React.Fragment>
            ))}
          </div>
        </section>

        {/* Stereo Balance */}
        <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-[#24304A] dark:bg-[#111827]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Headphones className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]" />
              <span className="text-sm font-bold text-slate-900 dark:text-[#F8FAFC]">
                Stereo Balance
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="tabular-nums text-xs font-extrabold text-[#7C3AED] dark:text-[#A78BFA]">
                {balanceText}
              </span>
              {Math.abs(balancePct) > 1 && (
                <button
                  type="button"
                  onClick={() => updateAudioLab({ balance: 0 })}
                  className="rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-[#1B253D] dark:text-[#CBD5E1]"
                >
                  Center
                </button>
              )}
            </div>
          </div>
          <input
            type="range"
            min={-1}
            max={1}
            step={0.02}
            value={audioLab.balance}
            onChange={(e) => updateAudioLab({ balance: parseFloat(e.target.value) })}
            className="oxmi-slider w-full"
            style={{
              background: `linear-gradient(to right, rgba(100,116,139,0.28) 0%, rgba(100,116,139,0.28) ${Math.min(50, ((audioLab.balance + 1) / 2) * 100)}%, #7C3AED ${Math.min(50, ((audioLab.balance + 1) / 2) * 100)}%, #7C3AED ${Math.max(50, ((audioLab.balance + 1) / 2) * 100)}%, rgba(100,116,139,0.28) ${Math.max(50, ((audioLab.balance + 1) / 2) * 100)}%)`,
              height: '4px',
              borderRadius: '9999px',
            }}
          />
          <div className="flex justify-between text-[10px] font-semibold text-slate-400">
            <span>Left (L)</span>
            <span>Center</span>
            <span>Right (R)</span>
          </div>
        </section>

        {/* Stereo Reverb */}
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-[#24304A] dark:bg-[#111827]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Waves className="h-4 w-4 text-[#7C3AED]" />
              <span className="text-sm font-bold text-slate-900 dark:text-[#F8FAFC]">
                Stereo Reverb
              </span>
            </div>
            <span className="text-[11px] font-bold text-slate-500 dark:text-[#94A3B8]">
              {REVERB_PRESETS[audioLab.reverbPreset].label}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {REVERB_IDS.map((id) => {
              const active = audioLab.reverbPreset === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() =>
                    updateAudioLab({
                      reverbPreset: id,
                      reverbMix:
                        id === 'off'
                          ? 0
                          : audioLab.reverbPreset === 'off' || audioLab.reverbMix === 0
                            ? REVERB_PRESETS[id].defaultMix
                            : audioLab.reverbMix,
                    })
                  }
                  className={`min-h-[36px] rounded-xl text-xs font-bold transition active:scale-95 ${
                    active
                      ? 'oxmi-brand-gradient text-white shadow-sm'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#CBD5E1]'
                  }`}
                >
                  {REVERB_PRESETS[id].label}
                </button>
              );
            })}
          </div>

          {audioLab.reverbPreset !== 'off' && (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-600 dark:text-[#CBD5E1]">Wet Mix</span>
                <span className="tabular-nums font-extrabold text-[#7C3AED] dark:text-[#A78BFA]">
                  {Math.round(audioLab.reverbMix * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={0.85}
                step={0.01}
                value={audioLab.reverbMix}
                onChange={(e) => updateAudioLab({ reverbMix: parseFloat(e.target.value) })}
                className="oxmi-slider w-full"
                style={{
                  background: `linear-gradient(to right, #7C3AED ${(audioLab.reverbMix / 0.85) * 100}%, rgba(100,116,139,0.28) ${(audioLab.reverbMix / 0.85) * 100}%)`,
                  height: '4px',
                  borderRadius: '9999px',
                }}
              />
            </div>
          )}
        </section>

        {/* 8D Spatial Audio */}
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-[#24304A] dark:bg-[#111827]">
          <LabToggleRow
            icon={<Sparkles className="h-4.5 w-4.5 text-[#38BDF8]" />}
            title="8D Spatial Audio"
            subtitle="Smooth circular stereo pan orbit (best with headphones)"
            checked={audioLab.spatial8D}
            onChange={(v) => updateAudioLab({ spatial8D: v })}
          />
          {audioLab.spatial8D && (
            <div className="space-y-1.5 border-t border-slate-100 pt-2.5 dark:border-[#1E2942]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-600 dark:text-[#CBD5E1]">
                  Rotation Speed
                </span>
                <span className="tabular-nums font-extrabold text-[#38BDF8]">
                  {audioLab.spatial8DSpeedSec}s / loop
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={16}
                step={1}
                value={audioLab.spatial8DSpeedSec}
                onChange={(e) =>
                  updateAudioLab({ spatial8DSpeedSec: parseInt(e.target.value, 10) })
                }
                className="oxmi-slider w-full"
                style={{
                  background: `linear-gradient(to right, #38BDF8 ${((audioLab.spatial8DSpeedSec - 2) / 14) * 100}%, rgba(100,116,139,0.28) ${((audioLab.spatial8DSpeedSec - 2) / 14) * 100}%)`,
                  height: '4px',
                  borderRadius: '9999px',
                }}
              />
            </div>
          )}
        </section>

        {/* Mono, Limiter, Sleep Fade & Play/Pause Cross-Fade */}
        <section className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-[#1E2942] dark:border-[#24304A] dark:bg-[#111827]">
          <div className="p-3.5">
            <LabToggleRow
              icon={<Volume2 className="h-4.5 w-4.5 text-[#7C3AED]" />}
              title="Mono Downmix"
              subtitle="Combine L & R channels for single-earbud listening"
              checked={audioLab.mono}
              onChange={(v) => updateAudioLab({ mono: v })}
            />
          </div>
          <div className="p-3.5">
            <LabToggleRow
              icon={<ShieldCheck className="h-4.5 w-4.5 text-[#22C55E]" />}
              title="Loudness Limiter"
              subtitle="Dynamics compressor prevents harsh clipping on high bass"
              checked={audioLab.limiterEnabled}
              onChange={(v) => updateAudioLab({ limiterEnabled: v })}
            />
          </div>
          <div className="p-3.5">
            <LabToggleRow
              icon={<Waves className="h-4.5 w-4.5 text-[#F59E0B]" />}
              title="Sleep Timer Fade-Out"
              subtitle="Gently lowers volume over final 10s before pausing"
              checked={audioLab.sleepFadeOut}
              onChange={(v) => updateAudioLab({ sleepFadeOut: v })}
            />
          </div>
          <div className="space-y-1.5 p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-900 dark:text-[#F8FAFC]">
                Play / Pause Smooth Fade
              </span>
              <span className="tabular-nums font-extrabold text-[#7C3AED] dark:text-[#A78BFA]">
                {audioLab.fadeMs === 0 ? 'Instant' : `${audioLab.fadeMs}ms`}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1500}
              step={50}
              value={audioLab.fadeMs}
              onChange={(e) => updateAudioLab({ fadeMs: parseInt(e.target.value, 10) })}
              className="oxmi-slider w-full"
              style={{
                background: `linear-gradient(to right, #7C3AED ${(audioLab.fadeMs / 1500) * 100}%, rgba(100,116,139,0.28) ${(audioLab.fadeMs / 1500) * 100}%)`,
                height: '4px',
                borderRadius: '9999px',
              }}
            />
          </div>
        </section>

        <button
          type="button"
          onClick={() => {
            resetAudioLab();
            showToast('Audio Lab reset to defaults', 'info');
          }}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 active:scale-[0.98] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#CBD5E1]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Audio Lab
        </button>
      </div>
    </AndroidSheet>
  );
}

function LabToggleRow({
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
      className="flex w-full items-center justify-between gap-3 text-left"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="shrink-0">{icon}</span>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-slate-900 dark:text-[#F8FAFC]">{title}</p>
          <p className="truncate text-[11px] text-slate-500 dark:text-[#94A3B8]">{subtitle}</p>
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

const SHARE_STYLES: Array<{ id: ShareCardStyle; label: string }> = [
  { id: 'gradient', label: 'Gradient' },
  { id: 'oled', label: 'OLED Dark' },
  { id: 'cyberpunk', label: 'Cyberpunk' },
];

export function ShareCardSheet({
  song,
  lyricQuote,
  open,
  onClose,
}: {
  song: MusicSong;
  lyricQuote?: string;
  open: boolean;
  onClose: () => void;
}) {
  const { getCachedArtworkUrl } = useMusic();
  const { showToast } = useOxmi();

  const [style, setStyle] = useState<ShareCardStyle>('gradient');
  const [quote, setQuote] = useState(lyricQuote ?? '');
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [rendering, setRendering] = useState(false);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    if (open) {
      setQuote(lyricQuote ?? '');
    }
  }, [open, lyricQuote, song.id]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setRendering(true);
      try {
        let artUrl: string | null = null;
        try {
          artUrl = await getCachedArtworkUrl(song.id);
        } catch {
          artUrl = null;
        }
        const rendered = await renderShareCard(song, style, quote, artUrl);
        if (cancelled) return;
        setBlob(rendered.blob);
        setPreviewDataUrl(rendered.dataUrl);
      } catch {
        if (!cancelled) showToast('Could not render share card', 'error');
      } finally {
        if (!cancelled) setRendering(false);
      }
    }, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, song, style, quote, getCachedArtworkUrl, showToast]);

  const handleAction = async (mode: 'share' | 'download') => {
    if (!blob || sharing) return;
    const safeName =
      song.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 42) || 'track';
    const fileName = `oxmi-${safeName}-${style}.png`;

    if (mode === 'download' && !Capacitor.isNativePlatform()) {
      // Trigger download synchronously inside the click gesture so mobile browsers allow it
      try {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = fileName;
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        window.setTimeout(() => {
          a.remove();
          URL.revokeObjectURL(url);
        }, 60_000);
        showToast('Share card PNG download started', 'success');
      } catch {
        showToast('Download blocked — long-press image to save', 'error');
      }
      return;
    }

    setSharing(true);
    try {
      if (mode === 'download') {
        const res = await downloadPngCard(blob, fileName, previewDataUrl ?? undefined);
        showToast(
          res === 'gallery' ? 'Saved to Gallery (Pictures/OXMI Music)' : 'Share card PNG downloaded',
          'success'
        );
      } else {
        const res = await shareOrDownloadPng(blob, fileName, song.title, previewDataUrl ?? undefined);
        showToast(
          res === 'shared'
            ? 'Share sheet opened'
            : res === 'gallery'
              ? 'Saved to Gallery (Pictures/OXMI Music)'
              : 'Share card PNG downloaded',
          'success'
        );
      }
    } catch {
      showToast('Failed to export card — try Share or long-press image', 'error');
    } finally {
      setSharing(false);
    }
  };

  return (
    <AndroidSheet
      open={open}
      onClose={onClose}
      title="Share Card PNG"
      subtitle="Generated offline on your device (1080×1350)"
    >
      <div className="space-y-3.5 pb-1">
        <div className="relative mx-auto aspect-[4/5] w-full max-w-[260px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 shadow-lg dark:border-[#24304A]">
          {previewDataUrl && (
            <img
              src={previewDataUrl}
              alt={`${song.title} share card`}
              className="h-full w-full object-cover"
            />
          )}
          {rendering && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/45 backdrop-blur-xs">
              <Loader2 className="h-6 w-6 animate-spin text-white" />
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {SHARE_STYLES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStyle(s.id)}
              className={`min-h-[38px] rounded-xl text-xs font-bold transition active:scale-95 ${
                style === s.id
                  ? 'oxmi-brand-gradient text-white shadow-sm'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#CBD5E1]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <label className="block">
          <span className="mb-1 block text-[11px] font-bold text-slate-500 dark:text-[#94A3B8]">
            Optional lyric quote
          </span>
          <input
            type="text"
            maxLength={140}
            value={quote}
            onChange={(e) => setQuote(e.target.value)}
            placeholder="Paste a favorite line to show on the card…"
            className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-900 outline-none focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#0B0F1B] dark:text-[#F8FAFC]"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!blob || rendering || sharing}
            onClick={() => void handleAction('download')}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 active:scale-[0.98] disabled:opacity-50 dark:border-[#24304A] dark:bg-[#1B253D] dark:text-[#F8FAFC]"
          >
            <Download className="h-4 w-4 text-[#22C55E]" />
            Download PNG
          </button>
          <button
            type="button"
            disabled={!blob || rendering || sharing}
            onClick={() => void handleAction('share')}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl oxmi-brand-gradient text-xs font-bold text-white shadow-lg shadow-[#7C3AED]/25 active:scale-[0.98] disabled:opacity-50"
          >
            <Share2 className="h-4 w-4" />
            Share Card
          </button>
        </div>
        <p className="text-center text-[10.5px] text-slate-500 dark:text-[#64748B]">
          Tip: Long-press the preview image anytime to save it directly on your phone.
        </p>
      </div>
    </AndroidSheet>
  );
}
