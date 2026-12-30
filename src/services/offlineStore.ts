import type { MusicSong, StorageBreakdown } from '../types/models';

const DB_NAME = 'oxmi_meld_offline_v1';
const DB_VERSION = 1;

const STORE_AUDIO = 'audio_blobs'; // explicit downloads + cached streams
const STORE_LOCAL = 'local_files'; // imported device audio/video files
const STORE_ARTWORK = 'artwork_blobs'; // cached album covers
const STORE_LYRICS = 'lyrics_entries'; // synced/plain lyrics + offsets

export interface StoredAudioRecord {
  id: string;
  blob: Blob;
  mimeType: string;
  sizeBytes: number;
  category: 'download' | 'cache';
  kind: 'full_audio' | 'preview_audio';
  title: string;
  artist: string;
  savedAt: number;
  lastPlayedAt: number;
}

export interface StoredLocalRecord {
  id: string;
  blob: Blob;
  mimeType: string;
  fileName: string;
  sizeBytes: number;
  song: MusicSong;
  addedAt: number;
  lastPlayedAt: number;
}

export interface StoredArtworkRecord {
  id: string;
  blob: Blob;
  mimeType: string;
  sizeBytes: number;
  savedAt: number;
  lastAccessedAt: number;
}

export interface StoredLyricsRecord {
  id: string;
  text: string;
  offsetMs: number;
  sizeBytes: number;
  updatedAt: number;
  isCustom?: boolean;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openOfflineDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable on this device'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_AUDIO)) {
        const s = db.createObjectStore(STORE_AUDIO, { keyPath: 'id' });
        s.createIndex('category', 'category', { unique: false });
        s.createIndex('lastPlayedAt', 'lastPlayedAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_LOCAL)) {
        const s = db.createObjectStore(STORE_LOCAL, { keyPath: 'id' });
        s.createIndex('addedAt', 'addedAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_ARTWORK)) {
        const s = db.createObjectStore(STORE_ARTWORK, { keyPath: 'id' });
        s.createIndex('lastAccessedAt', 'lastAccessedAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_LYRICS)) {
        db.createObjectStore(STORE_LYRICS, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error ?? new Error('Failed to open offline database'));
    };
  });
  return dbPromise;
}

function reqToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IDB request failed'));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IDB transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('IDB transaction aborted'));
  });
}

export async function putOfflineAudio(record: StoredAudioRecord): Promise<void> {
  try {
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_AUDIO, 'readwrite');
    tx.objectStore(STORE_AUDIO).put(record);
    await txDone(tx);
  } catch {
    // ignore quota / storage errors gracefully
  }
}

export async function getOfflineAudio(songId: string): Promise<StoredAudioRecord | null> {
  try {
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_AUDIO, 'readonly');
    const rec = (await reqToPromise(tx.objectStore(STORE_AUDIO).get(songId))) as
      | StoredAudioRecord
      | undefined;
    return rec ?? null;
  } catch {
    return null;
  }
}

export async function touchOfflineAudio(songId: string): Promise<void> {
  try {
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_AUDIO, 'readwrite');
    const store = tx.objectStore(STORE_AUDIO);
    const rec = (await reqToPromise(store.get(songId))) as StoredAudioRecord | undefined;
    if (rec) {
      rec.lastPlayedAt = Date.now();
      store.put(rec);
    }
    await txDone(tx);
  } catch {
    // ignore
  }
}

export async function deleteOfflineAudio(songId: string): Promise<void> {
  try {
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_AUDIO, 'readwrite');
    tx.objectStore(STORE_AUDIO).delete(songId);
    await txDone(tx);
  } catch {
    // ignore
  }
}

export async function clearOfflineAudioByCategory(category: 'download' | 'cache'): Promise<void> {
  try {
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_AUDIO, 'readwrite');
    const store = tx.objectStore(STORE_AUDIO);
    const all = (await reqToPromise(store.getAll())) as StoredAudioRecord[];
    for (const rec of all) {
      if (rec.category === category) store.delete(rec.id);
    }
    await txDone(tx);
  } catch {
    // ignore
  }
}

export async function enforceAudioCacheLimit(maxMb: number): Promise<void> {
  if (maxMb <= 0) return; // -1 means unlimited
  try {
    const maxBytes = maxMb * 1024 * 1024;
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_AUDIO, 'readwrite');
    const store = tx.objectStore(STORE_AUDIO);
    const all = (await reqToPromise(store.getAll())) as StoredAudioRecord[];
    const cached = all
      .filter((r) => r.category === 'cache')
      .sort((a, b) => a.lastPlayedAt - b.lastPlayedAt); // oldest first (LRU)

    let total = cached.reduce((sum, r) => sum + (r.sizeBytes || 0), 0);
    for (const rec of cached) {
      if (total <= maxBytes) break;
      store.delete(rec.id);
      total -= rec.sizeBytes || 0;
    }
    await txDone(tx);
  } catch {
    // ignore
  }
}

