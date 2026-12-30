<p align="center">
  <img src="public/images/oxmi_logo.png" alt="OXMI CHAT Logo" width="88" />
</p>

<h1 align="center">OXMI CHAT — Private Social Circle & Offline Music</h1>

<p align="center">
  Android-first private messaging, real-time presence, disappearing chats, and an offline-capable music player built with <strong>React 18 + Vite 6 + TypeScript + Tailwind CSS + Firebase + Capacitor 8</strong>.
</p>

---

## App Screenshots

<p align="center">
  <img src="docs/screenshots/home.jpg" alt="OXMI CHAT Home Screen" width="240" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/music.jpg" alt="OXMI Music Offline Library" width="240" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/player.jpg" alt="OXMI Music Full Player" width="240" />
</p>

---

## Key Features

### Private Messaging & Social Circle
- **Real Firebase Authentication & Persistence**: Email/password login, signup with live username availability check, password reset, and real-time Firestore + Realtime Database sync.
- **Offline Session Persistence**: Login once and keep using the app even with mobile data turned off — your cached account, profile, chats, settings, and downloaded songs open immediately without asking you to log in again.
- **1-to-1 Private Chats**: Day dividers, quoted replies with jump-to-message, edit message (`Edited`), unsend for everyone, delete for me, pin/unpin banner, and quick emoji reactions.
- **Disappearing Messages & Security**:
  - Auto-expiring modes: `After viewing`, `24h`, `7d`, and `28d`.
  - Password-protected **Lock Chat** and **Hide Profile** (salted SHA-256 hash; typing a hidden profile's exact password in Search opens it directly).
  - Block / unblock users and manage blocked accounts.
- **Profiles & Notifications**: Followers / Following, Edit Profile with avatar upload, grouped unread message & follow alerts, and dark/light theme toggle.

### OXMI Music (Full-Track & Offline)
- **Real Offline Audio Downloads**: Saves actual playable audio bytes into IndexedDB (no fake metadata-only records):
  1. **JioSaavn** full-length AAC/MP4 (320 / 160 / 96 kbps) — both via backend `/api/music/audio-url` and natively inside the standalone Android APK (`OxmiMusicPlugin.java`),
  2. **Audius** full-track audio stream fallback (with smart proxy redirect support),
  3. **iTunes** 30-second preview as a last-resort fallback (honestly labeled `30s PREVIEW` in the UI).
- **YouTube Title & Label Cleaning**: Automatically handles YouTube pipe-delimited titles and record label channels (`T-Series`, `Zee Music`, `Sony Music`, `Saregama`, etc.) so both search and Bollywood/Punjabi/international tracks match cleanly.
- **Download Manager & Queue**: Pause, resume, retry, remove, batch controls, real byte-level progress, Wi-Fi-only toggle, and offline cover artwork + synced lyrics caching.
- **Offline Library & Local Files**: Search, sort, playlists, favorites, history, local audio/video file import, and playback stats.
- **Audio Controls & Custom Sleep Timer**:
  - Equalizer & playback speed sheet with automatic Android WebView fallback to plain `<audio>` playback if Web Audio fails.
  - **Sleep Timer** with presets (`15m`, `30m`, `45m`, `60m`, `End of track`) **plus a Custom option** supporting both **After Duration** (hours + minutes + quick chips) and **At Clock Time** (exact `HH:MM` auto-stop with live countdown).
  - Synced lyrics with 3D fullscreen stage and manual lyrics editor.
- **Backup & Restore**: Export/import JSON metadata & settings snapshots (audio blobs stay private on-device).

### Dual-Mode In-App Update Checker
- **Optional Update (Every App Open)**: When `latestVersionCode` / `latestVersion` increases, shows release notes, version comparison, **Update Now**, and **Later** every time the app opens.
- **Force / Required Update (Block Old Versions)**: When `forceUpdate: true` or `minSupportedVersionCode` is higher than the installed version, blocks the entire app (including offline mode) with a non-dismissible full-screen update prompt until the new APK is installed.
- **Manual Check**: Tap **Profile → Check for Updates** anytime to check the latest release.
- **Private Source, Public Releases**: Source code stays private while APK downloads and `version.json` are served from a separate public releases repository (template included in [`release-repo/`](release-repo/)).

---

## Running Locally

```bash
npm install
npm run dev
```

The Express + Vite server runs on `http://0.0.0.0:3000`.

### Environment Variables

Copy `.env.example` to `.env` to override defaults:

- `VITE_FIREBASE_*`: Optional overrides for Firebase project credentials.
- `YOUTUBE_API_KEY`: Server-side YouTube Data API v3 key for `/api/music/resolve`.
- `VITE_YOUTUBE_API_KEY`: Client-side YouTube Data API v3 key for standalone builds.
- `VITE_API_BASE_URL`: Optional hosted backend URL for standalone APK builds.
- `VITE_UPDATE_MANIFEST_URL`: Public HTTPS URL of your `version.json` manifest.
- `VITE_RELEASES_PAGE_URL`: Public HTTPS URL of your GitHub Releases page.

---

## Building & Releasing the Android APK

This repo is pre-configured with **Capacitor 8** (`capacitor.config.ts`), the `android/` Gradle project, and [`.github/workflows/build-apk.yml`](.github/workflows/build-apk.yml).

1. Push to `main` / `master` or trigger **Build Android Release APK** under the **Actions** tab.
2. To auto-publish APKs to a separate **public** releases repo (keeping your source code private):
   - Create a public repo (e.g. `ffyy759/OXMI-CHAT-Releases`) and upload the files from [`release-repo/`](release-repo/).
   - In this private repo's **Settings → Secrets and variables → Actions**, add:
     - Variable `RELEASES_REPO`: `<owner>/<releases-repo>`
     - Secret `RELEASES_TOKEN`: Personal Access Token with `contents: write` on the public releases repo.
3. Optional `workflow_dispatch` inputs let you trigger either a normal update or a **Force Update** (`force_update: true`) directly from GitHub Actions.

To sync web assets into the Android project locally:

```bash
npm run apk:sync
```

---

## Project Structure

- `src/screens/` — Auth, Home, Chats, Music, Notifications, Profile, Search
- `src/components/` — Common UI, SecurityModal, MusicSettingsView, MusicOfflineModals, Lyrics3DStage, UpdateModal
- `src/context/` — `OxmiContext` (Firebase + offline session cache), `MusicContext` (audio engines, download queue, sleep timer)
- `src/services/` — `firebase.ts`, `fullTrackResolver.ts`, `musicApi.ts`, `offlineStore.ts`, `updateChecker.ts`
- `src/config/appVersion.ts` — App version constants and public release manifest URLs
- `android/app/src/main/java/com/oxmi/oxmi_chat/OxmiMusicPlugin.java` — Native Android YouTube search/resolve, JioSaavn full-audio resolver, version reader, and external link opener
- `public/sw.js` — Production service worker for offline app shell caching
- `release-repo/` — Ready-to-push template for the public APK releases repository
- `server.ts` — Express server with `/api/music/resolve`, `/api/music/audio-url`, allow-listed `/api/music/download-proxy`, and `/api/app/version`
