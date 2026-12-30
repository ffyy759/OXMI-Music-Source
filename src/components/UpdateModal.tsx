import React, { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  ExternalLink,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import {
  openUpdateDownload,
  type UpdateCheckResult,
} from '../services/updateChecker';
import { OxmiBrandLogo } from './Common';

export function UpdateModal({
  update,
  onDismissOptional,
  onRecheck,
  checking = false,
}: {
  update: UpdateCheckResult;
  onDismissOptional: () => void;
  onRecheck: () => Promise<void>;
  checking?: boolean;
}) {
  const [downloadHint, setDownloadHint] = useState(false);
  const isForce = update.mode === 'force';
  const { current, manifest } = update;

  const handleDownloadClick = async (e: React.MouseEvent<HTMLAnchorElement>, url: string) => {
    if (Capacitor.isNativePlatform()) {
      e.preventDefault();
      const opened = await openUpdateDownload(url);
      if (!opened) {
        setDownloadHint(true);
      }
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[9999] flex items-center justify-center p-4 pb-safe pt-safe ${
        isForce
          ? 'bg-[#070A14] backdrop-blur-md'
          : 'bg-slate-950/75 backdrop-blur-sm'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="oxmi-update-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-[#24304A] dark:bg-[#111827]">
        {/* Header */}
        <div
          className={`px-6 pb-5 pt-6 text-center ${
            isForce
              ? 'bg-gradient-to-b from-red-500/15 via-red-500/5 to-transparent'
              : 'bg-gradient-to-b from-[#7C3AED]/15 via-[#2563EB]/5 to-transparent'
          }`}
        >
          <div className="mx-auto mb-3 flex w-fit items-center justify-center">
            {isForce ? (
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/15 text-red-500 ring-1 ring-red-500/30">
                <AlertTriangle className="h-8 w-8" />
              </div>
            ) : (
              <OxmiBrandLogo size={58} />
            )}
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide ${
              isForce
                ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                : 'bg-[#7C3AED]/15 text-[#7C3AED] dark:text-[#A78BFA]'
            }`}
          >
            {isForce ? (
              <>
                <AlertTriangle className="h-3.5 w-3.5" />
                Update Required
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                New Update Available
              </>
            )}
          </span>

          <h2
            id="oxmi-update-title"
            className="mt-3 font-display text-xl font-extrabold text-slate-900 dark:text-[#F8FAFC]"
          >
            {isForce ? 'Please Update OXMI CHAT' : manifest.title}
          </h2>

          {/* Version pill comparison */}
          <div className="mt-3 inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-bold dark:border-[#24304A] dark:bg-[#151D30]">
            <span className="tabular-nums text-slate-500 dark:text-[#94A3B8]">
              v{current.versionName} (#{current.versionCode})
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-[#60A5FA]" />
            <span
              className={`tabular-nums ${
                isForce ? 'text-red-500 dark:text-red-400' : 'text-[#7C3AED] dark:text-[#60A5FA]'
              }`}
            >
              v{manifest.latestVersion} (#{manifest.latestVersionCode})
            </span>
          </div>

          {(manifest.apkSize || manifest.releaseDate) && (
            <p className="mt-2 text-[11px] font-medium text-slate-500 dark:text-[#94A3B8]">
              {[manifest.releaseDate, manifest.apkSize].filter(Boolean).join(' · ')}
            </p>
          )}
        </div>

        {/* Body */}
        <div className="max-h-[45dvh] overflow-y-auto px-6 pb-5">
          {isForce && (
            <div className="mb-4 rounded-2xl border border-red-500/25 bg-red-500/10 p-3.5 text-xs leading-relaxed text-red-700 dark:text-red-300">
              <p className="font-semibold">{manifest.forceMessage}</p>
              <p className="mt-1 opacity-85">
                Minimum supported version: v{manifest.minSupportedVersion} (Build{' '}
                {manifest.minSupportedVersionCode})
              </p>
            </div>
          )}

          {manifest.changelog.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-[#94A3B8]">
                What&apos;s New
              </p>
              <ul className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-[#24304A] dark:bg-[#151D30]">
                {manifest.changelog.map((line, idx) => (
                  <li
                    key={`${idx}-${line.slice(0, 12)}`}
                    className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 dark:text-[#CBD5E1]"
                  >
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#22C55E]" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {downloadHint && (
            <p className="mt-3 rounded-xl bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
              Browser could not open automatically. Please open: {manifest.releasePageUrl}
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="space-y-2.5 border-t border-slate-200 bg-slate-50/70 px-6 py-4 dark:border-[#24304A] dark:bg-[#0B0F1B]/70">
          <a
            href={manifest.downloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              void handleDownloadClick(e, manifest.downloadUrl);
            }}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl oxmi-brand-gradient px-5 text-sm font-bold text-white shadow-lg shadow-[#7C3AED]/25 transition hover:opacity-95 active:scale-[0.99]"
          >
            <Download className="h-4.5 w-4.5" />
            <span>Update Now (v{manifest.latestVersion})</span>
          </a>

          <div className="flex items-center gap-2">
            {isForce ? (
              <>
                <button
                  type="button"
                  disabled={checking}
                  onClick={() => {
                    void onRecheck();
                  }}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-60 dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#CBD5E1] dark:hover:bg-[#1B253D]"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
                  <span>{checking ? 'Checking...' : 'Check Again'}</span>
                </button>
                <a
                  href={manifest.releasePageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    void handleDownloadClick(e, manifest.releasePageUrl);
                  }}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#CBD5E1] dark:hover:bg-[#1B253D]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Releases</span>
                </a>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onDismissOptional}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#CBD5E1] dark:hover:bg-[#1B253D]"
                >
                  Later
                </button>
                <a
                  href={manifest.releasePageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    void handleDownloadClick(e, manifest.releasePageUrl);
                  }}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#CBD5E1] dark:hover:bg-[#1B253D]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>All Releases</span>
                </a>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