export async function getAllAudioMeta(): Promise<
  Array<{ id: string; category: 'download' | 'cache'; kind: 'full_audio' | 'preview_audio'; sizeBytes: number; lastPlayedAt: number }>
> {
  try {
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_AUDIO, 'readonly');
    const all = (await reqToPromise(tx.objectStore(STORE_AUDIO).getAll())) as StoredAudioRecord[];
    return all.map((r) => ({
      id: r.id,
      category: r.category,
      kind: r.kind,
      sizeBytes: r.sizeBytes || r.blob?.size || 0,
      lastPlayedAt: r.lastPlayedAt || r.savedAt || 0,
    }));
  } catch {
    return [];
  }
}

// Local device files
export async function putLocalFile(record: StoredLocalRecord): Promise<void> {
  const db = await openOfflineDb();
  const tx = db.transaction(STORE_LOCAL, 'readwrite');
  tx.objectStore(STORE_LOCAL).put(record);
  await txDone(tx);
}

export async function getLocalFile(songId: string): Promise<StoredLocalRecord | null> {
  try {
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_LOCAL, 'readonly');
    const rec = (await reqToPromise(tx.objectStore(STORE_LOCAL).get(songId))) as
      | StoredLocalRecord
      | undefined;
    return rec ?? null;
  } catch {
    return null;
  }
}

export async function listLocalSongs(): Promise<MusicSong[]> {
  try {
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_LOCAL, 'readonly');
    const all = (await reqToPromise(tx.objectStore(STORE_LOCAL).getAll())) as StoredLocalRecord[];
    return all
      .sort((a, b) => b.addedAt - a.addedAt)
      .map((r) => ({
        ...r.song,
        isLocal: true,
        fileSizeBytes: r.sizeBytes,
        addedAt: r.addedAt,
      }));
  } catch {
    return [];
  }
}

export async function updateLocalSongMeta(
  songId: string,
  patch: Partial<Pick<MusicSong, 'title' | 'artist' | 'album' | 'thumbnailUrl'>>
): Promise<MusicSong | null> {
  try {
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_LOCAL, 'readwrite');
    const store = tx.objectStore(STORE_LOCAL);
    const rec = (await reqToPromise(store.get(songId))) as StoredLocalRecord | undefined;
    if (!rec) return null;
    rec.song = { ...rec.song, ...patch };
    store.put(rec);
    await txDone(tx);
    return rec.song;
  } catch {
    return null;
  }
}

export async function deleteLocalFile(songId: string): Promise<void> {
  try {
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_LOCAL, 'readwrite');
    tx.objectStore(STORE_LOCAL).delete(songId);
    await txDone(tx);
  } catch {
    // ignore
  }
}

export async function clearAllLocalFiles(): Promise<void> {
  try {
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_LOCAL, 'readwrite');
    tx.objectStore(STORE_LOCAL).clear();
    await txDone(tx);
  } catch {
    // ignore
  }
}

// Artwork cache
export async function cacheArtworkFromUrl(songId: string, url?: string): Promise<number> {
  if (!url || url.startsWith('data:') || url.startsWith('blob:')) return 0;
  try {
    const res = await fetch(url);
    if (!res.ok) return 0;
    const blob = await res.blob();
    if (blob.size <= 0 || blob.size > 4 * 1024 * 1024) return 0;
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_ARTWORK, 'readwrite');
    const rec: StoredArtworkRecord = {
      id: songId,
      blob,
      mimeType: blob.type || 'image/jpeg',
      sizeBytes: blob.size,
      savedAt: Date.now(),
      lastAccessedAt: Date.now(),
    };
    tx.objectStore(STORE_ARTWORK).put(rec);
    await txDone(tx);
    return blob.size;
  } catch {
    return 0;
  }
}

export async function getOfflineArtworkBlob(songId: string): Promise<Blob | null> {
  try {
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_ARTWORK, 'readonly');
    const rec = (await reqToPromise(tx.objectStore(STORE_ARTWORK).get(songId))) as
      | StoredArtworkRecord
      | undefined;
    return rec?.blob ?? null;
  } catch {
    return null;
  }
}

