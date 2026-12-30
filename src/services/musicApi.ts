import type { LyricLine, MusicSection, MusicSong } from '../types/models';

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
  return {
    id: `itunes_${item.trackId}`,
    title: item.trackName,
    artist: item.artistName || 'Unknown Artist',
    album: item.collectionName,
    durationSeconds: item.trackTimeMillis ? Math.round(item.trackTimeMillis / 1000) : undefined,
    thumbnailUrl: thumb,
    previewUrl: item.previewUrl,
    explicit: item.trackExplicitness === 'explicit',
  };
}

export async function searchMusicSongs(query: string, limit = 18): Promise<MusicSong[]> {
  const q = query.trim();
  if (!q) return [];
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&entity=song&limit=${limit}`;
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error('Search request failed');
    const data = (await res.json()) as { results?: ItunesTrack[] };
    const songs = (data.results ?? [])
      .map(mapItunesTrack)
      .filter((s): s is MusicSong => s !== null && Boolean(s.previewUrl));
    return songs;
  } catch {
    return FALLBACK_SONGS.filter(
      (s) =>
        s.title.toLowerCase().includes(q.toLowerCase()) ||
        s.artist.toLowerCase().includes(q.toLowerCase())
    );
  }
}

export async function fetchMusicSuggestions(query: string): Promise<string[]> {
  const q = query.trim();
  if (!q) return [];
  try {
    const songs = await searchMusicSongs(q, 8);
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
  const shelves: Array<{ title: string; query: string }> = [
    { title: 'Trending Now', query: 'Arijit Singh' },
    { title: 'Late Night Vibes', query: 'The Weeknd' },
    { title: 'Global Hits', query: 'Dua Lipa' },
    { title: 'Chill & Lo-Fi', query: 'lofi beats' },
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

export async function fetchLyrics(song: MusicSong): Promise<string | null> {
  try {
    const params = new URLSearchParams({
      track_name: song.title,
      artist_name: song.artist,
    });
    if (song.durationSeconds) {
      params.set('duration', String(song.durationSeconds));
    }
    const res = await fetch(`https://lrclib.net/api/get?${params.toString()}`);
    if (!res.ok) return null;
    const data = (await res.json()) as { syncedLyrics?: string; plainLyrics?: string };
    const synced = data.syncedLyrics?.trim() ?? '';
    const plain = data.plainLyrics?.trim() ?? '';
    return synced || plain || null;
  } catch {
    return null;
  }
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
