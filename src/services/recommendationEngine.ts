import type { MusicSong } from '../types/models';

export type SongTasteInput = Pick<MusicSong, 'id' | 'title' | 'artist'> & { album?: string };

export const TASTE_PROFILE_STORAGE_KEY = 'oxmi_taste_profile_v1';

export type TasteAction =
  | 'complete'
  | 'replay'
  | 'like'
  | 'unlike'
  | 'download'
  | 'playlist_add'
  | 'play_long'
  | 'skip_fast'
  | 'not_interested';

export type TimeBucket = 'morning' | 'afternoon' | 'evening' | 'night';

export interface ArtistAffinity {
  name: string;
  score: number;
  plays: number;
  skips: number;
  likes: number;
  lastAt: number;
}

export interface TagAffinity {
  tag: string;
  score: number;
  plays: number;
  skips: number;
  lastAt: number;
}

export interface SongAffinity {
  songId: string;
  title: string;
  artist: string;
  score: number;
  plays: number;
  skips: number;
  lastAt: number;
  dismissed?: boolean;
}

export interface TasteHistoryEntry {
  songId: string;
  title: string;
  artist: string;
  action: TasteAction;
  delta: number;
  bucket: TimeBucket;
  ts: number;
}

export interface TasteProfile {
  version: 1;
  updatedAt: number;
  artists: Record<string, ArtistAffinity>;
  tags: Record<string, TagAffinity>;
  songs: Record<string, SongAffinity>;
  timeBuckets: Record<TimeBucket, Record<string, number>>;
  history: TasteHistoryEntry[];
}

export interface RankedRecommendation {
  song: MusicSong;
  score: number;
  reason: string;
}

export interface TasteSummary {
  topArtists: Array<{ name: string; score: number; plays: number; likes: number }>;
  topTags: Array<{ tag: string; score: number; plays: number }>;
  avoidedArtists: Array<{ name: string; score: number; skips: number }>;
  currentBucket: TimeBucket;
  currentBucketLabel: string;
  totalInteractions: number;
  totalPlays: number;
  totalSkips: number;
  totalLikes: number;
  dismissedCount: number;
}

const ACTION_WEIGHTS: Record<TasteAction, number> = {
  like: 6,
  complete: 5,
  replay: 5,
  download: 5,
  playlist_add: 4,
  play_long: 3,
  unlike: -3,
  skip_fast: -4,
  not_interested: -12,
};

const MAX_HISTORY = 120;
const DAY_MS = 24 * 60 * 60 * 1000;
const HALF_LIFE_DAYS = 21;

const RECORD_LABEL_PATTERNS = [
  't-series',
  'tseries',
  'zee music',
  'sony music',
  'saregama',
  'yrf',
  'yash raj',
  'tips official',
  'tips music',
  'venus',
  'shemaroo',
  'speed records',
  'desi music factory',
  'dmf',
  'white hill',
  'geet mp3',
  'saga music',
  'jjust music',
  'panorama music',
  'eros now',
  'times music',
  'aditya music',
  'think music',
  'lahari music',
  'junglee music',
  'vevo',
  'official channel',
  'music label',
  'records',
  'entertainment',
  'studios',
  'films',
  'pictures',
  'production',
  'productions',
  'audio',
  'jukebox',
  'topic',
  'network',
  'company',
];

