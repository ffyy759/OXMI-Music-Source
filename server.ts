import express from 'express';
import fs from 'node:fs/promises';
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

function isLikelyLabelChannel(raw: string): boolean {
  const n = normalize(raw);
  if (!n || n.length < 2) return true;
  const labelPatterns = [
    't series',
    'tseries',
    'zee music',
    'sony music',
    'saregama',
    'yrf',
    'yash raj',
    'tips official',
    'tips music',
    'speed records',
    'white hill',
    'desi melodies',
    'vevo',
    'music company',
    'music india',
    'entertainment',
    'productions',
    'studios',
    'films',
    'records',
    'youtube music',
    'youtube',
    'unknown artist',
    'unknown',
    'various artists',
    'topic',
    'jukebox',
    'panjabi hits',
    'geet mp3',
    'eros now',
    'shemaroo',
    'times music',
    'universal music',
    'warner music',
    'ishtar',
  ];
  return labelPatterns.some((p) => n === p || n.includes(p));
}

function extractTitleParts(rawTitle: string): {
  coreTitle: string;
  movieHint: string;
  editionHint: string;
  extraHints: string;
  titleArtists: string[];
} {
  let movieHint = '';
  const fromMatch = rawTitle.match(/[\(\[]\s*from\s+["'“”]?([^"'“”\)\]]+)["'“”]?\s*[\)\]]/i);
  if (fromMatch?.[1]) {
    movieHint = normalize(fromMatch[1]);
  }

  // Extract featured artists mentioned inside the title (e.g. "Heeriye (feat. Arijit Singh)")
  const titleArtists: string[] = [];
  const featRegex = /\b(?:feat\.?|featuring|ft\.?)\s+([^()\[\]|,-]+)/gi;
  let fm: RegExpExecArray | null;
  while ((fm = featRegex.exec(rawTitle)) !== null) {
    if (fm[1]) {
      for (const a of splitArtists(fm[1])) {
        if (!isLikelyLabelChannel(a) && !titleArtists.includes(a)) titleArtists.push(a);
      }
    }
  }

  // Split YouTube pipe-delimited titles: "Song Name (Full Video) | Movie | Actors | Singer"
  const pipeSegments = rawTitle
    .split(/\s*(?:\||•|\/\/)\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
  const primarySegment = pipeSegments[0] ?? rawTitle;
  const extraHints = normalize(pipeSegments.slice(1).join(' '));

  const parenParts: string[] = [];
  let coreRaw = primarySegment.replace(/[\(\[]([^\)\]]+)[\)\]]/g, (_m, inner: string) => {
    if (!/^\s*from\s+/i.test(inner) && !/^\s*(?:feat|ft|full|official|video|audio|lyric|4k|hd)/i.test(inner)) {
      parenParts.push(inner);
    }
    return ' ';
  });

  // Strip common YouTube noise tags from song titles
  coreRaw = coreRaw
    .replace(/\b(official music video|official lyric video|official lyrics video|official video|official audio|full video song|full audio song|lyrical video|video song|audio song|full video|full audio|full song|lyric video|with lyrics|lyrics|lyrical|4k video|4k|hd|uhd|new song|latest song|hindi song|punjabi song)\b/gi, ' ')
    .replace(/\s*-\s*(from|single|remastered|official|full|lyrical|video|audio).*$/i, ' ');

  const coreTitle = normalize(coreRaw);
  const editionRaw = normalize(parenParts.join(' '));
  const editionFlags = EDITION_KEYWORDS.filter((kw) => editionRaw.includes(kw));

  return {
    coreTitle: coreTitle || normalize(primarySegment) || normalize(rawTitle),
    movieHint,
    editionHint: editionFlags.join(' '),
    extraHints,
    titleArtists,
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
    ['techno', 55],
    ['dubstep', 50],
    ['trance', 45],
    ['phonk', 45],
    ['ambient', 45],
    ['tribute', 55],
    ['made famous', 55],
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

  async function searchSongsViaJioSaavn(query: string, limit: number): Promise<Array<{
    id: string;
    title: string;
    artist: string;
    album?: string;
    durationSeconds?: number;
    thumbnailUrl?: string;
    source: 'jiosaavn';
  }>> {
    try {
      const headers = {
        'User-Agent':
          'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
        Accept: 'application/json',
      };
      const searchUrl = `https://www.jiosaavn.com/api.php?__call=search.getResults&_format=json&_marker=0&api_version=4&ctx=web6dot0&q=${encodeURIComponent(query)}&n=${Math.min(25, Math.max(8, limit))}`;
      const resp = await fetch(searchUrl, { headers });
      if (!resp.ok) return [];
      const data = (await resp.json()) as { results?: SaavnResultItem[] };
      const items = Array.isArray(data?.results) ? data.results : [];
      const out: Array<{
        id: string;
        title: string;
        artist: string;
        album?: string;
        durationSeconds?: number;
        thumbnailUrl?: string;
        source: 'jiosaavn';
      }> = [];
      for (const it of items) {
        const sid = String(it?.id ?? '').trim();
        const enc = it?.more_info?.encrypted_media_url;
        const title = decodeHtmlEntities(String(it?.title ?? ''));
        const dur = Number(it?.more_info?.duration ?? 0) || 0;
        if (!sid || !enc || !title) continue;
        // Skip tiny previews / teasers / huge 25m+ jukeboxes
        if (dur > 0 && (dur < 45 || dur > 1500)) continue;
        const artist = extractSaavnArtist(it) || 'Unknown Artist';
        const album = decodeHtmlEntities(String(it?.more_info?.album ?? '')) || undefined;
        const thumbnailUrl = it?.image
          ? String(it.image).replace(/150x150|50x50/, '500x500')
          : undefined;
        out.push({
          id: `saavn_${sid}`,
          title,
          artist,
          album,
          durationSeconds: dur > 0 ? dur : undefined,
          thumbnailUrl,
          source: 'jiosaavn',
        });
        if (out.length >= limit) break;
      }
      return out;
    } catch {
      return [];
    }
  }

  async function resolveAudioBySaavnId(
    saavnId: string,
    quality?: string
  ): Promise<AudioStreamResult | null> {
    const cleanId = saavnId.replace(/[^a-zA-Z0-9_-]/g, '');
    if (!cleanId) return null;
    const headers = {
      'User-Agent':
        'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
      Accept: 'application/json',
    };
    try {
      const detailsUrl = `https://www.jiosaavn.com/api.php?__call=song.getDetails&pids=${encodeURIComponent(cleanId)}&api_version=4&_format=json&ctx=web6dot0&_marker=0`;
      const detRes = await fetch(detailsUrl, { headers });
      if (!detRes.ok) return null;
      const detJson = (await detRes.json()) as Record<string, SaavnResultItem | SaavnResultItem[]>;
      const rawItem = detJson?.songs && Array.isArray(detJson.songs)
        ? detJson.songs[0]
        : (detJson?.[cleanId] as SaavnResultItem | undefined);
      const item = rawItem && typeof rawItem === 'object' && !Array.isArray(rawItem) ? rawItem : undefined;
      const encUrl = item?.more_info?.encrypted_media_url;
      if (!item || !encUrl) return null;
      const title = decodeHtmlEntities(String(item.title ?? ''));
      const artist = extractSaavnArtist(item);
      const dur = Number(item.more_info?.duration ?? 0) || undefined;
      const thumb = item.image ? String(item.image).replace(/150x150|50x50/, '500x500') : undefined;
      const desiredBitrate = qualityToBitrate(quality);
      const bitrateTryOrder = Array.from(
        new Set(
          desiredBitrate === 320
            ? [320, 160, 96]
            : desiredBitrate === 96
              ? [96, 160]
              : [160, 320, 96]
        )
      );
      return await fetchBestSaavnStream(encUrl, bitrateTryOrder, headers, title, artist, dur, thumb);
    } catch {
      return null;
    }
  }

  async function fetchBestSaavnStream(
    encUrl: string,
    bitrateTryOrder: number[],
    headers: Record<string, string>,
    title: string,
    artist: string,
    durationSeconds?: number,
    thumbnailUrl?: string
  ): Promise<AudioStreamResult | null> {
    const probedUrls = new Set<string>();
    for (const br of bitrateTryOrder) {
      try {
        const authApi = `https://www.jiosaavn.com/api.php?__call=song.generateAuthToken&url=${encodeURIComponent(encUrl)}&bitrate=${br}&api_version=4&_format=json&ctx=web6dot0&_marker=0`;
        const authRes = await fetch(authApi, { headers });
        if (!authRes.ok) continue;
        const authData = (await authRes.json()) as { auth_url?: string };
        if (!authData?.auth_url) continue;

        // Rewrite web.saavncdn.com (403) -> aac.saavncdn.com (200/206 + CORS *) without signed query params
        const cleanBase = authData.auth_url
          .split('?')[0]
          .replace(/^https?:\/\/web\.saavncdn\.com/i, 'https://aac.saavncdn.com');

        // JioSaavn sometimes returns _96.mp4 even when requesting 160/320; try higher bitrate variants first!
        const candidateUrls: Array<{ url: string; br: number }> = [];
        const matchBr = cleanBase.match(/_(96|160|320)(\.mp4|\.m4a)$/i);
        if (matchBr) {
          for (const tryBr of bitrateTryOrder) {
            candidateUrls.push({
              url: cleanBase.replace(/_(96|160|320)(\.mp4|\.m4a)$/i, `_${tryBr}$2`),
              br: tryBr,
            });
          }
        }
        candidateUrls.push({ url: cleanBase, br });

        for (const cu of candidateUrls) {
          if (probedUrls.has(cu.url)) continue;
          probedUrls.add(cu.url);
          const safeUrl = isAllowedAudioProxyUrl(cu.url);
          if (!safeUrl) continue;
          const probe = await fetch(safeUrl.toString(), {
            headers: { Range: 'bytes=0-1024', 'User-Agent': headers['User-Agent'] },
          });
          const ct = (probe.headers.get('content-type') || '').toLowerCase();
          if (
            (probe.status === 200 || probe.status === 206) &&
            (ct.startsWith('audio/') || ct.includes('mp4') || ct.includes('octet-stream'))
          ) {
            return {
              source: 'jiosaavn',
              streamUrl: safeUrl.toString(),
              mimeType: 'audio/mp4',
              bitrate: cu.br,
              title,
              artist,
              durationSeconds,
              thumbnailUrl,
            };
          }
        }
      } catch {
        // try next bitrate
      }
    }
    return null;
  }

  app.get('/api/music/search', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 140) : '';
    const limitRaw = typeof req.query.limit === 'string' ? Number(req.query.limit) : 18;
    const maxItems = Math.min(25, Math.max(4, Number.isFinite(limitRaw) ? limitRaw : 18));
    if (!q) {
      res.json({ songs: [] });
      return;
    }
    try {
      // Query JioSaavn full-length studio catalog AND YouTube in parallel
      const [saavnRes, ytRes] = await Promise.allSettled([
        searchSongsViaJioSaavn(q, Math.min(maxItems, 14)),
        ytSearch(q),
      ]);

      const saavnSongs = saavnRes.status === 'fulfilled' ? saavnRes.value : [];
      const ytSongs =
        ytRes.status === 'fulfilled'
          ? (ytRes.value?.videos ?? [])
              .filter((v) => {
                if (!v.videoId || !v.title) return false;
                if (typeof v.seconds === 'number' && v.seconds > 0 && (v.seconds < 45 || v.seconds > 1500)) {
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
                source: 'youtube' as const,
              }))
          : [];

      // Prioritize JioSaavn full studio songs (guaranteed full duration, real artists, zero Error 150),
      // then append unique YouTube results so covers/remixes/YouTube-only tracks still appear.
      const merged: Array<Record<string, unknown>> = [];
      const seenKeys = new Set<string>();
      const pushUnique = (s: { id: string; title: string; artist: string } & Record<string, unknown>) => {
        const key = `${extractTitleParts(s.title).coreTitle}|${normalize(s.artist).slice(0, 18)}`;
        if (seenKeys.has(s.id) || (key.length > 3 && seenKeys.has(key))) return;
        seenKeys.add(s.id);
        if (key.length > 3) seenKeys.add(key);
        merged.push(s);
      };

      for (const s of saavnSongs) pushUnique(s);
      for (const s of ytSongs) {
        if (merged.length >= maxItems) break;
        pushUnique(s);
      }

      if (merged.length === 0 && saavnRes.status === 'rejected' && ytRes.status === 'rejected') {
        res.status(502).json({ songs: [] });
        return;
      }

      res.json({ songs: merged.slice(0, maxItems) });
    } catch {
      res.status(502).json({ songs: [] });
    }
  });

  app.get('/api/music/home', async (_req, res) => {
    const shelves: Array<{ title: string; query: string }> = [
      { title: 'Trending Hits', query: 'trending hindi songs 2025' },
      { title: 'Arijit Singh Hits', query: 'Arijit Singh best songs' },
      { title: 'Late Night Vibes', query: 'The Weeknd hits' },
      { title: 'Global Hits', query: 'Dua Lipa hits' },
      { title: 'Chill & Lo-Fi', query: 'hindi lofi chill songs' },
    ];
    try {
      const settled = await Promise.allSettled(
        shelves.map(async (shelf) => {
          const saavn = await searchSongsViaJioSaavn(shelf.query, 10);
          if (saavn.length >= 4) {
            return { title: shelf.title, songs: saavn };
          }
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
              source: 'youtube' as const,
            }));
          return { title: shelf.title, songs: saavn.length > 0 ? [...saavn, ...songs].slice(0, 10) : songs };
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

  // ---- Real Full-Track Audio Stream Resolver (JioSaavn Official Web API -> aac.saavncdn.com) ----
  interface AudioStreamResult {
    source: 'jiosaavn' | 'audius';
    streamUrl: string;
    mimeType: string;
    bitrate: number;
    title: string;
    artist: string;
    durationSeconds?: number;
    thumbnailUrl?: string;
  }

  const audioUrlCache = new Map<string, { value: AudioStreamResult; expiresAt: number }>();
  const AUDIO_CACHE_TTL_MS = 1000 * 60 * 25;

  const PROXY_ALLOWED_SUFFIXES = ['.saavncdn.com', '.itunes.apple.com', '.audius.co'];
  const PROXY_AUDIUS_STORAGE_SUFFIX = '.r2.cloudflarestorage.com';
  const PROXY_ALLOWED_EXACT = new Set([
    'aac.saavncdn.com',
    'c.saavncdn.com',
    'audio-ssl.itunes.apple.com',
    'api.audius.co',
  ]);

  function isAllowedAudioProxyUrl(raw: string, allowAudiusStorageRedirect = false): URL | null {
    try {
      const parsed = new URL(raw);
      if (parsed.protocol !== 'https:') return null;
      if (parsed.username || parsed.password) return null;
      if (parsed.port && parsed.port !== '443') return null;
      const host = parsed.hostname.toLowerCase();
      // Block raw IPv4/IPv6 literals and localhost
      if (host === 'localhost' || /^[0-9.]+$/.test(host) || host.includes(':')) return null;
      if (PROXY_ALLOWED_EXACT.has(host)) return parsed;
      if (PROXY_ALLOWED_SUFFIXES.some((suf) => host.endsWith(suf))) return parsed;
      if (allowAudiusStorageRedirect && host.endsWith(PROXY_AUDIUS_STORAGE_SUFFIX)) return parsed;
      return null;
    } catch {
      return null;
    }
  }

  function decodeHtmlEntities(str: string): string {
    return str
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#039;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .trim();
  }

  function qualityToBitrate(quality?: string): number {
    if (quality === 'high') return 320;
    if (quality === 'low') return 96;
    return 160;
  }

  interface SaavnResultItem {
    id?: string;
    title?: string;
    subtitle?: string;
    image?: string;
    more_info?: {
      encrypted_media_url?: string;
      duration?: string | number;
      album?: string;
      artistMap?: {
        primary_artists?: Array<{ name?: string }>;
        singers?: Array<{ name?: string }>;
      };
    };
  }

  function extractSaavnArtist(item: SaavnResultItem): string {
    const primary = item.more_info?.artistMap?.primary_artists ?? [];
    const singers = item.more_info?.artistMap?.singers ?? [];
    const names = [...primary, ...singers]
      .map((a) => decodeHtmlEntities(String(a?.name ?? '')))
      .filter(Boolean);
    if (names.length > 0) return Array.from(new Set(names)).slice(0, 3).join(', ');
    return decodeHtmlEntities(String(item.subtitle ?? '')).split(' - ')[0]?.trim() || '';
  }

  async function resolveAudioViaJioSaavn(
    rawTitle: string,
    rawArtist: string,
    rawAlbum?: string,
    expectedDuration?: number,
    quality?: string
  ): Promise<AudioStreamResult | null> {
    const parts = extractTitleParts(rawTitle);
    const cleanedArtistList = splitArtists(rawArtist).filter((a) => !isLikelyLabelChannel(a));
    const effectiveArtists = Array.from(new Set([...cleanedArtistList, ...parts.titleArtists]));
    const primaryArtist = effectiveArtists[0] ?? '';
    const extraWords = tokenize(parts.extraHints).slice(0, 2).join(' ');
    const queries = Array.from(
      new Set(
        [
          `${parts.coreTitle} ${parts.editionHint} ${primaryArtist}`.replace(/\s+/g, ' ').trim(),
          `${parts.coreTitle} ${parts.movieHint || extraWords}`.replace(/\s+/g, ' ').trim(),
          parts.coreTitle,
        ].filter((q) => q.length >= 2)
      )
    ).slice(0, 3);

    const headers = {
      'User-Agent':
        'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
      Accept: 'application/json',
    };

    const desiredBitrate = qualityToBitrate(quality);
    const bitrateTryOrder = Array.from(
      new Set(
        desiredBitrate === 320
          ? [320, 160, 96]
          : desiredBitrate === 96
            ? [96, 160]
            : [160, 320, 96]
      )
    );

    for (const q of queries) {
      try {
        const searchUrl = `https://www.jiosaavn.com/api.php?__call=search.getResults&_format=json&_marker=0&api_version=4&ctx=web6dot0&q=${encodeURIComponent(q)}&n=10`;
        const searchRes = await fetch(searchUrl, { headers });
        if (!searchRes.ok) continue;
        const searchJson = (await searchRes.json()) as { results?: SaavnResultItem[] };
        const items = Array.isArray(searchJson?.results) ? searchJson.results : [];
        if (items.length === 0) continue;

        const reqNorm = normalize(rawTitle);
        const requestedArtists = Array.from(
          new Set([
            ...splitArtists(rawArtist).filter((a) => !isLikelyLabelChannel(a)),
            ...parts.titleArtists,
          ])
        );
        const bannedUnrequested = [
          'karaoke',
          'instrumental',
          'nightcore',
          'techno',
          'dubstep',
          'trance',
          'ambient',
          'tribute',
          'made famous',
          'slowed',
          'sped up',
          'super slowed',
          '8d',
          'ringtone',
        ];

        const scoredAll = items
          .filter((it) => Boolean(it?.more_info?.encrypted_media_url))
          .map((it) => {
            const t = decodeHtmlEntities(String(it.title ?? ''));
            const a = extractSaavnArtist(it);
            const alb = decodeHtmlEntities(String(it.more_info?.album ?? ''));
            const dur = Number(it.more_info?.duration ?? 0) || undefined;
            const tNorm = normalize(`${t} ${alb}`);
            const aNorm = normalize(a);
            const extraNorm = parts.extraHints;

            if (bannedUnrequested.some((kw) => tNorm.includes(kw) && !reqNorm.includes(kw))) {
              return { item: it, title: t, artist: a, duration: dur, score: -100, artistMatched: false, titleExact: false };
            }

            const titleExact =
              parts.coreTitle.length >= 2 &&
              (normalize(t) === parts.coreTitle || normalize(t).includes(parts.coreTitle));

            const artistMatched =
              requestedArtists.length > 0 &&
              requestedArtists.some((ra) => {
                if (aNorm.includes(ra)) return true;
                const tks = tokenize(ra);
                return tks.length >= 1 && tks.every((tk) => tk.length >= 3 && aNorm.includes(tk));
              });

            const extraArtistMatched =
              !artistMatched &&
              extraNorm.length >= 3 &&
              tokenize(a).some((tk) => tk.length >= 4 && extraNorm.includes(tk));

            let s = scoreVideo(
              `${t} ${alb}`,
              a,
              parts.coreTitle + (parts.movieHint ? ` (from ${parts.movieHint})` : ''),
              requestedArtists.join(', '),
              rawAlbum,
              dur,
              expectedDuration
            );
            if (extraArtistMatched) s += 26;
            if (artistMatched) s += 16;
            if (titleExact) s += 10;

            return {
              item: it,
              title: t,
              artist: a,
              duration: dur,
              score: s,
              artistMatched: artistMatched || extraArtistMatched,
              titleExact,
            };
          });

        // Pass 1: strict match (artist matches or no real artist supplied)
        let scored = scoredAll
          .filter((x) => x.score >= 28 && (requestedArtists.length === 0 || x.artistMatched))
          .sort((a, b) => b.score - a.score);

        // Pass 2: if caller gave a YouTube record label or no strict artist match existed,
        // allow clean exact-title matches with high score (e.g. YouTube-only Hindi/Punjabi songs)
        if (scored.length === 0 && (isLikelyLabelChannel(rawArtist) || requestedArtists.length === 0)) {
          scored = scoredAll
            .filter((x) => x.titleExact && x.score >= 46)
            .sort((a, b) => b.score - a.score);
        }

        for (const cand of scored.slice(0, 3)) {
          const encUrl = cand.item.more_info?.encrypted_media_url;
          if (!encUrl) continue;
          const thumb = cand.item.image
            ? String(cand.item.image).replace(/150x150|50x50/, '500x500')
            : undefined;
          const stream = await fetchBestSaavnStream(
            encUrl,
            bitrateTryOrder,
            headers,
            cand.title,
            cand.artist,
            cand.duration,
            thumb
          );
          if (stream) return stream;
        }
      } catch {
        // try next query
      }
    }
    return null;
  }

  async function resolveAudioViaAudiusServer(
    rawTitle: string,
    rawArtist: string,
    expectedDuration?: number
  ): Promise<AudioStreamResult | null> {
    try {
      const parts = extractTitleParts(rawTitle);
      const artists = Array.from(
        new Set([
          ...splitArtists(rawArtist).filter((a) => !isLikelyLabelChannel(a)),
          ...parts.titleArtists,
        ])
      );
      const queries = Array.from(
        new Set(
          [
            `${parts.coreTitle} ${artists[0] ?? ''}`.trim(),
            parts.coreTitle.length >= 4 ? parts.coreTitle : '',
          ].filter(Boolean)
        )
      );
      if (queries.length === 0) return null;

      const req = normalize(rawTitle);
      const banned = [
        'remix',
        'slowed',
        'reverb',
        'cover',
        'mashup',
        '8d',
        'sped up',
        'nightcore',
        'karaoke',
        'techno',
        'dubstep',
        'trance',
        'tribute',
        'ringtone',
      ];

      for (let qi = 0; qi < queries.length; qi++) {
        const q = queries[qi];
        const res = await fetch(`https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(q)}&limit=12`);
        if (!res.ok) continue;
        const data = (await res.json()) as {
          data?: Array<{ id?: string; title?: string; duration?: number; user?: { name?: string } }>;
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
            parts.coreTitle.length >= 3 &&
            (qi === 0 ? it.includes(parts.coreTitle) : it === parts.coreTitle || it.startsWith(`${parts.coreTitle} `) || it.includes(parts.coreTitle));
          const artistHit =
            !strictArtist ||
            artists.some((a) => a.length >= 3 && (it.includes(a) || ia.includes(a)));
          const durTolerance = qi === 0 ? 30 : 20;
          const durOk = !expectedDuration || expectedDuration <= 30 || Math.abs(item.duration - expectedDuration) <= durTolerance;
          return titleHit && artistHit && durOk;
        });
        if (match?.id) {
          return {
            source: 'audius',
            streamUrl: `https://api.audius.co/v1/tracks/${encodeURIComponent(match.id)}/stream`,
            mimeType: 'audio/mpeg',
            bitrate: 128,
            title: String(match.title ?? rawTitle),
            artist: String(match.user?.name ?? rawArtist),
            durationSeconds: match.duration,
          };
        }
      }
      return null;
    } catch {
      return null;
    }
  }

  app.get('/api/music/audio-url', async (req, res) => {
    const title = typeof req.query.title === 'string' ? req.query.title.trim().slice(0, 140) : '';
    const artist = typeof req.query.artist === 'string' ? req.query.artist.trim().slice(0, 160) : '';
    const album = typeof req.query.album === 'string' ? req.query.album.trim().slice(0, 140) : '';
    const saavnId = typeof req.query.saavnId === 'string' ? req.query.saavnId.trim().slice(0, 40) : '';
    const quality = typeof req.query.quality === 'string' ? req.query.quality.trim().toLowerCase() : 'auto';
    const durationRaw = typeof req.query.duration === 'string' ? Number(req.query.duration) : 0;
    const expectedDuration = Number.isFinite(durationRaw) && durationRaw > 0 ? durationRaw : undefined;

    if (!title && !saavnId) {
      res.status(400).json({ error: 'Missing title or saavnId parameter' });
      return;
    }

    const parts = extractTitleParts(title || saavnId);
    const cacheKey = saavnId
      ? `sid:${saavnId}|${quality}`
      : `${parts.coreTitle}|${parts.editionHint}|${splitArtists(artist).slice(0, 2).join(',')}|${quality}`;
    const hit = audioUrlCache.get(cacheKey);
    if (hit && hit.expiresAt > Date.now()) {
      res.json(hit.value);
      return;
    }

    try {
      if (saavnId) {
        const direct = await resolveAudioBySaavnId(saavnId, quality);
        if (direct) {
          if (audioUrlCache.size >= 300) {
            const oldest = audioUrlCache.keys().next().value;
            if (oldest) audioUrlCache.delete(oldest);
          }
          audioUrlCache.set(cacheKey, { value: direct, expiresAt: Date.now() + AUDIO_CACHE_TTL_MS });
          res.json(direct);
          return;
        }
      }

      if (title) {
        const saavn = await resolveAudioViaJioSaavn(title, artist, album, expectedDuration, quality);
        if (saavn) {
          if (audioUrlCache.size >= 300) {
            const oldest = audioUrlCache.keys().next().value;
            if (oldest) audioUrlCache.delete(oldest);
          }
          audioUrlCache.set(cacheKey, { value: saavn, expiresAt: Date.now() + AUDIO_CACHE_TTL_MS });
          res.json(saavn);
          return;
        }

        const audius = await resolveAudioViaAudiusServer(title, artist, expectedDuration);
        if (audius) {
          res.json(audius);
          return;
        }
      }

      res.status(404).json({ error: 'No downloadable full audio found for this track' });
    } catch {
      res.status(502).json({ error: 'Failed to resolve downloadable audio stream' });
    }
  });

  // Strict allow-listed CORS-safe proxy for downloading verified audio CDN files
  app.get('/api/music/download-proxy', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    const allowedUrl = isAllowedAudioProxyUrl(rawUrl);
    if (!allowedUrl) {
      res.status(400).json({ error: 'Audio URL is not permitted' });
      return;
    }

    try {
      let targetUrl = allowedUrl;
      let fromAudius = allowedUrl.hostname.toLowerCase().endsWith('.audius.co');
      let upstream: Response | null = null;
      for (let hops = 0; hops < 4; hops++) {
        upstream = await fetch(targetUrl.toString(), {
          redirect: 'manual',
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
          },
        });
        if (upstream.status >= 300 && upstream.status < 400) {
          const loc = upstream.headers.get('location');
          if (!loc) {
            res.status(502).json({ error: 'Invalid redirect from audio host' });
            return;
          }
          const nextParsed = isAllowedAudioProxyUrl(new URL(loc, targetUrl).toString(), fromAudius);
          if (!nextParsed) {
            res.status(403).json({ error: 'Redirect target is not allowed' });
            return;
          }
          if (nextParsed.hostname.toLowerCase().endsWith('.audius.co')) {
            fromAudius = true;
          }
          targetUrl = nextParsed;
          continue;
        }
        break;
      }

      if (!upstream || !upstream.ok || !upstream.body) {
        res.status(upstream?.status || 502).json({ error: 'Upstream audio fetch failed' });
        return;
      }

      const contentLength = Number(upstream.headers.get('content-length') || 0);
      const MAX_BYTES = 40 * 1024 * 1024;
      if (contentLength > MAX_BYTES) {
        res.status(413).json({ error: 'Audio file exceeds maximum size limit' });
        return;
      }

      const contentType = upstream.headers.get('content-type') || 'audio/mp4';
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'private, max-age=600');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      if (contentLength > 0) {
        res.setHeader('Content-Length', String(contentLength));
      }

      const reader = upstream.body.getReader();
      let sent = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          sent += value.byteLength;
          if (sent > MAX_BYTES) {
            await reader.cancel();
            break;
          }
          res.write(Buffer.from(value));
        }
      }
      res.end();
    } catch {
      if (!res.headersSent) {
        res.status(502).json({ error: 'Audio proxy failed' });
      } else {
        res.end();
      }
    }
  });

  app.get('/api/app/version', async (_req, res) => {
    try {
      const candidatePath = path.join(__dirname, 'public', 'version.json');
      const raw = await fs.readFile(candidatePath, 'utf-8');
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      res.setHeader('Cache-Control', 'no-store');
      res.json(parsed);
    } catch {
      res.status(404).json({ error: 'Version manifest not found' });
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
