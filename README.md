# OXMI CHAT (React Web App)

A React + Vite + TypeScript + Tailwind CSS rewrite of the **OXMI CHAT** social messaging and integrated music application.

## Features Ported

- **Brand & Dual Theme**: Dark navy / deep purple / electric blue OXMI CHAT design system with light mode toggle in Profile.
- **Authentication**: Log in, create account (with live username availability checking and full validation), forgot password, and log out. A demo account is pre-filled for instant access (`demo@oxmichat.app` / `Password123`).
- **Home**: Brand header, Music shortcut, Notifications badge, Search bar, Suggested Friends horizontal strip with online status indicators, and Recent Conversations.
- **Real-Time Messaging & Privacy**:
  - 1-to-1 conversations with day dividers, quoted replies with jump-to-message highlight, edit message (`Edited` label), unsend for everyone, delete for me, pin/unpin sticky banner, and quick emoji reactions.
  - Disappearing message modes (`After viewing`, `24h`, `7d`, `28d`).
  - Password-protected **Lock Chat** and **Hide Profile** (salted SHA-256 hash stored locally; typing a hidden profile's exact password in Search opens it directly).
  - Block / Unblock users and Blocked Users management screen.
- **Social Graph & Profile**: Public profiles, Followers / Following lists, Follow/Unfollow, Edit Profile with resized avatar upload and private-only fields (email, phone, DOB, address).
- **Notifications**: Grouped unread message alerts and new follower notifications.
- **OXMI Music**:
  - Live search suggestions, search results, curated home shelves, Recently Played, Liked Songs, and Saved in OXMI library.
  - Persistent mini-player bar and full-screen player with seek bar, shuffle, repeat (off / all / one), Up Next queue, sleep timer, and synced lyrics.
  - Music settings for audio quality preference, auto radio, lyrics toggle, default sleep timer, Wi-Fi only preference, and clearing saved tracks.

## Running Locally

```bash
npm install
npm run dev
```

The Express + Vite server runs on `http://0.0.0.0:3000`.

### Optional Environment Variables

Copy `.env.example` to `.env` if you want to configure optional keys:

- `YOUTUBE_API_KEY` (server-side): Uses official YouTube Data API v3 in `/api/music/resolve` instead of the default `yt-search` fallback.
- `VITE_YOUTUBE_API_KEY` (client-side / APK): Enables direct full-track YouTube resolution inside standalone builds (such as the Android APK).
- `VITE_API_BASE_URL` (client-side / APK): Points a standalone APK build at your hosted `server.ts` URL so `/api/music/resolve` can run remotely.

## Building an Android APK with GitHub Actions

This repo is pre-configured with Capacitor 8 (`capacitor.config.ts`), the generated `android/` Gradle project, and `.github/workflows/build-apk.yml`.

1. Push the repository to GitHub on `main` or `master` (or trigger **Build Android APK** manually under the **Actions** tab).
2. *(Optional for full YouTube playback inside the standalone APK)* Add repository secrets under **Settings → Secrets and variables → Actions**:
   - `VITE_YOUTUBE_API_KEY` — YouTube Data API v3 key, **or**
   - `VITE_API_BASE_URL` — URL of your deployed `server.ts` instance.
3. Download **`oxmi-chat-debug-apk`** from the workflow run artifacts.

To sync locally after web changes:

```bash
npm run apk:sync
```

## Notes on Web & APK Architecture

- **Persistence & Auth**: Rewritten using a reactive client-side `localStorage` store seeded with sample friends, conversations, and notifications so every feature works immediately without external setup.
- **Music Suggestions & Full-Track Playback**: Song suggestions, home shelves, and search continue to use the untouched **iTunes Search API** (and **LRCLIB** for synced lyrics). When you play a song, `src/services/fullTrackResolver.ts` resolves the full track via:
  1. Direct official YouTube Data API v3 (if `VITE_YOUTUBE_API_KEY` is configured),
  2. Server `/api/music/resolve` (YouTube Data API v3 or `yt-search` for the official YouTube IFrame Player API),
  3. Direct **Audius** full-track audio stream on a strong title + artist match,
  4. Fallback to the original iTunes 30-second preview if no full match is available.
- **Offline Downloads**: Browser-safe library bookmarks are stored in `localStorage` rather than native device files.