const TAG_RULES: Array<{ tag: string; keywords: string[] }> = [
  { tag: 'romantic', keywords: ['love', 'romantic', 'pyar', 'pyaar', 'ishq', 'mohabbat', 'dil', 'jaan', 'tera', 'tum', 'sanam', 'yaara', 'tere', 'humsafar', 'heeriye', 'kesariya', 'raataan', 'tum hi ho'] },
  { tag: 'sad', keywords: ['sad', 'dard', 'tanhai', 'bewafa', 'judai', 'alvida', 'broken', 'heartbreak', 'cry', 'tears', 'alone', 'khamoshi', 'yaad', 'aansu', 'channa', 'agar tum saath'] },
  { tag: 'lofi', keywords: ['lofi', 'lo-fi', 'slowed', 'reverb', 'chillhop', 'study', 'aesthetic', 'late night', 'midnight', 'rain'] },
  { tag: 'chill', keywords: ['chill', 'calm', 'relax', 'peace', 'soft', 'soothing', 'breeze', 'unplugged', 'acoustic'] },
  { tag: 'party', keywords: ['party', 'club', 'dj', 'bass', 'dance', 'banger', 'nach', 'bhangra', 'edm', 'remix', 'mashup', 'groove'] },
  { tag: 'workout', keywords: ['gym', 'workout', 'beast', 'motivation', 'running', 'power', 'energy', 'hype', 'pump', 'phonk'] },
  { tag: 'punjabi', keywords: ['punjabi', 'sidhu', 'karan aujla', 'diljit', 'ap dhillon', 'shubh', 'jatt', 'pind', 'sardaar', 'chitta', 'patiala', 'amrinder', 'b praak', 'hardy sandhu', 'guru randhawa'] },
  { tag: 'hindi', keywords: ['hindi', 'bollywood', 'arijit', 'jubin', 'shreya', 'atif', 'sonu', 'kk', 'pritam', 'a.r. rahman', 'ar rahman', 'vishal', 'darshan', 'armaan', 'neha kakkar', 'anuv jain', 'amit trivedi'] },
  { tag: 'english', keywords: ['english', 'pop', 'billboard', 'weeknd', 'taylor', 'drake', 'ed sheeran', 'justin', 'dualipa', 'dua lipa', 'coldplay', 'bruno', 'ariana', 'billie', 'eminem', 'post malone'] },
  { tag: 'rap', keywords: ['rap', 'hip hop', 'hip-hop', 'drill', 'trap', 'bars', 'freestyle', 'cypher', 'krsna', 'raftaar', 'divine', 'mc stan', 'emiway', 'badshah', 'honey singh', 'seedhe maut'] },
  { tag: 'devotional', keywords: ['bhajan', 'aarti', 'mantra', 'chalisa', 'shiva', 'shiv', 'krishna', 'ram', 'hanuman', 'ganesh', 'sufi', 'qawwali', 'nasheed', 'gospel', 'worship'] },
  { tag: 'retro', keywords: ['90s', '80s', 'retro', 'classic', 'old is gold', 'evergreen', 'kishore', 'lata', 'rafi', 'kumar sanu', 'udit narayan', 'alka yagnik', 'jagjit'] },
  { tag: 'indie', keywords: ['indie', 'folk', 'singer-songwriter', 'original', 'coke studio', 'npr', 'live session', 'unplugged'] },
];

const BUCKET_LABELS: Record<TimeBucket, string> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  evening: 'Evening',
  night: 'Late Night',
};

const BUCKET_DEFAULT_TAGS: Record<TimeBucket, string[]> = {
  morning: ['chill', 'devotional', 'acoustic', 'hindi'],
  afternoon: ['hindi', 'punjabi', 'english', 'indie'],
  evening: ['romantic', 'party', 'punjabi', 'chill'],
  night: ['lofi', 'romantic', 'sad', 'chill'],
};

const FALLBACK_QUERIES: Record<TimeBucket, string[]> = {
  morning: ['morning acoustic chill hindi songs', 'feel good morning indie songs', 'soothing unplugged songs'],
  afternoon: ['trending bollywood hits 2025', 'top punjabi songs mix', 'popular chill pop songs'],
  evening: ['evening drive romantic hindi songs', 'best punjabi vibe songs', 'latest hit songs playlist'],
  night: ['late night lofi hindi songs', 'soft romantic songs night vibe', 'slowed reverb chill songs'],
};

export function createEmptyTasteProfile(): TasteProfile {
  return {
    version: 1,
    updatedAt: Date.now(),
    artists: {},
    tags: {},
    songs: {},
    timeBuckets: {
      morning: {},
      afternoon: {},
      evening: {},
      night: {},
    },
    history: [],
  };
}

