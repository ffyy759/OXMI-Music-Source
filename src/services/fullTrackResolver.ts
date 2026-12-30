import { Capacitor, registerPlugin } from '@capacitor/core';
import type { MusicSong } from '../types/models';

export interface ResolvedCandidate {
  videoId: string;
  title?: string;
  durationSeconds?: number;
}

export interface ResolvedTrack {
  source: 'youtube' | 'audius' | 'preview';
  videoId?: string;
  candidates?: ResolvedCandidate[];
  streamUrl?: string;
  durationSeconds?: number;
}

interface OxmiMusicNativePlugin {
  resolveTrack(opts: {
    title: string;
    artist: string;
    album?: string;
    duration?: number;
  }): Promise<{
    source?: string;
    videoId?: string;
    title?: string;
    durationSeconds?: number;
    candidates?: ResolvedCandidate[];
  }>;
}

const OxmiMusicNative = registerPlugin<OxmiMusicNativePlugin>('OxmiMusic');

// Bumped to v3 to clear any stale pre-APK caches
const CACHE_KEY = 'oxmi_full_track_cache_v3';
const LEGACY_CACHE_KEYS = ['oxmi_full_track_cache_v1', 'oxmi_full_track_cache_v2'];
const memoryCache = new Map<string, ResolvedTrack>();
let cacheLoaded = false;

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'from',
  'with',
  'feat',
  'featuring',
  'ft',
  'official',
  'audio',
  'video',
  'song',
  'music',
  'dj',
  'mc',
]);

function loadCache() {
  if (cacheLoaded) return;
  cacheLoaded = true;
  try {
    for (const oldKey of LEGACY_CACHE_KEYS) {
      localStorage.removeItem(oldKey);
    }
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return;
    const obj = JSON.parse(raw) as Record<string, ResolvedTrack>;
    Object.entries(obj).forEach(([k, v]) => {
      if (v && (v.videoId || v.streamUrl)) memoryCache.set(k, v);
    });
  } catch {
    // ignore storage errors
  }
}

