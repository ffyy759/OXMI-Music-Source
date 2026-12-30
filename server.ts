import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ytSearch from 'yt-search';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

interface VideoCandidate {
  videoId: string;
  title: string;
  durationSeconds?: number;
}

interface ResolvedVideo extends VideoCandidate {
  source: 'youtube';
  candidates: VideoCandidate[];
}

const resolveCache = new Map<string, ResolvedVideo>();
const MAX_CACHE = 400;

const EDITION_KEYWORDS = [
  'remix',
  'unplugged',
  'lofi',
  'lo fi',
  'reprise',
  'sad',
  'female',
  'male',
  'slowed',
  'reverb',
  'acoustic',
  'live',
  'instrumental',
  'karaoke',
  'cover',
  'extended',
  'mashup',
  '8d',
  'sped up',
  'radio edit',
  'film version',
  'title track',
  'version',
  'club mix',
  'dance mix',
  'dj',
  'duet',
  'symphony',
];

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
  'original',
  'motion',
  'picture',
  'soundtrack',
  'single',
  'deluxe',
  'edition',
  'remastered',
]);

function setCache(key: string, value: ResolvedVideo) {
  if (resolveCache.size >= MAX_CACHE) {
    const oldest = resolveCache.keys().next().value;
    if (oldest) resolveCache.delete(oldest);
  }
  resolveCache.set(key, value);
}

function normalize(str: string): string {
  return str
    .toLowerCase()
    .replace(/['"`’‘“”]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTitleParts(rawTitle: string): {
  coreTitle: string;
  movieHint: string;
  editionHint: string;
} {
  let movieHint = '';
  const fromMatch = rawTitle.match(/[\(\[]\s*from\s+["'“”]?([^"'“”\)\]]+)["'“”]?\s*[\)\]]/i);
  if (fromMatch?.[1]) {
    movieHint = normalize(fromMatch[1]);
  }

  const parenParts: string[] = [];
  const coreRaw = rawTitle.replace(/[\(\[]([^\)\]]+)[\)\]]/g, (_m, inner: string) => {
    if (!/^\s*from\s+/i.test(inner)) parenParts.push(inner);
    return ' ';
  });

  const coreTitle = normalize(coreRaw.replace(/\s*-\s*(from|single|remastered|official).*$/i, ''));
  const editionRaw = normalize(parenParts.join(' '));
  const editionFlags = EDITION_KEYWORDS.filter((kw) => editionRaw.includes(kw));

  return {
    coreTitle: coreTitle || normalize(rawTitle),
    movieHint,
    editionHint: editionFlags.join(' '),
  };
}

function splitArtists(rawArtist: string): string[] {
  return rawArtist
    .split(/,|&|\/|\bfeat\.?\b|\bfeaturing\b|\bft\.?\b|\bx\b/i)
    .map((part) => normalize(part))
    .filter((part) => part.length >= 2 && !STOP_WORDS.has(part));
}

function extractAlbumHint(rawAlbum?: string): string {
  if (!rawAlbum) return '';
  const cleaned = rawAlbum
    .replace(/\(.*?\)|\[.*?\]/g, ' ')
    .replace(/\b(single|ep|original motion picture soundtrack|deluxe|edition|essentials|hits|collection)\b/gi, ' ');
  return normalize(cleaned);
}

