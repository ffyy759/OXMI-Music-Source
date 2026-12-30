import { Capacitor, registerPlugin } from '@capacitor/core';
import { doc, getDocFromServer } from 'firebase/firestore';
import {
  APP_VERSION,
  APP_VERSION_CODE,
  DEFAULT_RELEASES_PAGE_URL,
  DEFAULT_RELEASES_REPO,
  DEFAULT_UPDATE_MANIFEST_URL,
} from '../config/appVersion';
import { db } from './firebase';

export interface InstalledAppVersion {
  versionName: string;
  versionCode: number;
  isNativeAndroid: boolean;
}

export interface UpdateManifest {
  latestVersion: string;
  latestVersionCode: number;
  minSupportedVersion: string;
  minSupportedVersionCode: number;
  forceUpdate: boolean;
  title: string;
  releaseDate?: string;
  apkSize?: string;
  downloadUrl: string;
  releasePageUrl: string;
  changelog: string[];
  forceMessage: string;
}

export type UpdateMode = 'none' | 'optional' | 'force';

export interface UpdateCheckResult {
  mode: UpdateMode;
  current: InstalledAppVersion;
  manifest: UpdateManifest;
  checkedAt: number;
  fromCache: boolean;
  source?: 'github_raw' | 'firestore' | 'github_release' | 'server' | 'cache';
}

const UPDATE_CACHE_KEY = 'oxmi_update_cache_v1';

interface OxmiUpdateNativePlugin {
  getAppVersion: () => Promise<{ versionName?: string; versionCode?: number }>;
  openExternalUrl: (opts: { url: string }) => Promise<{ opened?: boolean }>;
}

// Properly register the native plugin via Capacitor 8 API (reliable across all Android WebViews)
const OxmiMusicNative = registerPlugin<OxmiUpdateNativePlugin>('OxmiMusic');

function hasNativePlugin(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function sanitizeExternalUrl(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // invalid URL
  }
  return fallback;
}

/**
 * Compares two version strings like "1.0" vs "1.0.0" or "1.2.0" vs "1.10.0".
 * Returns 1 if a > b, -1 if a < b, 0 if equal.
 */