export function getTimeBucket(date: Date = new Date()): TimeBucket {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 22) return 'evening';
  return 'night';
}

export function getTimeBucketLabel(bucket: TimeBucket): string {
  return BUCKET_LABELS[bucket];
}

function normalizeKey(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isRecordLabelChannel(rawArtist: string): boolean {
  const clean = normalizeKey(rawArtist);
  if (!clean || clean.length < 2) return true;
  if (clean === 'unknown' || clean === 'unknown artist' || clean === 'various artists') return true;
  const compact = clean.replace(/\s+/g, '');
  return RECORD_LABEL_PATTERNS.some((pat) => {
    const normPat = normalizeKey(pat);
    const compactPat = normPat.replace(/\s+/g, '');
    return clean === normPat || clean.includes(normPat) || compact === compactPat || compact.includes(compactPat);
  });
}

export function extractPrimaryArtists(song: Pick<MusicSong, 'title' | 'artist'> & { album?: string }): string[] {
  const candidates: string[] = [];
  const rawArtist = String(song.artist || '').trim();

  if (rawArtist) {
    const parts = rawArtist
      .split(/\s*(?:,|&|\/|\bx\b|\bft\.?\b|\bfeat\.?\b|\bfeaturing\b|\bwith\b|\|)\s*/i)
      .map((p) => p.replace(/\s*-\s*topic$/i, '').trim())
      .filter((p) => p.length >= 2 && p.length <= 42);
    for (const part of parts) {
      if (!isRecordLabelChannel(part)) {
        candidates.push(part);
      }
    }
  }

  // When YouTube puts the label in `artist`, try extracting singer after `|` or `-` in title.
  if (candidates.length === 0 && song.title) {
    const segments = song.title.split(/\s*\|\s*/);
    for (let i = 1; i < segments.length; i++) {
      const seg = segments[i]
        .replace(/\(.*?\)|\[.*?\]/g, '')
        .replace(/official\s*(video|audio|music\s*video|lyric)/gi, '')
        .trim();
      const subParts = seg
        .split(/\s*(?:,|&|\bft\.?\b|\bfeat\.?\b)\s*/i)
        .map((p) => p.trim())
        .filter((p) => p.length >= 2 && p.length <= 36 && !/\b(full|song|video|audio|4k|hd|new|latest|lyrics|film|movie|album|release|20\d{2})\b/i.test(p));
      for (const sp of subParts) {
        if (!isRecordLabelChannel(sp)) {
          candidates.push(sp);
        }
      }
    }
  }

  const seen = new Set<string>();
  const unique: string[] = [];
  for (const name of candidates) {
    const key = normalizeKey(name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(name);
    if (unique.length >= 3) break;
  }
  return unique;
}

export function inferSongTags(song: Pick<MusicSong, 'title' | 'artist'> & { album?: string }): string[] {
  const haystack = `${song.title || ''} ${song.artist || ''} ${song.album || ''}`.toLowerCase();
  const matched: string[] = [];
  for (const rule of TAG_RULES) {
    if (rule.keywords.some((kw) => haystack.includes(kw))) {
      matched.push(rule.tag);
    }
  }
  if (matched.length === 0) {
    // Infer gentle script/language signal for Devanagari vs Latin titles
    if (/[\u0900-\u097F]/.test(song.title || '')) {
      matched.push('hindi');
    } else if (/\b(official|music|video|song)\b/i.test(haystack)) {
      matched.push('chill');
    }
  }
  return matched.slice(0, 5);
}

export function decayScore(score: number, lastAt: number, now: number = Date.now()): number {
  if (!score || !lastAt || now <= lastAt) return score;
  const elapsedDays = (now - lastAt) / DAY_MS;
  const factor = Math.pow(0.5, elapsedDays / HALF_LIFE_DAYS);
  return score * factor;
}

function clampScore(value: number): number {
  return Math.max(-60, Math.min(80, Number(value.toFixed(2))));
}

function getCanonicalSongKey(song: Pick<MusicSong, 'id' | 'title' | 'artist'>): string {
  const normTitle = normalizeKey(song.title || '');
  const normArtist = normalizeKey(song.artist || '');
  if (normTitle) {
    return `${normTitle}__${normArtist.slice(0, 24)}`;
  }
  return String(song.id || '');
}

function canUseStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function loadTasteProfile(): TasteProfile {
  if (!canUseStorage()) return createEmptyTasteProfile();
  try {
    const raw = window.localStorage.getItem(TASTE_PROFILE_STORAGE_KEY);
    if (!raw) return createEmptyTasteProfile();
    const parsed = JSON.parse(raw);
    return sanitizeTasteProfile(parsed);
  } catch {
    return createEmptyTasteProfile();
  }
}

export function saveTasteProfile(profile: TasteProfile): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(TASTE_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Storage quota exceeded — trim history and retry once
    try {
      const trimmed: TasteProfile = {
        ...profile,
        history: profile.history.slice(0, 40),
      };
      window.localStorage.setItem(TASTE_PROFILE_STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // ignore if still blocked
    }
  }
}

export function sanitizeTasteProfile(raw: unknown): TasteProfile {
  if (!raw || typeof raw !== 'object') return createEmptyTasteProfile();
  const obj = raw as Partial<TasteProfile>;
  const base = createEmptyTasteProfile();
  return {
    version: 1,
    updatedAt: typeof obj.updatedAt === 'number' ? obj.updatedAt : Date.now(),
    artists: obj.artists && typeof obj.artists === 'object' ? obj.artists : base.artists,
    tags: obj.tags && typeof obj.tags === 'object' ? obj.tags : base.tags,
    songs: obj.songs && typeof obj.songs === 'object' ? obj.songs : base.songs,
    timeBuckets: {
      morning: obj.timeBuckets?.morning && typeof obj.timeBuckets.morning === 'object' ? obj.timeBuckets.morning : {},
      afternoon: obj.timeBuckets?.afternoon && typeof obj.timeBuckets.afternoon === 'object' ? obj.timeBuckets.afternoon : {},
      evening: obj.timeBuckets?.evening && typeof obj.timeBuckets.evening === 'object' ? obj.timeBuckets.evening : {},
      night: obj.timeBuckets?.night && typeof obj.timeBuckets.night === 'object' ? obj.timeBuckets.night : {},
    },
    history: Array.isArray(obj.history) ? obj.history.slice(0, MAX_HISTORY) : [],
  };
}

export function recordTasteSignal(
  current: TasteProfile,
  song: SongTasteInput,
  action: TasteAction,
  now: number = Date.now()
): TasteProfile {
  const delta = ACTION_WEIGHTS[action];
  const bucket = getTimeBucket(new Date(now));
  const isPositive = delta > 0;
  const isSkip = action === 'skip_fast' || action === 'not_interested';
  const isPlay = action === 'complete' || action === 'play_long' || action === 'replay';

  const artists = { ...current.artists };
  const tags = { ...current.tags };
  const songs = { ...current.songs };
  const bucketMap = { ...(current.timeBuckets[bucket] || {}) };

  const primaryArtists = extractPrimaryArtists(song);
  for (const name of primaryArtists) {
    const key = normalizeKey(name);
    if (!key) continue;
    const prev = artists[key];
    const baseScore = prev ? decayScore(prev.score, prev.lastAt, now) : 0;
    artists[key] = {
      name: prev?.name || name,
      score: clampScore(baseScore + delta),
      plays: (prev?.plays || 0) + (isPlay ? 1 : 0),
      skips: (prev?.skips || 0) + (isSkip ? 1 : 0),
      likes: Math.max(0, (prev?.likes || 0) + (action === 'like' ? 1 : action === 'unlike' ? -1 : 0)),
      lastAt: now,
    };
  }

  const inferredTags = inferSongTags(song);
  for (const tag of inferredTags) {
    const prev = tags[tag];
    const baseScore = prev ? decayScore(prev.score, prev.lastAt, now) : 0;
    const tagDelta = isPositive ? delta * 0.7 : delta * 0.55;
    tags[tag] = {
      tag,
      score: clampScore(baseScore + tagDelta),
      plays: (prev?.plays || 0) + (isPlay ? 1 : 0),
      skips: (prev?.skips || 0) + (isSkip ? 1 : 0),
      lastAt: now,
    };
    const prevBucketScore = bucketMap[tag] || 0;
    bucketMap[tag] = clampScore(prevBucketScore + (isPositive ? Math.max(1, delta * 0.5) : delta * 0.3));
  }

  const songKey = getCanonicalSongKey(song);
  if (songKey) {
    const prevSong = songs[songKey];
    const baseScore = prevSong ? decayScore(prevSong.score, prevSong.lastAt, now) : 0;
    songs[songKey] = {
      songId: song.id,
      title: song.title,
      artist: song.artist,
      score: clampScore(baseScore + delta),
      plays: (prevSong?.plays || 0) + (isPlay ? 1 : 0),
      skips: (prevSong?.skips || 0) + (isSkip ? 1 : 0),
      lastAt: now,
      dismissed: action === 'not_interested' ? true : prevSong?.dismissed,
    };
  }

  // Cap maps to prevent unbounded growth in localStorage
  const trimmedArtists = trimMapByAbsScore(artists, 80);
  const trimmedSongs = trimMapByRecent(songs, 180);

  const historyEntry: TasteHistoryEntry = {
    songId: song.id,
    title: song.title,
    artist: song.artist,
    action,
    delta,
    bucket,
    ts: now,
  };

  const next: TasteProfile = {
    version: 1,
    updatedAt: now,
    artists: trimmedArtists,
    tags,
    songs: trimmedSongs,
    timeBuckets: {
      ...current.timeBuckets,
      [bucket]: bucketMap,
    },
    history: [historyEntry, ...current.history].slice(0, MAX_HISTORY),
  };

  saveTasteProfile(next);
  return next;
}

function trimMapByAbsScore<T extends { score: number; lastAt: number }>(
  map: Record<string, T>,
  limit: number
): Record<string, T> {
  const entries = Object.entries(map);
  if (entries.length <= limit) return map;
  entries.sort((a, b) => Math.abs(b[1].score) - Math.abs(a[1].score) || b[1].lastAt - a[1].lastAt);
  return Object.fromEntries(entries.slice(0, limit));
}

function trimMapByRecent<T extends { lastAt: number; dismissed?: boolean }>(
  map: Record<string, T>,
  limit: number
): Record<string, T> {
  const entries = Object.entries(map);
  if (entries.length <= limit) return map;
  entries.sort((a, b) => {
    if (a[1].dismissed !== b[1].dismissed) return a[1].dismissed ? -1 : 1;
    return b[1].lastAt - a[1].lastAt;
  });
  return Object.fromEntries(entries.slice(0, limit));
}

export function getTasteSummary(profile: TasteProfile, now: number = Date.now()): TasteSummary {
  const currentBucket = getTimeBucket(new Date(now));

  const artists = Object.values(profile.artists)
    .map((a) => ({
      ...a,
      effScore: decayScore(a.score, a.lastAt, now),
    }));

  const topArtists = artists
    .filter((a) => a.effScore > 0.5)
    .sort((a, b) => b.effScore - a.effScore)
    .slice(0, 6)
    .map((a) => ({
      name: a.name,
      score: Math.round(a.effScore),
      plays: a.plays,
      likes: a.likes,
    }));

  const avoidedArtists = artists
    .filter((a) => a.effScore <= -2 || (a.skips >= 2 && a.effScore < 1))
    .sort((a, b) => a.effScore - b.effScore)
    .slice(0, 5)
    .map((a) => ({
      name: a.name,
      score: Math.round(a.effScore),
      skips: a.skips,
    }));

  const topTags = Object.values(profile.tags)
    .map((t) => ({
      tag: t.tag,
      effScore: decayScore(t.score, t.lastAt, now),
      plays: t.plays,
    }))
    .filter((t) => t.effScore > 0.5)
    .sort((a, b) => b.effScore - a.effScore)
    .slice(0, 6)
    .map((t) => ({
      tag: t.tag,
      score: Math.round(t.effScore),
      plays: t.plays,
    }));

  const totalPlays = profile.history.filter(
    (h) => h.action === 'complete' || h.action === 'play_long' || h.action === 'replay'
  ).length;
  const totalSkips = profile.history.filter(
    (h) => h.action === 'skip_fast' || h.action === 'not_interested'
  ).length;
  const totalLikes = profile.history.filter((h) => h.action === 'like').length;
  const dismissedCount = Object.values(profile.songs).filter((s) => s.dismissed).length;

  return {
    topArtists,
    topTags,
    avoidedArtists,
    currentBucket,
    currentBucketLabel: getTimeBucketLabel(currentBucket),
    totalInteractions: profile.history.length,
    totalPlays,
    totalSkips,
    totalLikes,
    dismissedCount,
  };
}

export function buildRecommendationQueries(
  profile: TasteProfile,
  seedSong?: (Pick<MusicSong, 'title' | 'artist'> & { album?: string }) | null,
  now: number = Date.now()
): string[] {
  const bucket = getTimeBucket(new Date(now));
  const summary = getTasteSummary(profile, now);
  const queries: string[] = [];

  if (seedSong) {
    const seedArtists = extractPrimaryArtists(seedSong);
    const seedTags = inferSongTags(seedSong);
    if (seedArtists[0]) {
      queries.push(`${seedArtists[0]} best songs mix`);
    }
    if (seedTags[0] && seedArtists[0]) {
      queries.push(`${seedArtists[0]} ${seedTags[0]} songs`);
    } else if (seedTags[0]) {
      queries.push(`${seedTags[0]} hit songs mix`);
    }
  }

  if (summary.topArtists[0]) {
    queries.push(`${summary.topArtists[0].name} hit songs`);
  }
  if (summary.topArtists[1]) {
    queries.push(`${summary.topArtists[1].name} romantic chill songs`);
  }

  const bucketScores = profile.timeBuckets[bucket] || {};
  const bestBucketTag = Object.entries(bucketScores)
    .filter(([, score]) => score > 1)
    .sort((a, b) => b[1] - a[1])[0]?.[0];

  if (bestBucketTag) {
    queries.push(`${bestBucketTag} ${summary.topTags[0]?.tag && summary.topTags[0].tag !== bestBucketTag ? summary.topTags[0].tag : ''} songs`.replace(/\s+/g, ' ').trim());
  } else if (summary.topTags[0]) {
    queries.push(`new ${summary.topTags[0].tag} songs playlist`);
  }

  // Blend in time-of-day discovery query so feed stays fresh
  const fallbackBucketTag = BUCKET_DEFAULT_TAGS[bucket][0];
  if (summary.topArtists.length === 0 && summary.topTags.length === 0) {
    queries.push(...FALLBACK_QUERIES[bucket]);
  } else {
    queries.push(`${fallbackBucketTag} trending songs`);
  }

  const unique: string[] = [];
  const seen = new Set<string>();
  for (const q of queries) {
    const key = q.toLowerCase().trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(q);
    if (unique.length >= 4) break;
  }
  return unique;
}

export function scoreAndRankSongs(
  candidates: MusicSong[],
  profile: TasteProfile,
  excludeIds: Set<string> = new Set(),
  now: number = Date.now(),
  maxPerArtist: number = 2
): RankedRecommendation[] {
  const bucket = getTimeBucket(new Date(now));
  const bucketScores = profile.timeBuckets[bucket] || {};
  const hasTasteData = Object.keys(profile.artists).length > 0 || Object.keys(profile.tags).length > 0;

  const scored: RankedRecommendation[] = [];
  const seenTitleKeys = new Set<string>();

  for (const song of candidates) {
    if (!song || !song.id || excludeIds.has(song.id)) continue;

    const songKey = getCanonicalSongKey(song);
    if (seenTitleKeys.has(songKey)) continue;
    seenTitleKeys.add(songKey);

    const songPref = profile.songs[songKey];
    if (songPref?.dismissed) continue;

    const artists = extractPrimaryArtists(song);
    const tags = inferSongTags(song);

    let score = 0;
    let bestArtistReason: { name: string; score: number } | null = null;
    let bestTagReason: { tag: string; score: number } | null = null;
    let stronglyAvoided = false;

    for (const artistName of artists) {
      const a = profile.artists[normalizeKey(artistName)];
      if (!a) continue;
      const eff = decayScore(a.score, a.lastAt, now);
      if (eff <= -8 || (a.skips >= 3 && eff < -3)) {
        stronglyAvoided = true;
      }
      score += eff * 1.4;
      if (eff > 1.5 && (!bestArtistReason || eff > bestArtistReason.score)) {
        bestArtistReason = { name: a.name, score: eff };
      }
    }

    if (stronglyAvoided) continue;

    for (const tag of tags) {
      const t = profile.tags[tag];
      if (t) {
        const eff = decayScore(t.score, t.lastAt, now);
        score += eff * 0.9;
        if (eff > 1.2 && (!bestTagReason || eff > bestTagReason.score)) {
          bestTagReason = { tag, score: eff };
        }
      }
      const bScore = bucketScores[tag] || 0;
      if (bScore > 0) {
        score += bScore * 0.6;
      }
    }

    // Small penalty for very recently played songs so the shelf feels fresh
    if (songPref) {
      const hoursSince = (now - songPref.lastAt) / (60 * 60 * 1000);
      if (songPref.score <= -4) continue;
      if (hoursSince < 4 && songPref.plays > 0) {
        score -= 6;
      } else if (songPref.plays >= 1 && songPref.score > 2) {
        score += 2;
      }
    }

    // Slight gentle preference for non-cover/clean full-length tracks
    const songDur = song.durationSeconds ?? 0;
    if (songDur >= 120 && songDur <= 420) {
      score += 1.2;
    }

    let reason = `Fresh for your ${getTimeBucketLabel(bucket)} vibe`;
    if (bestArtistReason) {
      reason = `Because you like ${bestArtistReason.name}`;
    } else if (bestTagReason) {
      const prettyTag = bestTagReason.tag.charAt(0).toUpperCase() + bestTagReason.tag.slice(1);
      reason = `Matches your ${prettyTag} taste`;
    } else if (!hasTasteData) {
      reason = `Popular ${getTimeBucketLabel(bucket)} pick`;
    }

    scored.push({
      song,
      score: Number(score.toFixed(2)),
      reason,
    });
  }

  scored.sort((a, b) => b.score - a.score);

  // Diversity pass: avoid stacking the exact same artist consecutively
  const diversified: RankedRecommendation[] = [];
  const artistCounts = new Map<string, number>();
  const overflow: RankedRecommendation[] = [];

  for (const item of scored) {
    const primary = normalizeKey(extractPrimaryArtists(item.song)[0] || item.song.artist || '');
    const count = primary ? artistCounts.get(primary) || 0 : 0;
    if (primary && count >= maxPerArtist) {
      overflow.push(item);
      continue;
    }
    if (primary) artistCounts.set(primary, count + 1);
    diversified.push(item);
  }

  return [...diversified, ...overflow];
}

export function exportTasteProfileJson(profile: TasteProfile): string {
  return JSON.stringify(profile, null, 2);
}

export function importTasteProfileJson(raw: string): TasteProfile {
  const parsed = JSON.parse(raw);
  const sanitized = sanitizeTasteProfile(parsed);
  saveTasteProfile(sanitized);
  return sanitized;
}

export function resetTasteProfile(): TasteProfile {
  const empty = createEmptyTasteProfile();
  saveTasteProfile(empty);
  return empty;
}