export async function clearArtworkCache(): Promise<void> {
  try {
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_ARTWORK, 'readwrite');
    tx.objectStore(STORE_ARTWORK).clear();
    await txDone(tx);
  } catch {
    // ignore
  }
}

export async function enforceArtworkCacheLimit(maxMb: number): Promise<void> {
  if (maxMb <= 0) return;
  try {
    const maxBytes = maxMb * 1024 * 1024;
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_ARTWORK, 'readwrite');
    const store = tx.objectStore(STORE_ARTWORK);
    const all = (await reqToPromise(store.getAll())) as StoredArtworkRecord[];
    all.sort((a, b) => a.lastAccessedAt - b.lastAccessedAt);
    let total = all.reduce((sum, r) => sum + (r.sizeBytes || 0), 0);
    for (const rec of all) {
      if (total <= maxBytes) break;
      store.delete(rec.id);
      total -= rec.sizeBytes || 0;
    }
    await txDone(tx);
  } catch {
    // ignore
  }
}

// Offline lyrics cache + custom editor + sync offset
export async function putOfflineLyrics(
  songId: string,
  text: string,
  offsetMs = 0,
  isCustom = false
): Promise<void> {
  try {
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_LYRICS, 'readwrite');
    const sizeBytes = new Blob([text]).size;
    const rec: StoredLyricsRecord = {
      id: songId,
      text,
      offsetMs,
      sizeBytes,
      updatedAt: Date.now(),
      isCustom,
    };
    tx.objectStore(STORE_LYRICS).put(rec);
    await txDone(tx);
  } catch {
    // ignore
  }
}

export async function getOfflineLyrics(songId: string): Promise<StoredLyricsRecord | null> {
  try {
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_LYRICS, 'readonly');
    const rec = (await reqToPromise(tx.objectStore(STORE_LYRICS).get(songId))) as
      | StoredLyricsRecord
      | undefined;
    return rec ?? null;
  } catch {
    return null;
  }
}

export async function updateLyricsOffset(songId: string, offsetMs: number): Promise<void> {
  try {
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_LYRICS, 'readwrite');
    const store = tx.objectStore(STORE_LYRICS);
    const existing = (await reqToPromise(store.get(songId))) as StoredLyricsRecord | undefined;
    if (existing) {
      existing.offsetMs = offsetMs;
      existing.updatedAt = Date.now();
      store.put(existing);
    } else {
      store.put({
        id: songId,
        text: '',
        offsetMs,
        sizeBytes: 0,
        updatedAt: Date.now(),
      });
    }
    await txDone(tx);
  } catch {
    // ignore
  }
}

export async function clearOfflineLyrics(): Promise<void> {
  try {
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_LYRICS, 'readwrite');
    tx.objectStore(STORE_LYRICS).clear();
    await txDone(tx);
  } catch {
    // ignore
  }
}

export async function getAllLyricsRecords(): Promise<StoredLyricsRecord[]> {
  try {
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_LYRICS, 'readonly');
    return (await reqToPromise(tx.objectStore(STORE_LYRICS).getAll())) as StoredLyricsRecord[];
  } catch {
    return [];
  }
}

export async function getStorageBreakdown(): Promise<StorageBreakdown> {
  const empty: StorageBreakdown = {
    downloadsCount: 0,
    downloadsBytes: 0,
    cacheCount: 0,
    cacheBytes: 0,
    localCount: 0,
    localBytes: 0,
    artworkCount: 0,
    artworkBytes: 0,
    lyricsCount: 0,
    lyricsBytes: 0,
  };

  try {
    const db = await openOfflineDb();
    const tx = db.transaction([STORE_AUDIO, STORE_LOCAL, STORE_ARTWORK, STORE_LYRICS], 'readonly');

    const [audioAll, localAll, artAll, lyricsAll] = await Promise.all([
      reqToPromise(tx.objectStore(STORE_AUDIO).getAll()) as Promise<StoredAudioRecord[]>,
      reqToPromise(tx.objectStore(STORE_LOCAL).getAll()) as Promise<StoredLocalRecord[]>,
      reqToPromise(tx.objectStore(STORE_ARTWORK).getAll()) as Promise<StoredArtworkRecord[]>,
      reqToPromise(tx.objectStore(STORE_LYRICS).getAll()) as Promise<StoredLyricsRecord[]>,
    ]);

    for (const r of audioAll) {
      const sz = r.sizeBytes || r.blob?.size || 0;
      if (r.category === 'download') {
        empty.downloadsCount += 1;
        empty.downloadsBytes += sz;
      } else {
        empty.cacheCount += 1;
        empty.cacheBytes += sz;
      }
    }
    for (const r of localAll) {
      empty.localCount += 1;
      empty.localBytes += r.sizeBytes || r.blob?.size || 0;
    }
    for (const r of artAll) {
      empty.artworkCount += 1;
      empty.artworkBytes += r.sizeBytes || r.blob?.size || 0;
    }
    for (const r of lyricsAll) {
      if (r.text) {
        empty.lyricsCount += 1;
        empty.lyricsBytes += r.sizeBytes || 0;
      }
    }
  } catch {
    // ignore
  }
  return empty;
}

