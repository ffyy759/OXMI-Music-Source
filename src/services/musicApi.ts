import { Capacitor, registerPlugin } from '@capacitor/core';
import type { LyricLine, MusicSection, MusicSong } from '../types/models';

interface OxmiMusicSearchPlugin {
  getSuggestions(opts: { query: string }): Promise<{ suggestions?: string[] }>;
  searchSongs(opts: { query: string; limit?: number }): Promise<{ songs?: MusicSong[] }>;
}

const OxmiMusicNative = registerPlugin<OxmiMusicSearchPlugin>('OxmiMusic');

function getApiBase(): string {
  return ((import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '').replace(/\/$/, '');
}

function isCapacitorLocal(): boolean {
  const base = getApiBase();
  return (
    !base &&
    (Capacitor.isNativePlatform() ||
      window.location.protocol === 'capacitor:' ||
      window.location.protocol === 'file:' ||
      (window.location.hostname === 'localhost' && window.location.port === ''))
  );
}

interface ItunesTrack {
  trackId: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  trackTimeMillis?: number;
  artworkUrl100?: string;
  previewUrl?: string;
  trackExplicitness?: string;
}

function mapItunesTrack(item: ItunesTrack): MusicSong | null {
  if (!item.trackId || !item.trackName) return null;
  const thumb = item.artworkUrl100
    ? item.artworkUrl100.replace('100x100bb', '600x600bb')
    : undefined;
  // Intentionally omit 30s previewUrl so player always resolves FULL-length audio!
  return {
    id: `itunes_${item.trackId}`,
    title: item.trackName,
    artist: item.artistName || 'Unknown Artist',
    album: item.collectionName,
    durationSeconds: item.trackTimeMillis ? Math.round(item.trackTimeMillis / 1000) : undefined,
    thumbnailUrl: thumb,
    explicit: item.trackExplicitness === 'explicit',
    source: 'itunes',
  };
}

async function searchAudiusFallback(q: string, limit: number): Promise<MusicSong[]> {
  try {
    const res = await fetch(
      `https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(q)}&limit=${Math.min(20, Math.max(8, limit))}`
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      data?: Array<{
        id?: string;
        title?: string;
        duration?: number;
        artwork?: { '480x480'?: string; '150x150'?: string };
        user?: { name?: string };
      }>;
    };
    return (data.data ?? [])
      .filter((t) => t.id && t.title && (!t.duration || t.duration >= 60))
      .slice(0, limit)
      .map((t) => ({
        id: `audius_${t.id}`,
        title: t.title!,
        artist: t.user?.name || 'Audius Artist',
        durationSeconds: t.duration,
        thumbnailUrl: t.artwork?.['480x480'] || t.artwork?.['150x150'],
        source: 'audius' as const,
      }));
  } catch {
    return [];
  }
}

async function searchItunesFallback(q: string, limit: number): Promise<MusicSong[]> {
  try {
    const res = await fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&entity=song&limit=${limit}`
    );
    if (!res.ok) throw new Error('iTunes failed');
    const data = (await res.json()) as { results?: ItunesTrack[] };
    return (data.results ?? [])
      .map(mapItunesTrack)
      .filter((s): s is MusicSong => s !== null);
  } catch {
    return FALLBACK_SONGS.filter(
      (s) =>
        s.title.toLowerCase().includes(q.toLowerCase()) ||
        s.artist.toLowerCase().includes(q.toLowerCase())
    );
  }
}

export async function searchMusicSongs(query: string, limit = 20): Promise<MusicSong[]> {
  const q = query.trim();
  if (!q) return [];

  // 1) Server YouTube-only search (/api/music/search — uses YouTube Data API v3 when key is set, else yt-search)
  if (!isCapacitorLocal()) {
    try {
      const base = getApiBase();
      const res = await fetch(
        `${base}/api/music/search?q=${encodeURIComponent(q)}&limit=${limit}`
      );
      if (res.ok) {
        const data = (await res.json()) as { songs?: MusicSong[] };
        if (Array.isArray(data.songs) && data.songs.length > 0) {
          return data.songs.filter((s) => s.source !== 'jiosaavn');
        }
      }
    } catch {
      // fall through
    }
  }

  // 2) Native Android Capacitor plugin — keep YouTube tracks only (exclude JioSaavn)
  if (Capacitor.isNativePlatform()) {
    try {
      const data = await OxmiMusicNative.searchSongs({ query: q, limit });
      if (Array.isArray(data?.songs) && data.songs.length > 0) {
        const ytOnly = data.songs.filter(
          (s) => s.source === 'youtube' || Boolean(s.youtubeVideoId) || s.id.startsWith('yt_')
        );
        if (ytOnly.length > 0) return ytOnly;
      }
    } catch {
      // fall through
    }
  }

  // 3) Full-length CORS-safe Audius fallback (never 30s previews, never JioSaavn!)
  const audius = await searchAudiusFallback(q, limit);
  if (audius.length > 0) return audius;

  // 4) Last-resort metadata catalog (previewUrl omitted so player resolves FULL YouTube stream!)
  return searchItunesFallback(q, limit);
}

const CLIENT_DISCOVER_QUERIES = [
  'latest hindi songs official',
  'trending punjabi songs official',
  'arijit singh full songs',
  'top english pop hits official',
  'romantic bollywood songs',
  'diljit dosanjh ap dhillon hits',
  'hindi lofi chill songs',
  '90s bollywood evergreen hits',
  'indian hip hop rap songs',
  'shreya ghoshal atif aslam songs',
  'the weeknd drake hits',
  'anuv jain prateek kuhad indie',
  'sufi songs coke studio',
  'south indian viral hits',
  'party dance bollywood songs',
  'sad hindi songs lyrics',
];

export interface DiscoverPageResult {
  songs: MusicSong[];
  nextPage: number;
  hasMore: boolean;
  topic?: string;
}

export async function fetchDiscoverPage(
  page: number,
  limit = 18
): Promise<DiscoverPageResult> {
  if (!isCapacitorLocal()) {
    try {
      const base = getApiBase();
      const res = await fetch(
        `${base}/api/music/discover?page=${Math.max(0, Math.floor(page))}&limit=${limit}`
      );
      if (res.ok) {
        const data = (await res.json()) as {
          songs?: MusicSong[];
          nextPage?: number;
          hasMore?: boolean;
          topic?: string;
        };
        if (Array.isArray(data.songs) && data.songs.length > 0) {
          return {
            songs: data.songs.filter((s) => s.source !== 'jiosaavn'),
            nextPage: typeof data.nextPage === 'number' ? data.nextPage : page + 1,
            hasMore: true,
            topic: data.topic,
          };
        }
      }
    } catch {
      // fall through to client rotating search
    }
  }

  const baseQ = CLIENT_DISCOVER_QUERIES[page % CLIENT_DISCOVER_QUERIES.length];
  const cycle = Math.floor(page / CLIENT_DISCOVER_QUERIES.length);
  const suffixes = ['', 'official audio', 'lyrics', 'best hits', 'essentials', '2025', '2026'];
  const q = suffixes[cycle % suffixes.length] ? `${baseQ} ${suffixes[cycle % suffixes.length]}` : baseQ;
  const songs = await searchMusicSongs(q, limit);
  return {
    songs,
    nextPage: page + 1,
    hasMore: true,
    topic: baseQ,
  };
}

export async function fetchMusicSuggestions(query: string): Promise<string[]> {
  const q = query.trim();
  if (!q) return [];

  // 1) Native Android Capacitor plugin — real YouTube autocomplete inside standalone APK
  if (Capacitor.isNativePlatform()) {
    try {
      const data = await OxmiMusicNative.getSuggestions({ query: q });
      if (Array.isArray(data?.suggestions) && data.suggestions.length > 0) {
        return data.suggestions;
      }
    } catch {
      // fall through
    }
  }

  // 2) Server YouTube autocomplete (/api/music/suggest)
  if (!isCapacitorLocal()) {
    try {
      const base = getApiBase();
      const res = await fetch(`${base}/api/music/suggest?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = (await res.json()) as { suggestions?: string[] };
        if (Array.isArray(data.suggestions) && data.suggestions.length > 0) {
          return data.suggestions;
        }
      }
    } catch {
      // fall through
    }
  }

  // 3) Fallback suggestion builder
  try {
    const songs = await searchItunesFallback(q, 8);
    const seen = new Set<string>();
    const suggestions: string[] = [];
    for (const s of songs) {
      const label = `${s.title} - ${s.artist}`;
      if (!seen.has(label.toLowerCase())) {
        seen.add(label.toLowerCase());
        suggestions.push(label);
      }
      if (suggestions.length >= 6) break;
    }
    return suggestions;
  } catch {
    return [];
  }
}

