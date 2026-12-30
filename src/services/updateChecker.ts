import { Capacitor } from '@capacitor/core';
import {
  APP_VERSION,
  APP_VERSION_CODE,
  DEFAULT_RELEASES_PAGE_URL,
  DEFAULT_UPDATE_MANIFEST_URL,
} from '../config/appVersion';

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
}

const UPDATE_CACHE_KEY = 'oxmi_update_cache_v1';

interface OxmiUpdateNativePlugin {
  getAppVersion: () => Promise<{ versionName?: string; versionCode?: number }>;
  openExternalUrl: (opts: { url: string }) => Promise<{ opened?: boolean }>;
}

function getNativePlugin(): OxmiUpdateNativePlugin | null {
  try {
    if (!Capacitor.isNativePlatform()) return null;
    const cap = (window as unknown as {
      Capacitor?: { Plugins?: { OxmiMusic?: OxmiUpdateNativePlugin } };
    }).Capacitor;
    return cap?.Plugins?.OxmiMusic ?? null;
  } catch {
    return null;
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
  const plugin = getNativePlugin();
  if (plugin) {
    try {
      const info = await plugin.getAppVersion();
      const name = typeof info.versionName === 'string' && info.versionName.trim()
        ? info.versionName.trim()
        : APP_VERSION;
      const code = Number.isFinite(Number(info.versionCode)) && Number(info.versionCode) > 0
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
    isNativeAndroid: Capacitor.isNativePlatform(),
  };
}

function normalizeManifest(raw: unknown): UpdateManifest | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const latestVersion =
    typeof obj.latestVersion === 'string' && obj.latestVersion.trim()
      ? obj.latestVersion.trim()
      : '';
  const latestVersionCode = Number(obj.latestVersionCode ?? 0);
  if (!latestVersion && (!Number.isFinite(latestVersionCode) || latestVersionCode <= 0)) {
    return null;
  }

  const minSupportedVersion =
    typeof obj.minSupportedVersion === 'string' && obj.minSupportedVersion.trim()
      ? obj.minSupportedVersion.trim()
      : '1.0.0';
  const minSupportedVersionCodeRaw = Number(obj.minSupportedVersionCode ?? 0);
  const minSupportedVersionCode =
    Number.isFinite(minSupportedVersionCodeRaw) && minSupportedVersionCodeRaw > 0
      ? Math.floor(minSupportedVersionCodeRaw)
      : 1;

  const safeReleasePage = sanitizeExternalUrl(obj.releasePageUrl, DEFAULT_RELEASES_PAGE_URL);
  const safeDownloadUrl = sanitizeExternalUrl(obj.downloadUrl, safeReleasePage);

  const changelog = Array.isArray(obj.changelog)
    ? obj.changelog
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .map((s) => s.trim())
        .slice(0, 12)
    : [];

  return {
    latestVersion: latestVersion || APP_VERSION,
    latestVersionCode:
      Number.isFinite(latestVersionCode) && latestVersionCode > 0
        ? Math.floor(latestVersionCode)
        : APP_VERSION_CODE,
    minSupportedVersion,
    minSupportedVersionCode,
    forceUpdate: Boolean(obj.forceUpdate),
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
        : 'This version is no longer supported. Please update to the latest version to continue using OXMI CHAT.',
  };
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

async function fetchJsonWithTimeout(url: string, timeoutMs = 5500): Promise<unknown | null> {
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

function isStandaloneLocalCapacitor(): boolean {
  if (!Capacitor.isNativePlatform()) return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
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
      };
    }
    return null;
  }

  const cacheBust = `t=${Date.now()}`;
  const sep = DEFAULT_UPDATE_MANIFEST_URL.includes('?') ? '&' : '?';
  const candidates: string[] = [`${DEFAULT_UPDATE_MANIFEST_URL}${sep}${cacheBust}`];

  // Fallback to backend route on web preview (useful before the public releases repo exists)
  if (!isStandaloneLocalCapacitor()) {
    candidates.push(`/api/app/version?${cacheBust}`);
  }

  for (const url of candidates) {
    const raw = await fetchJsonWithTimeout(url);
    const manifest = normalizeManifest(raw);
    if (!manifest) continue;

    const checkedAt = Date.now();
    writeCachedManifest(manifest, checkedAt);
    const mode = evaluateUpdate(current, manifest);
    return {
      mode,
      current,
      manifest,
      checkedAt,
      fromCache: false,
    };
  }

  // Network failed to reach remote manifest — preserve cached force block if active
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
      };
    }
  }

  return null;
}

export async function openUpdateDownload(url: string): Promise<boolean> {
  const safeUrl = sanitizeExternalUrl(url, DEFAULT_RELEASES_PAGE_URL);
  const plugin = getNativePlugin();
  if (plugin) {
    try {
      await plugin.openExternalUrl({ url: safeUrl });
      return true;
    } catch {
      return false;
    }
  }
  return false;
}
