import { Capacitor, registerPlugin } from '@capacitor/core';
import type { MusicSong } from '../types/models';

export interface ResolvedCandidate {
  videoId: string;
  title?: string;
  durationSeconds?: number;
}

export interface ResolvedTrack {
  source: 'jiosaavn' | 'youtube' | 'audius' | 'preview';
  videoId?: string;
  candidates?: ResolvedCandidate[];
  streamUrl?: string;
  durationSeconds?: number;
  bitrate?: number;
  thumbnailUrl?: string;
}

export interface DownloadableAudioStream {
  source: 'jiosaavn' | 'audius' | 'preview';
  streamUrl: string;
  mimeType: string;
  bitrate?: number;
  title?: string;
  artist?: string;
  durationSeconds?: number;
  thumbnailUrl?: string;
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
  resolveAudioStream(opts: {
    title: string;
    artist: string;
    album?: string;
    saavnId?: string;
    duration?: number;
    quality?: string;
  }): Promise<{
    source?: string;
    streamUrl?: string;
    mimeType?: string;
    bitrate?: number;
    title?: string;
    artist?: string;
    durationSeconds?: number;
    thumbnailUrl?: string;
  }>;
}

const OxmiMusicNative = registerPlugin<OxmiMusicNativePlugin>('OxmiMusic');

export function extractSaavnId(song: MusicSong): string | undefined {
  if (song.id && song.id.startsWith('saavn_')) {
    const id = song.id.slice('saavn_'.length).trim();
    return id.length > 0 ? id : undefined;
  }
  return undefined;
}

// Bumped to v5 so stale JioSaavn / preview caches are cleared automatically
const CACHE_KEY = 'oxmi_full_track_cache_v5';
const LEGACY_CACHE_KEYS = [
  'oxmi_full_track_cache_v1',
  'oxmi_full_track_cache_v2',
  'oxmi_full_track_cache_v3',
  'oxmi_full_track_cache_v4',
];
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

function isLikelyLabelChannel(raw: string): boolean {
  const n = normalize(raw);
  if (!n || n.length < 2) return true;
  return [
    't series', 'tseries', 'zee music', 'sony music', 'saregama', 'yrf',
    'tips official', 'tips music', 'speed records', 'white hill', 'desi melodies',
    'vevo', 'music company', 'entertainment', 'productions', 'studios', 'films',
    'records', 'youtube music', 'youtube', 'unknown', 'various artists', 'topic',
  ].some((p) => n === p || n.includes(p));
}

function coreTitleOf(rawTitle: string): string {
  const firstPipe = rawTitle.split(/\s*(?:\||•|\/\/)\s*/)[0] ?? rawTitle;
  const stripped = firstPipe
    .replace(/[\(\[][^\)\]]*[\)\]]/g, ' ')
    .replace(/\b(official music video|official lyric video|official video|official audio|full video song|full audio song|lyrical video|video song|audio song|full video|full audio|full song|lyric video|with lyrics|lyrics|lyrical|4k|hd|uhd|new song|latest song)\b/gi, ' ')
    .replace(/\s*-\s*(from|single|remastered|official|full|lyrical|video|audio).*$/i, ' ');
  return normalize(stripped) || normalize(firstPipe) || normalize(rawTitle);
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