export async function fetchHomeMusicSections(): Promise<MusicSection[]> {
  // Fast single-request home shelves from server when available
  if (!isCapacitorLocal()) {
    try {
      const base = getApiBase();
      const res = await fetch(`${base}/api/music/home`);
      if (res.ok) {
        const data = (await res.json()) as { sections?: MusicSection[] };
        if (Array.isArray(data.sections) && data.sections.length > 0) {
          return data.sections;
        }
      }
    } catch {
      // fall through to parallel searchMusicSongs
    }
  }

  const shelves: Array<{ title: string; query: string }> = [
    { title: 'Trending on YouTube', query: 'trending hindi songs 2025 official' },
    { title: 'Arijit Singh Hits', query: 'Arijit Singh best full songs' },
    { title: 'Punjabi Bangers', query: 'top punjabi songs official' },
    { title: 'Late Night Vibes', query: 'The Weeknd hits official audio' },
    { title: 'Global Pop Hits', query: 'Dua Lipa hits official audio' },
    { title: 'Chill & Lo-Fi', query: 'hindi lofi chill songs' },
  ];

  const results = await Promise.allSettled(
    shelves.map(async (shelf) => {
      const songs = await searchMusicSongs(shelf.query, 10);
      return { title: shelf.title, songs };
    })
  );

  const populated: MusicSection[] = [];
  for (const r of results) {
    if (r.status === 'fulfilled' && r.value.songs.length > 0) {
      populated.push(r.value);
    }
  }

  if (populated.length > 0) return populated;

  return [
    { title: 'Quick Picks', songs: FALLBACK_SONGS.slice(0, 4) },
    { title: 'Featured Tracks', songs: FALLBACK_SONGS.slice(2) },
  ];
}