function saveCache(key: string, value: ResolvedTrack) {
  memoryCache.set(key, value);
  try {
    const entries = Array.from(memoryCache.entries()).slice(-120);
    localStorage.setItem(CACHE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // ignore quota errors
  }
}

function normalize(str: string): string {
  return str
    .toLowerCase()
    .replace(/['"`’‘“”]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function coreTitleOf(rawTitle: string): string {
  const stripped = rawTitle.replace(/[\(\[][^\)\]]*[\)\]]/g, ' ');
  return normalize(stripped) || normalize(rawTitle);
}

function splitArtists(rawArtist: string): string[] {
  return rawArtist
    .split(/,|&|\/|\bfeat\.?\b|\bfeaturing\b|\bft\.?\b|\bx\b/i)
    .map((p) => normalize(p))
    .filter((p) => p.length >= 2 && !STOP_WORDS.has(p));
}

function tokenize(str: string): string[] {
  return normalize(str)
    .split(' ')
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function scoreClientCandidate(videoTitle: string, channelTitle: string, song: MusicSong): number {
  const coreTitle = coreTitleOf(song.title);
  const titleWords = tokenize(coreTitle);
  const artists = splitArtists(song.artist);
  const vt = normalize(videoTitle);
  const cn = normalize(channelTitle);
  const combined = `${vt} ${cn}`;
  const rawLower = videoTitle.toLowerCase();

  let score = 0;
  if (coreTitle && vt.includes(coreTitle)) {
    score += 55;
  } else if (titleWords.length > 0) {
    const hits = titleWords.filter((w) => vt.includes(w)).length;
    if (hits === 0) return -100;
    const ratio = hits / titleWords.length;
    score += Math.round(ratio * 42);
    if (ratio < 0.6) score -= 28;
  }

  if (artists.length > 0) {
    const matched = artists.slice(0, 4).some((a) => {
      if (combined.includes(a)) return true;
      const tks = tokenize(a);
      return tks.length >= 1 && tks[0].length >= 4 && combined.includes(tks[0]);
    });
    score += matched ? 24 : -20;
  }

  if (rawLower.includes('official audio') || rawLower.includes('full audio')) score += 14;
  else if (rawLower.includes('official lyric') || rawLower.includes('lyrical')) score += 10;
  else if (cn.endsWith('topic')) score += 12;

  const req = normalize(song.title);
  for (const kw of ['jukebox', 'full album', 'nonstop', 'mashup', 'shorts', 'trailer', 'teaser', 'karaoke', 'slowed', 'remix', 'cover', '8d', '1 hour']) {
    if (vt.includes(kw) && !req.includes(kw)) score -= 35;
  }
  return score;
}

async function resolveViaClientYouTubeApi(song: MusicSong): Promise<ResolvedTrack | null> {
  const apiKey = (import.meta.env.VITE_YOUTUBE_API_KEY as string | undefined)?.trim();
  if (!apiKey) return null;
  try {
    const primaryArtist = splitArtists(song.artist)[0] ?? '';
    const url = new URL('https://www.googleapis.com/youtube/v3/search');
    url.searchParams.set('part', 'snippet');
    url.searchParams.set('q', `${coreTitleOf(song.title)} ${primaryArtist} official audio`.trim());
    url.searchParams.set('type', 'video');
    url.searchParams.set('videoEmbeddable', 'true');
    url.searchParams.set('videoCategoryId', '10');
    url.searchParams.set('maxResults', '8');
    url.searchParams.set('key', apiKey);
    const res = await fetch(url.toString());
    if (!res.ok) return null;
    const data = (await res.json()) as {
      items?: Array<{
        id?: { videoId?: string };
        snippet?: { title?: string; channelTitle?: string };
      }>;
    };

    const scored = (data.items ?? [])
      .filter((it) => Boolean(it.id?.videoId))
      .map((it) => ({
        videoId: it.id!.videoId!,
        title: it.snippet?.title ?? '',
        score: scoreClientCandidate(it.snippet?.title ?? '', it.snippet?.channelTitle ?? '', song),
      }))
      .filter((c) => c.score >= 22)
      .sort((a, b) => b.score - a.score);

    if (scored.length === 0) return null;
    const candidates: ResolvedCandidate[] = scored.slice(0, 4).map(({ videoId, title }) => ({
      videoId,
      title,
      durationSeconds: song.durationSeconds,
    }));
    return {
      source: 'youtube',
      videoId: candidates[0].videoId,
      candidates,
      durationSeconds: song.durationSeconds,
    };
  } catch {
    return null;
  }
}

async function resolveViaNativeCapacitor(song: MusicSong): Promise<ResolvedTrack | null> {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    const data = await OxmiMusicNative.resolveTrack({
      title: song.title,
      artist: song.artist,
      album: song.album,
      duration: song.durationSeconds,
    });
    if (data?.source === 'youtube' && data.videoId) {
      const candidates =
        Array.isArray(data.candidates) && data.candidates.length > 0
          ? data.candidates
          : [{ videoId: data.videoId, title: data.title, durationSeconds: data.durationSeconds }];
      return {
        source: 'youtube',
        videoId: data.videoId,
        candidates,
        durationSeconds: data.durationSeconds ?? song.durationSeconds,
      };
    }
    return null;
  } catch {
    return null;
  }
}

async function resolveViaServer(song: MusicSong): Promise<ResolvedTrack | null> {
  const base = ((import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '').replace(/\/$/, '');
  const isCapacitorLocal =
    !base &&
    (Capacitor.isNativePlatform() ||
      window.location.protocol === 'capacitor:' ||
      window.location.protocol === 'file:' ||
      (window.location.hostname === 'localhost' && window.location.port === ''));
  if (isCapacitorLocal) return null;

  try {
    const params = new URLSearchParams({
      title: song.title,
      artist: song.artist,
    });
    if (song.album) params.set('album', song.album);
    if (song.durationSeconds) params.set('duration', String(song.durationSeconds));

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${base}/api/music/resolve?${params.toString()}`, {
      signal: controller.signal,
    });
    window.clearTimeout(timeout);

    if (!res.ok) return null;
    const data = (await res.json()) as {
      source?: string;
      videoId?: string;
      title?: string;
      durationSeconds?: number;
      candidates?: ResolvedCandidate[];
    };
    if (data.source === 'youtube' && data.videoId) {
      const candidates =
        Array.isArray(data.candidates) && data.candidates.length > 0
          ? data.candidates
          : [{ videoId: data.videoId, title: data.title, durationSeconds: data.durationSeconds }];
      return {
        source: 'youtube',
        videoId: data.videoId,
        candidates,
        durationSeconds: data.durationSeconds ?? song.durationSeconds,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function resolveViaAudius(song: MusicSong): Promise<ResolvedTrack | null> {
  try {
    const coreTitle = coreTitleOf(song.title);
    const artists = splitArtists(song.artist);
    const primaryArtist = artists[0] ?? '';
    const q = `${coreTitle} ${primaryArtist}`.trim();
    if (!q) return null;

    const res = await fetch(
      `https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(q)}&limit=10`
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      data?: Array<{
        id: string;
        title?: string;
        duration?: number;
        user?: { name?: string };
      }>;
    };

    const req = normalize(song.title);
    const match = (data.data ?? []).find((item) => {
      if (!item.id || !item.duration || item.duration < 60) return false;
      const it = normalize(item.title ?? '');
      const ia = normalize(item.user?.name ?? '');

      for (const kw of ['remix', 'slowed', 'reverb', 'cover', 'mashup', '8d', 'sped up']) {
        if (it.includes(kw) && !req.includes(kw)) return false;
      }

      const titleHit = coreTitle.length >= 3 && it.includes(coreTitle);
      const artistHit = artists.some((a) => {
        if (a.length < 3) return false;
        return it.includes(a) || ia.includes(a);
      });
      const durationOk =
        !song.durationSeconds ||
        song.durationSeconds <= 30 ||
        Math.abs(item.duration - song.durationSeconds) <= 25;

      return titleHit && artistHit && durationOk;
    });

    if (!match) return null;
    return {
      source: 'audius',
      streamUrl: `https://api.audius.co/v1/tracks/${encodeURIComponent(match.id)}/stream`,
      durationSeconds: match.duration,
    };
  } catch {
    return null;
  }
}