export function compareSemver(a: string, b: string): number {
  const parse = (v: string) =>
    v
      .trim()
      .replace(/^v/i, '')
      .split('-')[0]
      .split('.')
      .map((part) => {
        const n = Number.parseInt(part.replace(/[^0-9]/g, ''), 10);
        return Number.isFinite(n) && n >= 0 ? n : 0;
      });

  const pa = parse(a);
  const pb = parse(b);
  const len = Math.max(3, pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

export async function getInstalledAppVersion(): Promise<InstalledAppVersion> {
  if (hasNativePlugin()) {
    try {
      const info = await OxmiMusicNative.getAppVersion();
      const name =
        typeof info?.versionName === 'string' && info.versionName.trim()
          ? info.versionName.trim()
          : APP_VERSION;
      const code =
        Number.isFinite(Number(info?.versionCode)) && Number(info?.versionCode) > 0
          ? Math.floor(Number(info.versionCode))
          : APP_VERSION_CODE;
      return { versionName: name, versionCode: code, isNativeAndroid: true };
    } catch {
      // fall through to JS constants
    }
  }
  return {
    versionName: APP_VERSION,
    versionCode: APP_VERSION_CODE,
    isNativeAndroid: hasNativePlugin(),
  };
}

export function normalizeManifest(raw: unknown): UpdateManifest | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const latestVersion =
    typeof obj.latestVersion === 'string' && obj.latestVersion.trim()
      ? obj.latestVersion.trim().replace(/^v/i, '')
      : '';
  const latestVersionCode = Number(obj.latestVersionCode ?? obj.versionCode ?? 0);
  if (!latestVersion && (!Number.isFinite(latestVersionCode) || latestVersionCode <= 0)) {
    return null;
  }

  const minSupportedVersion =
    typeof obj.minSupportedVersion === 'string' && obj.minSupportedVersion.trim()
      ? obj.minSupportedVersion.trim().replace(/^v/i, '')
      : typeof obj.minimumSupportedVersion === 'string' && obj.minimumSupportedVersion.trim()
        ? obj.minimumSupportedVersion.trim().replace(/^v/i, '')
        : '1.0.0';

  const minSupportedVersionCodeRaw = Number(
    obj.minSupportedVersionCode ?? obj.minimumSupportedVersionCode ?? 0
  );
  const minSupportedVersionCode =
    Number.isFinite(minSupportedVersionCodeRaw) && minSupportedVersionCodeRaw > 0
      ? Math.floor(minSupportedVersionCodeRaw)
      : 1;

  const forceUpdate = Boolean(obj.forceUpdate ?? obj.force_update ?? false);

  const safeReleasePage = sanitizeExternalUrl(obj.releasePageUrl, DEFAULT_RELEASES_PAGE_URL);
  const safeDownloadUrl = sanitizeExternalUrl(obj.downloadUrl, safeReleasePage);

  let changelog: string[] = [];
  if (Array.isArray(obj.changelog)) {
    changelog = obj.changelog
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .map((s) => s.trim())
      .slice(0, 12);
  } else if (typeof obj.releaseNotes === 'string' && obj.releaseNotes.trim()) {
    changelog = obj.releaseNotes
      .split(/\r?\n/)
      .map((s) => s.replace(/^[-*•]\s*/, '').trim())
      .filter(Boolean)
      .slice(0, 12);
  }

  return {
    latestVersion: latestVersion || APP_VERSION,
    latestVersionCode:
      Number.isFinite(latestVersionCode) && latestVersionCode > 0
        ? Math.floor(latestVersionCode)
        : APP_VERSION_CODE,
    minSupportedVersion,
    minSupportedVersionCode,
    forceUpdate,
    title:
      typeof obj.title === 'string' && obj.title.trim()
        ? obj.title.trim()
        : `OXMI CHAT v${latestVersion || APP_VERSION} Available`,
    releaseDate: typeof obj.releaseDate === 'string' ? obj.releaseDate.trim() : undefined,
    apkSize: typeof obj.apkSize === 'string' ? obj.apkSize.trim() : undefined,
    downloadUrl: safeDownloadUrl,
    releasePageUrl: safeReleasePage,
    changelog,
    forceMessage:
      typeof obj.forceMessage === 'string' && obj.forceMessage.trim()
        ? obj.forceMessage.trim()
        : 'Purane versions ab band ho gaye hain. OXMI CHAT use karne ke liye please naya version update karein.',
  };
}

export function normalizeGithubRelease(raw: unknown): UpdateManifest | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const tagName = typeof obj.tag_name === 'string' ? obj.tag_name.trim() : '';
  if (!tagName) return null;

  const latestVersion = tagName.replace(/^v/i, '').trim();
  if (!/^\d+(\.\d+){0,2}/.test(latestVersion)) return null;

  const body = typeof obj.body === 'string' ? obj.body : '';
  const isForce =
    /\[FORCE_UPDATE\]/i.test(body) ||
    /forceUpdate\s*[:=]\s*true/i.test(body) ||
    /\bREQUIRED\s+UPDATE\b/i.test(body) ||
    /\bUPDATE\s+REQUIRED\b/i.test(body);

  const codeMatch = body.match(/versionCode\s*[:=]\s*(\d+)/i);
  const parsedCode = codeMatch ? Number.parseInt(codeMatch[1], 10) : 0;

  let downloadUrl = DEFAULT_RELEASES_PAGE_URL;
  let apkSize: string | undefined;
  if (Array.isArray(obj.assets)) {
    const apk = obj.assets.find(
      (a): a is Record<string, unknown> =>
        Boolean(a) &&
        typeof a === 'object' &&
        typeof (a as Record<string, unknown>).name === 'string' &&
        String((a as Record<string, unknown>).name).toLowerCase().endsWith('.apk')
    );
    if (apk && typeof apk.browser_download_url === 'string') {
      downloadUrl = apk.browser_download_url;
    }
    if (apk && typeof apk.size === 'number' && apk.size > 0) {
      apkSize = `${(apk.size / (1024 * 1024)).toFixed(1)} MB`;
    }
  }

  const releasePageUrl = sanitizeExternalUrl(obj.html_url, DEFAULT_RELEASES_PAGE_URL);
  const changelog = body
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-*•#>\s]+/, '').trim())
    .filter((line) => line.length > 0 && !/^\[FORCE_UPDATE\]$/i.test(line) && !/^versionCode\s*[:=]/i.test(line) && !/^forceUpdate\s*[:=]/i.test(line))
    .slice(0, 10);

  return normalizeManifest({
    latestVersion,
    latestVersionCode: parsedCode > 0 ? parsedCode : undefined,
    minSupportedVersion: isForce ? latestVersion : '1.0.0',
    minSupportedVersionCode: isForce && parsedCode > 0 ? parsedCode : 1,
    forceUpdate: isForce,
    title:
      typeof obj.name === 'string' && obj.name.trim()
        ? obj.name.trim()
        : `OXMI CHAT v${latestVersion} Available`,
    releaseDate:
      typeof obj.published_at === 'string' ? obj.published_at.slice(0, 10) : undefined,
    apkSize,
    downloadUrl,
    releasePageUrl,
    changelog,
  });
}