export async function clearOrphanedCache(keepDownloadIds: Set<string>): Promise<number> {
  let freedBytes = 0;
  try {
    const db = await openOfflineDb();
    const tx = db.transaction([STORE_AUDIO, STORE_ARTWORK], 'readwrite');
    const audioStore = tx.objectStore(STORE_AUDIO);
    const artStore = tx.objectStore(STORE_ARTWORK);
    const audioAll = (await reqToPromise(audioStore.getAll())) as StoredAudioRecord[];
    for (const r of audioAll) {
      if (r.category === 'download' && !keepDownloadIds.has(r.id)) {
        freedBytes += r.sizeBytes || 0;
        audioStore.delete(r.id);
      }
    }
    const artAll = (await reqToPromise(artStore.getAll())) as StoredArtworkRecord[];
    for (const a of artAll) {
      if (!keepDownloadIds.has(a.id) && Date.now() - (a.lastAccessedAt || 0) > 1000 * 60 * 60 * 24 * 14) {
        freedBytes += a.sizeBytes || 0;
        artStore.delete(a.id);
      }
    }
    await txDone(tx);
  } catch {
    // ignore
  }
  return freedBytes;
}

export async function fetchBlobWithProgress(
  url: string,
  onProgress?: (pct: number, loaded: number, total: number) => void,
  signal?: AbortSignal,
  fallbackMime = 'audio/mp4'
): Promise<Blob> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Download failed (${res.status})`);
  const totalHeader = Number(res.headers.get('content-length') || 0);
  const rawType = (res.headers.get('content-type') || '').toLowerCase();
  if (rawType.includes('text/html') || rawType.includes('application/json') || rawType.startsWith('text/plain')) {
    throw new Error('Invalid audio response from server');
  }
  const contentType =
    rawType.startsWith('audio/') || rawType.includes('mp4')
      ? rawType.split(';')[0]
      : fallbackMime;

  if (!res.body) {
    const blob = await res.blob();
    const typed = blob.type && blob.type.startsWith('audio/') ? blob : new Blob([blob], { type: contentType });
    onProgress?.(100, typed.size, typed.size);
    return typed;
  }

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      loaded += value.byteLength;
      if (totalHeader > 0) {
        onProgress?.(Math.min(99, Math.round((loaded / totalHeader) * 100)), loaded, totalHeader);
      } else {
        onProgress?.(Math.min(92, Math.round((loaded / (5 * 1024 * 1024)) * 100)), loaded, 0);
      }
    }
  }

  const blob = new Blob(chunks as BlobPart[], { type: contentType });
  onProgress?.(100, blob.size, totalHeader || blob.size);
  return blob;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function isWifiConnection(): boolean {
  const nav = navigator as Navigator & {
    connection?: { type?: string; effectiveType?: string; saveData?: boolean };
  };
  const conn = nav.connection;
  if (!conn) return true; // If browser/WebView doesn't expose Network Info API, allow downloads
  if (conn.saveData) return false;
  if (conn.type === 'cellular' || conn.type === 'wimax') return false;
  return true;
}

export async function probeMediaDuration(file: Blob): Promise<number | undefined> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const isVideo = file.type.startsWith('video/');
    const el = document.createElement(isVideo ? 'video' : 'audio');
    el.preload = 'metadata';
    const done = (dur?: number) => {
      el.removeAttribute('src');
      URL.revokeObjectURL(url);
      resolve(dur);
    };
    const timer = window.setTimeout(() => done(undefined), 5000);
    el.onloadedmetadata = () => {
      window.clearTimeout(timer);
      const d = el.duration;
      done(Number.isFinite(d) && d > 0 ? Math.round(d) : undefined);
    };
    el.onerror = () => {
      window.clearTimeout(timer);
      done(undefined);
    };
    el.src = url;
  });
}

export function readImageAsDataUrl(file: File, maxSize = 512): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => resolve(String(reader.result));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read image'));
    reader.readAsDataURL(file);
  });
}