export async function resolveFullTrack(song: MusicSong): Promise<ResolvedTrack> {
  // 0) Direct exact match when track came from YouTube search / YouTube home shelf
  if (song.youtubeVideoId) {
    return {
      source: 'youtube',
      videoId: song.youtubeVideoId,
      candidates: [
        {
          videoId: song.youtubeVideoId,
          title: song.title,
          durationSeconds: song.durationSeconds,
        },
      ],
      durationSeconds: song.durationSeconds,
    };
  }

  loadCache();
  const key = song.id;
  const cached = memoryCache.get(key);
  if (cached) return cached;

  // 1) Official YouTube Data API v3 (if VITE_YOUTUBE_API_KEY is set)
  const clientYt = await resolveViaClientYouTubeApi(song);
  if (clientYt) {
    saveCache(key, clientYt);
    return clientYt;
  }

  // 2) Native Android Capacitor plugin (works directly inside standalone APK — no server needed!)
  const nativeYt = await resolveViaNativeCapacitor(song);
  if (nativeYt) {
    saveCache(key, nativeYt);
    return nativeYt;
  }

  // 3) Server-side /api/music/resolve (web preview or hosted VITE_API_BASE_URL)
  const serverYt = await resolveViaServer(song);
  if (serverYt) {
    saveCache(key, serverYt);
    return serverYt;
  }

  // 4) Direct CORS-friendly Audius full-track stream
  const audius = await resolveViaAudius(song);
  if (audius) {
    saveCache(key, audius);
    return audius;
  }

  // 5) Fallback: original iTunes 30-second preview
  return {
    source: 'preview',
    streamUrl: song.previewUrl,
    durationSeconds: 30,
  };
}