function tokenize(str: string): string[] {
  return normalize(str)
    .split(' ')
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function scoreVideo(
  videoTitle: string,
  channelName: string,
  rawTitle: string,
  rawArtist: string,
  rawAlbum?: string,
  seconds?: number,
  expectedDuration?: number
): number {
  const { coreTitle, movieHint, editionHint } = extractTitleParts(rawTitle);
  const albumHint = extractAlbumHint(rawAlbum);
  const contextHint = movieHint || (albumHint && albumHint !== coreTitle ? albumHint : '');
  const artists = splitArtists(rawArtist);

  const vt = normalize(videoTitle);
  const cn = normalize(channelName);
  const combined = `${vt} ${cn}`;

  const rawVtLower = videoTitle.toLowerCase();
  const titleWords = tokenize(coreTitle);

  let score = 0;

  // 1) Core title match (most important signal)
  if (coreTitle && vt.includes(coreTitle)) {
    score += 55;
  } else if (titleWords.length > 0) {
    const matched = titleWords.filter((w) => vt.includes(w)).length;
    const ratio = matched / titleWords.length;
    if (matched === 0) return -100; // Must share at least one core title word
    score += Math.round(ratio * 42);
    if (ratio < 0.6) score -= 28;
  } else if (coreTitle) {
    return -100;
  }

  // 2) Artist match (properly split before normalization!)
  if (artists.length > 0) {
    let artistHits = 0;
    let matchedPrimary = false;
    artists.slice(0, 4).forEach((artist, idx) => {
      const fullHit = combined.includes(artist);
      const tokens = tokenize(artist);
      const lastNameHit =
        !fullHit && tokens.length >= 2 && tokens.every((tk) => combined.includes(tk));
      const partialHit =
        !fullHit &&
        !lastNameHit &&
        tokens.length >= 1 &&
        tokens[0].length >= 4 &&
        combined.includes(tokens[0]);

      if (fullHit || lastNameHit) {
        artistHits += 1;
        if (idx === 0) matchedPrimary = true;
      } else if (partialHit) {
        artistHits += 0.5;
      }
    });
    if (artistHits > 0) {
      score += Math.min(30, Math.round(artistHits * 15) + (matchedPrimary ? 6 : 0));
    } else {
      score -= 22;
    }
  }

  // 3) Movie / Album context match (helps disambiguate identical song titles)
  if (contextHint && contextHint.length >= 3) {
    const hintTokens = tokenize(contextHint);
    if (vt.includes(contextHint)) {
      score += 14;
    } else if (hintTokens.length > 0 && hintTokens.every((t) => vt.includes(t))) {
      score += 10;
    }
  }

  // 4) Prefer clean audio / lyric / topic uploads over random videos
  if (rawVtLower.includes('official audio') || rawVtLower.includes('full audio')) score += 16;
  else if (rawVtLower.includes('official lyric') || rawVtLower.includes('lyrical')) score += 12;
  else if (cn.endsWith('topic')) score += 14;
  else if (rawVtLower.includes('official')) score += 8;
  else if (rawVtLower.includes('audio')) score += 6;
  else if (rawVtLower.includes('lyrics') || rawVtLower.includes('lyric')) score += 5;

  // 5) Penalize unwanted alternate versions unless requested by the track itself
  const requested = `${normalize(rawTitle)} ${editionHint}`;
  const penaltyKeywords: Array<[string, number]> = [
    ['jukebox', 70],
    ['full album', 70],
    ['nonstop', 65],
    ['non stop', 65],
    ['mashup', 45],
    ['reaction', 60],
    ['status', 55],
    ['ringtone', 60],
    ['trailer', 55],
    ['teaser', 55],
    ['promo', 40],
    ['shorts', 50],
    ['karaoke', 45],
    ['instrumental', 40],
    ['cover', 32],
    ['slowed', 38],
    ['reverb', 35],
    ['sped up', 35],
    ['nightcore', 45],
    ['8d', 45],
    ['remix', 28],
    ['lofi', 26],
    ['lo fi', 26],
    ['unplugged', 22],
    ['acoustic', 22],
    ['live', 22],
    ['1 hour', 65],
    ['one hour', 65],
    ['loop', 45],
    ['dance cover', 50],
    ['tutorial', 55],
    ['piano', 30],
    ['guitar', 26],
  ];
  for (const [kw, pen] of penaltyKeywords) {
    if (vt.includes(kw) && !requested.includes(kw)) {
      score -= pen;
    }
  }

  // 6) Duration accuracy check
  if (seconds && seconds > 0) {
    if (seconds < 50) score -= 55;
    if (seconds > 720) score -= 60;
    if (expectedDuration && expectedDuration > 30) {
      const diff = Math.abs(seconds - expectedDuration);
      if (diff <= 8) score += 22;
      else if (diff <= 20) score += 14;
      else if (diff <= 40) score += 5;
      else if (diff <= 75) score -= 8;
      else score -= 28;
    }
  }

  return score;
}

function buildSearchQueries(rawTitle: string, rawArtist: string, rawAlbum?: string): string[] {
  const { coreTitle, movieHint, editionHint } = extractTitleParts(rawTitle);
  const albumHint = extractAlbumHint(rawAlbum);
  const artists = splitArtists(rawArtist).slice(0, 2).join(' ');
  const context = movieHint || (albumHint && albumHint !== coreTitle ? albumHint : '');

  const q1Parts = [coreTitle, editionHint, artists, context, 'official audio'].filter(Boolean);
  const q1 = q1Parts.join(' ').replace(/\s+/g, ' ').trim();

  const q2Parts = [rawTitle.replace(/["'“”]/g, ''), artists.split(' ')[0] ?? '', 'song'].filter(
    Boolean
  );
  const q2 = q2Parts.join(' ').replace(/\s+/g, ' ').trim();

  return q1.toLowerCase() === q2.toLowerCase() ? [q1] : [q1, q2];
}

function pickBestCandidates(
  items: Array<{ videoId: string; title: string; author: string; seconds?: number }>,
  rawTitle: string,
  rawArtist: string,
  rawAlbum?: string,
  expectedDuration?: number
): ResolvedVideo | null {
  const seen = new Set<string>();
  const scored: Array<VideoCandidate & { score: number }> = [];

  for (const item of items) {
    if (!item.videoId || seen.has(item.videoId)) continue;
    seen.add(item.videoId);
    const s = scoreVideo(
      item.title,
      item.author,
      rawTitle,
      rawArtist,
      rawAlbum,
      item.seconds,
      expectedDuration
    );
    if (s >= 22) {
      scored.push({
        videoId: item.videoId,
        title: item.title,
        durationSeconds: item.seconds,
        score: s,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  if (scored.length === 0) return null;

  const candidates: VideoCandidate[] = scored.slice(0, 4).map(({ videoId, title, durationSeconds }) => ({
    videoId,
    title,
    durationSeconds,
  }));

  return {
    source: 'youtube',
    videoId: candidates[0].videoId,
    title: candidates[0].title,
    durationSeconds: candidates[0].durationSeconds,
    candidates,
  };
}

async function resolveViaYouTubeApi(
  title: string,
  artist: string,
  album?: string,
  expectedDuration?: number
): Promise<ResolvedVideo | null> {
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  if (!apiKey) return null;

  const [primaryQuery] = buildSearchQueries(title, artist, album);
  const url = new URL('https://www.googleapis.com/youtube/v3/search');
  url.searchParams.set('part', 'snippet');
  url.searchParams.set('q', primaryQuery);
  url.searchParams.set('type', 'video');
  url.searchParams.set('videoEmbeddable', 'true');
  url.searchParams.set('videoCategoryId', '10');
  url.searchParams.set('maxResults', '10');
  url.searchParams.set('key', apiKey);

  const res = await fetch(url.toString());
  if (!res.ok) return null;
  const data = (await res.json()) as {
    items?: Array<{
      id?: { videoId?: string };
      snippet?: { title?: string; channelTitle?: string };
    }>;
  };
  const items = (data.items ?? [])
    .filter((it) => Boolean(it.id?.videoId))
    .map((it) => ({
      videoId: it.id!.videoId!,
      title: it.snippet?.title ?? '',
      author: it.snippet?.channelTitle ?? '',
    }));

  return pickBestCandidates(items, title, artist, album, expectedDuration);
}

async function resolveViaYtSearch(
  title: string,
  artist: string,
  album?: string,
  expectedDuration?: number
): Promise<ResolvedVideo | null> {
  const queries = buildSearchQueries(title, artist, album);

  for (const query of queries) {
    const result = await ytSearch(query);
    const videos = (result?.videos ?? []).slice(0, 12).map((v) => ({
      videoId: v.videoId ?? '',
      title: v.title ?? '',
      author: v.author?.name ?? '',
      seconds: v.seconds,
    }));
    const best = pickBestCandidates(videos, title, artist, album, expectedDuration);
    if (best) return best;
  }

  return null;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/music/suggest', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
    if (!q) {
      res.json({ suggestions: [] });
      return;
    }
    try {
      const url = `https://suggestqueries-clients6.youtube.com/complete/search?client=youtube&ds=yt&hl=en&gl=IN&q=${encodeURIComponent(q)}`;
      const upstream = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        },
      });
      if (!upstream.ok) {
        res.json({ suggestions: [] });
        return;
      }
      const raw = await upstream.text();
      // YouTube returns JSONP: window.google.ac.h([query, [[suggestion, ...], ...]])
      const start = raw.indexOf('(');
      const end = raw.lastIndexOf(')');
      if (start < 0 || end <= start) {
        res.json({ suggestions: [] });
        return;
      }
      const parsed = JSON.parse(raw.slice(start + 1, end)) as [string, Array<[string, ...unknown[]]>];
      const list = Array.isArray(parsed?.[1])
        ? parsed[1]
            .map((entry) => (Array.isArray(entry) ? String(entry[0] ?? '').trim() : ''))
            .filter(Boolean)
            .slice(0, 8)
        : [];
      res.json({ suggestions: list });
    } catch {
      res.json({ suggestions: [] });
    }
  });

  app.get('/api/music/search', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 140) : '';
    const limitRaw = typeof req.query.limit === 'string' ? Number(req.query.limit) : 18;
    const maxItems = Math.min(25, Math.max(4, Number.isFinite(limitRaw) ? limitRaw : 18));
    if (!q) {
      res.json({ songs: [] });
      return;
    }
    try {
      const result = await ytSearch(q);
      const songs = (result?.videos ?? [])
        .filter((v) => {
          if (!v.videoId || !v.title) return false;
          // Keep realistic music tracks (skip < 35s shorts and > 25m full movies/jukeboxes)
          if (typeof v.seconds === 'number' && v.seconds > 0 && (v.seconds < 35 || v.seconds > 1500)) {
            return false;
          }
          return true;
        })
        .slice(0, maxItems)
        .map((v) => ({
          id: `yt_${v.videoId}`,
          youtubeVideoId: v.videoId,
          title: v.title,
          artist: (v.author?.name ?? 'YouTube Music').replace(/\s*-\s*Topic$/i, '').trim(),
          durationSeconds: typeof v.seconds === 'number' && v.seconds > 0 ? v.seconds : undefined,
          thumbnailUrl: `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`,
        }));
      res.json({ songs });
    } catch {
      res.status(502).json({ songs: [] });
    }
  });

  app.get('/api/music/home', async (_req, res) => {
    const shelves: Array<{ title: string; query: string }> = [
      { title: 'Trending on YouTube', query: 'trending hindi songs official music video' },
      { title: 'Arijit Singh Hits', query: 'Arijit Singh latest songs official' },
      { title: 'Late Night Vibes', query: 'The Weeknd official music video' },
      { title: 'Global Hits', query: 'Dua Lipa official music video' },
      { title: 'Chill & Lo-Fi', query: 'hindi lofi songs chill' },
    ];
    try {
      const settled = await Promise.allSettled(
        shelves.map(async (shelf) => {
          const result = await ytSearch(shelf.query);
          const songs = (result?.videos ?? [])
            .filter((v) => v.videoId && v.title && (!v.seconds || (v.seconds >= 60 && v.seconds <= 900)))
            .slice(0, 10)
            .map((v) => ({
              id: `yt_${v.videoId}`,
              youtubeVideoId: v.videoId,
              title: v.title,
              artist: (v.author?.name ?? 'YouTube Music').replace(/\s*-\s*Topic$/i, '').trim(),
              durationSeconds: typeof v.seconds === 'number' && v.seconds > 0 ? v.seconds : undefined,
              thumbnailUrl: `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`,
            }));
          return { title: shelf.title, songs };
        })
      );
      const sections = settled
        .filter((s): s is PromiseFulfilledResult<{ title: string; songs: unknown[] }> => s.status === 'fulfilled' && s.value.songs.length > 0)
        .map((s) => s.value);
      res.json({ sections });
    } catch {
      res.json({ sections: [] });
    }
  });

  app.get('/api/music/resolve', async (req, res) => {
    const title = typeof req.query.title === 'string' ? req.query.title.trim().slice(0, 140) : '';
    const artist = typeof req.query.artist === 'string' ? req.query.artist.trim().slice(0, 160) : '';
    const album = typeof req.query.album === 'string' ? req.query.album.trim().slice(0, 140) : '';
    const durationRaw = typeof req.query.duration === 'string' ? Number(req.query.duration) : 0;
    const expectedDuration = Number.isFinite(durationRaw) && durationRaw > 0 ? durationRaw : undefined;

    if (!title) {
      res.status(400).json({ error: 'Missing title parameter' });
      return;
    }

    const parts = extractTitleParts(title);
    const cacheKey = `${parts.coreTitle}|${parts.editionHint}|${parts.movieHint}|${splitArtists(artist).slice(0, 2).join(',')}`;
    const cached = resolveCache.get(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    try {
      const apiMatch = await resolveViaYouTubeApi(title, artist, album, expectedDuration);
      if (apiMatch) {
        setCache(cacheKey, apiMatch);
        res.json(apiMatch);
        return;
      }

      const ytMatch = await resolveViaYtSearch(title, artist, album, expectedDuration);
      if (ytMatch) {
        setCache(cacheKey, ytMatch);
        res.json(ytMatch);
        return;
      }

      res.status(404).json({ error: 'No matching full track found' });
    } catch {
      res.status(502).json({ error: 'Unable to resolve full track right now' });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, host: '0.0.0.0', port: PORT, allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`OXMI CHAT server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