export function evaluateUpdate(
  current: InstalledAppVersion,
  manifest: UpdateManifest
): UpdateMode {
  const hasNewer =
    manifest.latestVersionCode > current.versionCode ||
    compareSemver(manifest.latestVersion, current.versionName) > 0;

  const belowMinimum =
    manifest.minSupportedVersionCode > current.versionCode ||
    compareSemver(manifest.minSupportedVersion, current.versionName) > 0;

  if (belowMinimum || (manifest.forceUpdate && hasNewer)) {
    return 'force';
  }
  if (hasNewer) {
    return 'optional';
  }
  return 'none';
}

function readCachedManifest(): { manifest: UpdateManifest; checkedAt: number } | null {
  try {
    const raw = localStorage.getItem(UPDATE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { manifest?: unknown; checkedAt?: number };
    const manifest = normalizeManifest(parsed.manifest);
    if (!manifest) return null;
    return {
      manifest,
      checkedAt: typeof parsed.checkedAt === 'number' ? parsed.checkedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

function writeCachedManifest(manifest: UpdateManifest, checkedAt: number): void {
  try {
    localStorage.setItem(UPDATE_CACHE_KEY, JSON.stringify({ manifest, checkedAt }));
  } catch {
    // ignore storage errors
  }
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 6000): Promise<unknown | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

async function fetchFirestoreManifest(timeoutMs = 5000): Promise<UpdateManifest | null> {
  try {
    const result = await Promise.race([
      getDocFromServer(doc(db, 'app_config', 'version')),
      new Promise<null>((resolve) => window.setTimeout(() => resolve(null), timeoutMs)),
    ]);
    if (!result || !result.exists()) return null;
    return normalizeManifest(result.data());
  } catch {
    return null;
  }
}

function isStandaloneLocalCapacitor(): boolean {
  if (!hasNativePlugin()) return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

function pickBestManifest(
  entries: Array<{ manifest: UpdateManifest; source: UpdateCheckResult['source'] }>
): { manifest: UpdateManifest; source: UpdateCheckResult['source'] } | null {
  if (entries.length === 0) return null;
  entries.sort((a, b) => {
    const codeDiff = b.manifest.latestVersionCode - a.manifest.latestVersionCode;
    if (codeDiff !== 0) return codeDiff;
    const semverDiff = compareSemver(b.manifest.latestVersion, a.manifest.latestVersion);
    if (semverDiff !== 0) return semverDiff;
    // On identical version, prefer the stricter forceUpdate / higher minSupportedVersionCode
    if (a.manifest.forceUpdate !== b.manifest.forceUpdate) {
      return b.manifest.forceUpdate ? 1 : -1;
    }
    return b.manifest.minSupportedVersionCode - a.manifest.minSupportedVersionCode;
  });
  return entries[0];
}

export async function checkForAppUpdate(): Promise<UpdateCheckResult | null> {
  const current = await getInstalledAppVersion();

  // Offline: enforce cached forceUpdate if this old build was already disabled,
  // but never interrupt offline use for an optional update.
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const cached = readCachedManifest();
    if (!cached) return null;
    const mode = evaluateUpdate(current, cached.manifest);
    if (mode === 'force') {
      return {
        mode,
        current,
        manifest: cached.manifest,
        checkedAt: cached.checkedAt,
        fromCache: true,
        source: 'cache',
      };
    }
    return null;
  }

  const cacheBust = `t=${Date.now()}`;
  const sep = DEFAULT_UPDATE_MANIFEST_URL.includes('?') ? '&' : '?';
  const rawMainUrl = `${DEFAULT_UPDATE_MANIFEST_URL}${sep}${cacheBust}`;
  const rawMasterUrl = `https://raw.githubusercontent.com/${DEFAULT_RELEASES_REPO}/master/version.json?${cacheBust}`;
  const ghLatestReleaseUrl = `https://api.github.com/repos/${DEFAULT_RELEASES_REPO}/releases/latest?${cacheBust}`;

  const collected: Array<{ manifest: UpdateManifest; source: UpdateCheckResult['source'] }> = [];

  // Query live sources in parallel so a single 404/cache miss never blocks update warnings
  const checks: Array<Promise<void>> = [
    fetchJsonWithTimeout(rawMainUrl).then((raw) => {
      const m = normalizeManifest(raw);
      if (m) collected.push({ manifest: m, source: 'github_raw' });
    }),
    fetchFirestoreManifest().then((m) => {
      if (m) collected.push({ manifest: m, source: 'firestore' });
    }),
    fetchJsonWithTimeout(ghLatestReleaseUrl).then((raw) => {
      const m = normalizeGithubRelease(raw);
      if (m) collected.push({ manifest: m, source: 'github_release' });
    }),
  ];

  if (!isStandaloneLocalCapacitor()) {
    checks.push(
      fetchJsonWithTimeout(`/api/app/version?${cacheBust}`).then((raw) => {
        const m = normalizeManifest(raw);
        if (m) collected.push({ manifest: m, source: 'server' });
      })
    );
  }

  await Promise.allSettled(checks);

  // If primary main branch failed and no GitHub raw found yet, also try master branch
  if (!collected.some((c) => c.source === 'github_raw')) {
    const masterRaw = await fetchJsonWithTimeout(rawMasterUrl);
    const masterManifest = normalizeManifest(masterRaw);
    if (masterManifest) collected.push({ manifest: masterManifest, source: 'github_raw' });
  }

  const best = pickBestManifest(collected);
  if (best) {
    const checkedAt = Date.now();
    writeCachedManifest(best.manifest, checkedAt);
    const mode = evaluateUpdate(current, best.manifest);
    return {
      mode,
      current,
      manifest: best.manifest,
      checkedAt,
      fromCache: false,
      source: best.source,
    };
  }

  // Network failed to reach any remote manifest — preserve cached force block if active
  const cached = readCachedManifest();
  if (cached) {
    const mode = evaluateUpdate(current, cached.manifest);
    if (mode === 'force') {
      return {
        mode,
        current,
        manifest: cached.manifest,
        checkedAt: cached.checkedAt,
        fromCache: true,
        source: 'cache',
      };
    }
  }

  return null;
}

export async function openUpdateDownload(url: string): Promise<boolean> {
  const safeUrl = sanitizeExternalUrl(url, DEFAULT_RELEASES_PAGE_URL);
  if (hasNativePlugin()) {
    try {
      await OxmiMusicNative.openExternalUrl({ url: safeUrl });
      return true;
    } catch {
      return false;
    }
  }
  return false;
}
