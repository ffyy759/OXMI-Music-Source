/**
 * Central app version & public releases configuration.
 * Keep APP_VERSION and APP_VERSION_CODE in sync with android/app/build.gradle
 * (versionName / versionCode) on every release.
 *
 * On Android APK builds, OxmiMusicPlugin.getAppVersion() overrides these with
 * the real installed PackageInfo values automatically.
 */
export const APP_VERSION = '2.2.0';
export const APP_VERSION_CODE = 4;

/**
 * Separate PUBLIC repository used ONLY for APK releases and version.json,
 * keeping the main source-code repository 100% private.
 * Override anytime via VITE_UPDATE_MANIFEST_URL / VITE_RELEASES_PAGE_URL.
 */
export const DEFAULT_RELEASES_REPO = 'ffyy759/OXMI-CHAT-Releases';

export const DEFAULT_UPDATE_MANIFEST_URL =
  (import.meta.env.VITE_UPDATE_MANIFEST_URL as string | undefined)?.trim() ||
  `https://raw.githubusercontent.com/${DEFAULT_RELEASES_REPO}/main/version.json`;

export const DEFAULT_RELEASES_PAGE_URL =
  (import.meta.env.VITE_RELEASES_PAGE_URL as string | undefined)?.trim() ||
  `https://github.com/${DEFAULT_RELEASES_REPO}/releases/latest`;