function cleanTitleForLyrics(rawTitle: string): { title: string; altArtist: string } {
  const withoutBrackets = rawTitle
    .replace(/\([^)]*(official|video|audio|lyric|lyrical|full|song|4k|hd|mv|remaster|visualizer|music|version|ost|from|ft\.?|feat\.?|prod\.?)[^)]*\)/gi, ' ')
    .replace(/\[[^\]]*(official|video|audio|lyric|lyrical|full|song|4k|hd|mv|remaster|visualizer|music|version|ost|from|ft\.?|feat\.?|prod\.?)[^\]]*\]/gi, ' ');

  // YouTube titles often use "Song Title | Movie | Artist | Label" or "Artist - Song Title"
  const pipeParts = withoutBrackets
    .split('|')
    .map((p) => p.trim())
    .filter(Boolean);
  let main = pipeParts[0] ?? withoutBrackets;
  let altArtist = '';

  // Try to grab a singer/artist hint from pipe segments if present
  if (pipeParts.length > 1) {
    for (const part of pipeParts.slice(1)) {
      if (/\b(t-series|sony|zee|yrf|saregama|tips|vevo|records|4k|hd|full|official|video|audio|lyrics|lyrical|song|movie|film|music)\b/i.test(part)) {
        continue;
      }
      if (part.length >= 3 && part.length <= 42) {
        altArtist = part.replace(/\b(ft\.?|feat\.?)\b.*/i, '').trim();
        break;
      }
    }
  }

  // Handle "Song - Movie" or "Artist - Song"
  const dashParts = main
    .split(/\s+[-–—]\s+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (dashParts.length >= 2) {
    // Usually "Song - Movie" on Bollywood, or "Artist - Song" on English
    const first = dashParts[0];
    const second = dashParts[1];
    main = first;
    if (!altArtist && second.length <= 36) altArtist = second;
  }

  const cleaned = main
    .replace(/\b(official|music|video|audio|lyric|lyrical|full song|full video|4k|8k|hd|mv|remastered|visualizer|hd video|song|lyrics|new song)\b/gi, ' ')
    .replace(/["'“”`]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    title: cleaned || rawTitle.replace(/[|]/g, ' ').trim(),
    altArtist,
  };
}

function cleanArtistForLyrics(rawArtist: string): string {
  return rawArtist
    .replace(/\s*-\s*topic$/i, '')
    .replace(/\b(official|vevo|music|india|records|entertainment|films|productions|studio|studios|channel|t-series|sony music|zee music|yrf|saregama|tips)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

interface LrcLibRecord {
  id?: number;
  trackName?: string;
  artistName?: string;
  duration?: number;
  syncedLyrics?: string;
  plainLyrics?: string;
}

function pickBestLrcMatch(records: LrcLibRecord[], cleanTitle: string, expectedSec?: number): string | null {
  if (!Array.isArray(records) || records.length === 0) return null;
  const target = cleanTitle.toLowerCase();
  const scored = records
    .map((rec) => {
      const synced = rec.syncedLyrics?.trim() ?? '';
      const plain = rec.plainLyrics?.trim() ?? '';
      if (!synced && !plain) return null;
      let score = synced ? 50 : 15;
      const rn = (rec.trackName ?? '').toLowerCase();
      if (rn === target) score += 40;
      else if (rn.includes(target) || target.includes(rn)) score += 22;
      if (expectedSec && rec.duration && expectedSec > 30) {
        const diff = Math.abs(rec.duration - expectedSec);
        if (diff <= 8) score += 20;
        else if (diff <= 25) score += 10;
        else if (diff > 90) score -= 18;
      }
      return { text: synced || plain, score };
    })
    .filter((x): x is { text: string; score: number } => x !== null)
    .sort((a, b) => b.score - a.score);
  return scored[0]?.text ?? null;
}

async function fetchWithTimeout(url: string, timeoutMs = 6000): Promise<Response> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    globalThis.clearTimeout(timer);
  }
}

export async function fetchLyrics(song: MusicSong): Promise<string | null> {
  const { title: cleanTitle, altArtist } = cleanTitleForLyrics(song.title);
  const cleanArtist = cleanArtistForLyrics(song.artist) || altArtist;

  // Build focused query list (never hang waiting for one dead query)
  const searchQueries = Array.from(
    new Set(
      [
        `${cleanTitle} ${altArtist}`.trim(),
        `${cleanTitle} ${cleanArtist}`.trim(),
        cleanTitle,
      ].filter((q) => q.length >= 2)
    )
  ).slice(0, 3);

  // 1) Try exact LRCLIB lookup & fuzzy search in parallel for instant response
  const tasks: Array<Promise<string | null>> = [];

  if (cleanTitle && cleanArtist) {
    tasks.push(
      (async () => {
        try {
          const params = new URLSearchParams({
            track_name: cleanTitle,
            artist_name: cleanArtist,
          });
          if (song.durationSeconds) params.set('duration', String(song.durationSeconds));
          const res = await fetchWithTimeout(`https://lrclib.net/api/get?${params.toString()}`, 5500);
          if (!res.ok) return null;
          const data = (await res.json()) as LrcLibRecord;
          return data.syncedLyrics?.trim() || data.plainLyrics?.trim() || null;
        } catch {
          return null;
        }
      })()
    );
  }

  for (const q of searchQueries) {
    tasks.push(
      (async () => {
        try {
          const res = await fetchWithTimeout(
            `https://lrclib.net/api/search?q=${encodeURIComponent(q)}`,
            6000
          );
          if (!res.ok) return null;
          const list = (await res.json()) as LrcLibRecord[];
          return pickBestLrcMatch(list, cleanTitle, song.durationSeconds);
        } catch {
          return null;
        }
      })()
    );
  }

  // Prefer synced LRC if any parallel lookup returns one
  const results = await Promise.allSettled(tasks);
  let plainFallback: string | null = null;
  for (const r of results) {
    if (r.status === 'fulfilled' && r.value) {
      if (/\[\d+:\d{1,2}[.:]\d{1,3}\]/.test(r.value)) {
        return r.value;
      }
      if (!plainFallback) plainFallback = r.value;
    }
  }
  if (plainFallback) return plainFallback;

  // 2) Secondary fallback: lyrics.ovh (with short timeout)
  const ovhArtist = altArtist || cleanArtist;
  if (cleanTitle && ovhArtist) {
    try {
      const res = await fetchWithTimeout(
        `https://api.lyrics.ovh/v1/${encodeURIComponent(ovhArtist)}/${encodeURIComponent(cleanTitle)}`,
        5000
      );
      if (res.ok) {
        const data = (await res.json()) as { lyrics?: string };
        const txt = data.lyrics?.trim();
        if (txt) return txt;
      }
    } catch {
      // ignore
    }
  }

  return null;
}

export function parseLyrics(raw: string): LyricLine[] {
  const pattern = /^\[(\d+):(\d{1,2})(?:[.:](\d{1,3}))?\]\s*(.*)$/;
  const lines: LyricLine[] = [];
  for (const rawLine of raw.split('\n')) {
    const trimmed = rawLine.trim();
    const match = trimmed.match(pattern);
    if (match) {
      const min = parseInt(match[1], 10) || 0;
      const sec = parseInt(match[2], 10) || 0;
      const frac = (match[3] ?? '0').padEnd(3, '0').slice(0, 3);
      const ms = parseInt(frac, 10) || 0;
      lines.push({
        timeMs: min * 60000 + sec * 1000 + ms,
        text: (match[4] ?? '').trim(),
      });
    } else if (trimmed.length > 0) {
      lines.push({ timeMs: null, text: trimmed });
    }
  }
  return lines;
}

export const FALLBACK_SONGS: MusicSong[] = [
  {
    id: 'local_1',
    title: 'Midnight Echoes',
    artist: 'OXMI Collective',
    album: 'Neon Horizons',
    durationSeconds: 198,
  },
  {
    id: 'local_2',
    title: 'Starlight Drive',
    artist: 'Aarav Sen',
    album: 'City Lights',
    durationSeconds: 214,
  },
  {
    id: 'local_3',
    title: 'Electric Blue',
    artist: 'Maya Verma',
    album: 'After Hours',
    durationSeconds: 185,
  },
  {
    id: 'local_4',
    title: 'Velvet Rain',
    artist: 'Rohan Nair',
    album: 'Monsoon Tapes',
    durationSeconds: 232,
  },
  {
    id: 'local_5',
    title: 'Static Dreams',
    artist: 'Nadia Khan',
    album: 'Parallel Waves',
    durationSeconds: 204,
  },
];