async function resolveViaClientYouTubeApi(
  song: MusicSong,
  excludeSet: Set<string> = new Set()
): Promise<ResolvedTrack | null> {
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
    url.searchParams.set('maxResults', '12');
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
      .filter((it) => Boolean(it.id?.videoId) && !excludeSet.has(it.id!.videoId!))
      .map((it) => ({
        videoId: it.id!.videoId!,
        title: it.snippet?.title ?? '',
        score: scoreClientCandidate(it.snippet?.title ?? '', it.snippet?.channelTitle ?? '', song),
      }))
      .filter((c) => c.score >= 22)
      .sort((a, b) => b.score - a.score);

    if (scored.length === 0) return null;
    const candidates: ResolvedCandidate[] = scored.slice(0, 6).map(({ videoId, title }) => ({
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

async function resolveViaServer(
  song: MusicSong,
  excludeSet: Set<string> = new Set()
): Promise<ResolvedTrack | null> {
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
    if (excludeSet.size > 0) params.set('exclude', Array.from(excludeSet).join(','));

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 9000);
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
      const rawCandidates =
        Array.isArray(data.candidates) && data.candidates.length > 0
          ? data.candidates
          : [{ videoId: data.videoId, title: data.title, durationSeconds: data.durationSeconds }];
      const candidates = rawCandidates.filter((c) => c.videoId && !excludeSet.has(c.videoId));
      if (candidates.length === 0) return null;
      return {
        source: 'youtube',
        videoId: candidates[0].videoId,
        candidates,
        durationSeconds: candidates[0].durationSeconds ?? song.durationSeconds,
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
    const artists = splitArtists(song.artist).filter((a) => !isLikelyLabelChannel(a));
    const primaryArtist = artists[0] ?? '';
    const queries = Array.from(
      new Set(
        [
          `${coreTitle} ${primaryArtist}`.trim(),
          coreTitle.length >= 4 ? coreTitle : '',
        ].filter(Boolean)
      )
    );
    if (queries.length === 0) return null;

    const req = normalize(song.title);
    const banned = [
      'remix',
      'slowed',
      'reverb',
      'cover',
      'mashup',
      '8d',
      'sped up',
      'karaoke',
      'nightcore',
      'techno',
      'dubstep',
      'trance',
      'tribute',
      'ringtone',
    ];

    for (let qi = 0; qi < queries.length; qi++) {
      const q = queries[qi];
      const res = await fetch(
        `https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(q)}&limit=12`
      );
      if (!res.ok) continue;
      const data = (await res.json()) as {
        data?: Array<{
          id: string;
          title?: string;
          duration?: number;
          user?: { name?: string };
        }>;
      };

      const strictArtist = qi === 0 && artists.length > 0;
      const match = (data.data ?? []).find((item) => {
        if (!item.id || !item.duration || item.duration < 60) return false;
        const it = normalize(item.title ?? '');
        const ia = normalize(item.user?.name ?? '');

        for (const kw of banned) {
          if (it.includes(kw) && !req.includes(kw)) return false;
        }

        const titleHit =
          coreTitle.length >= 3 &&
          (qi === 0 ? it.includes(coreTitle) : it === coreTitle || it.startsWith(`${coreTitle} `) || it.includes(coreTitle));
        const artistHit =
          !strictArtist ||
          artists.some((a) => a.length >= 3 && (it.includes(a) || ia.includes(a)));
        const durTolerance = qi === 0 ? 30 : 20;
        const durationOk =
          !song.durationSeconds ||
          song.durationSeconds <= 30 ||
          Math.abs(item.duration - song.durationSeconds) <= durTolerance;

        return titleHit && artistHit && durationOk;
      });

      if (match) {
        return {
          source: 'audius',
          streamUrl: `https://api.audius.co/v1/tracks/${encodeURIComponent(match.id)}/stream`,
          durationSeconds: match.duration,
        };
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function resolveYoutubeTrackCandidates(
  song: MusicSong,
  excludeIds: string[] = []
): Promise<ResolvedTrack | null> {
  const excludeSet = new Set(excludeIds.filter(Boolean));

  if (song.youtubeVideoId && !excludeSet.has(song.youtubeVideoId)) {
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

  const clientYt = await resolveViaClientYouTubeApi(song, excludeSet);
  if (clientYt) return clientYt;

  if (excludeSet.size === 0) {
    const nativeYt = await resolveViaNativeCapacitor(song);
    if (nativeYt) return nativeYt;
  }

  const serverYt = await resolveViaServer(song, excludeSet);
  if (serverYt) return serverYt;

  return null;
}

/**
 * Resolves a guaranteed FULL-LENGTH track from YouTube (NEVER JioSaavn, NEVER a 30-second preview!):
 * 1) Official YouTube full track (exact videoId or best embeddable candidates via YouTube API / yt-search)
 * 2) Direct CORS-friendly Audius full track (>= 60s) only if zero YouTube uploads exist
 */
export async function resolveFullTrack(
  song: MusicSong,
  quality: 'auto' | 'high' | 'low' = 'auto'
): Promise<ResolvedTrack> {
  loadCache();
  const key = `${song.id}|yt|${quality}`;
  const cached = memoryCache.get(key);
  if (cached && cached.source === 'youtube' && cached.videoId) {
    return cached;
  }

  // 1) Full-length YouTube track (exact videoId or scored embeddable candidates)
  const ytTrack = await resolveYoutubeTrackCandidates(song);
  if (ytTrack) {
    saveCache(key, ytTrack);
    return ytTrack;
  }

  // 2) Last-resort full-length Audius stream (>= 60s) if YouTube has zero matches
  const audius = await resolveViaAudius(song);
  if (audius) {
    saveCache(key, audius);
    return audius;
  }

  // Never silently return a 30-second iTunes preview or JioSaavn track!
  return {
    source: 'preview',
    streamUrl: undefined,
    durationSeconds: undefined,
  };
}

function getApiBaseUrl(): string {
  return ((import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '').replace(/\/$/, '');
}

function isCapacitorStandaloneLocal(): boolean {
  const base = getApiBaseUrl();
  return (
    !base &&
    (Capacitor.isNativePlatform() ||
      window.location.protocol === 'capacitor:' ||
      window.location.protocol === 'file:' ||
      (window.location.hostname === 'localhost' && window.location.port === ''))
  );
}

export function getAudioDownloadProxyUrl(remoteUrl: string): string | null {
  if (isCapacitorStandaloneLocal()) return null;
  const base = getApiBaseUrl();
  return `${base}/api/music/download-proxy?url=${encodeURIComponent(remoteUrl)}`;
}

async function resolveAudioViaNativeCapacitor(
  song: MusicSong,
  quality: 'auto' | 'high' | 'low'
): Promise<DownloadableAudioStream | null> {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    const data = await OxmiMusicNative.resolveAudioStream({
      title: song.title,
      artist: song.artist,
      album: song.album,
      saavnId: extractSaavnId(song),
      duration: song.durationSeconds,
      quality,
    });
    if (data?.streamUrl && (data.source === 'jiosaavn' || data.source === 'audius')) {
      return {
        source: data.source,
        streamUrl: data.streamUrl,
        mimeType: data.mimeType || 'audio/mp4',
        bitrate: data.bitrate,
        title: data.title,
        artist: data.artist,
        durationSeconds: data.durationSeconds,
        thumbnailUrl: data.thumbnailUrl,
      };
    }
    return null;
  } catch {
    return null;
  }
}

async function resolveAudioViaServerApi(
  song: MusicSong,
  quality: 'auto' | 'high' | 'low'
): Promise<DownloadableAudioStream | null> {
  if (isCapacitorStandaloneLocal()) return null;
  try {
    const base = getApiBaseUrl();
    const params = new URLSearchParams({
      title: song.title,
      artist: song.artist,
      quality,
    });
    const saavnId = extractSaavnId(song);
    if (saavnId) params.set('saavnId', saavnId);
    if (song.album) params.set('album', song.album);
    if (song.durationSeconds) params.set('duration', String(song.durationSeconds));

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 14000);
    const res = await fetch(`${base}/api/music/audio-url?${params.toString()}`, {
      signal: controller.signal,
    });
    window.clearTimeout(timeout);

    if (!res.ok) return null;
    const data = (await res.json()) as {
      source?: string;
      streamUrl?: string;
      mimeType?: string;
      bitrate?: number;
      title?: string;
      artist?: string;
      durationSeconds?: number;
      thumbnailUrl?: string;
    };
    if (data?.streamUrl && (data.source === 'jiosaavn' || data.source === 'audius')) {
      return {
        source: data.source,
        streamUrl: data.streamUrl,
        mimeType: data.mimeType || (data.source === 'jiosaavn' ? 'audio/mp4' : 'audio/mpeg'),
        bitrate: data.bitrate,
        title: data.title,
        artist: data.artist,
        durationSeconds: data.durationSeconds,
        thumbnailUrl: data.thumbnailUrl,
      };
    }
    return null;
  } catch {
    return null;
  }
}

async function resolveItunesPreviewBySearch(song: MusicSong): Promise<string | null> {
  if (song.previewUrl) return song.previewUrl;
  try {
    const core = coreTitleOf(song.title);
    const artist = splitArtists(song.artist)[0] ?? '';
    const q = `${core} ${artist}`.trim();
    if (q.length < 2) return null;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 6000);
    const res = await fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&entity=song&limit=6`,
      { signal: controller.signal }
    );
    window.clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      results?: Array<{ trackName?: string; artistName?: string; previewUrl?: string }>;
    };
    const coreNorm = normalize(core);
    const match = (data.results ?? []).find((it) => {
      if (!it.previewUrl) return false;
      const tn = normalize(it.trackName ?? '');
      return coreNorm.length >= 2 && (tn.includes(coreNorm) || coreNorm.includes(tn));
    });
    return match?.previewUrl ?? null;
  } catch {
    return null;
  }
}

/**
 * Resolves real downloadable FULL-LENGTH audio bytes (Audius only — JioSaavn disabled).
 * By default `allowPreviewFallback` is false so playback/downloads never downgrade to 30s previews.
 */
export async function resolveDownloadableAudioCandidates(
  song: MusicSong,
  quality: 'auto' | 'high' | 'low' = 'auto',
  allowPreviewFallback = false
): Promise<DownloadableAudioStream[]> {
  const candidates: DownloadableAudioStream[] = [];
  const seen = new Set<string>();
  const push = (item: DownloadableAudioStream | null) => {
    if (!item || !item.streamUrl || seen.has(item.streamUrl)) return;
    seen.add(item.streamUrl);
    candidates.push(item);
  };

  // 1) Server Audius full-track resolver (JioSaavn disabled)
  const serverAudio = await resolveAudioViaServerApi(song, quality);
  if (serverAudio && serverAudio.source === 'audius') {
    push(serverAudio);
  }

  // 2) Direct browser-safe Audius full-track fallback (>= 60s)
  if (candidates.length === 0) {
    const audius = await resolveViaAudius(song);
    if (audius?.streamUrl) {
      push({
        source: 'audius',
        streamUrl: audius.streamUrl,
        mimeType: 'audio/mpeg',
        durationSeconds: audius.durationSeconds,
      });
    }
  }

  // 3) Optional 30s preview fallback ONLY when explicitly requested (never default)
  if (allowPreviewFallback) {
    const previewUrl = await resolveItunesPreviewBySearch(song);
    if (previewUrl) {
      push({
        source: 'preview',
        streamUrl: previewUrl,
        mimeType: 'audio/mp4',
        durationSeconds: 30,
      });
    }
  }

  return candidates;
}
