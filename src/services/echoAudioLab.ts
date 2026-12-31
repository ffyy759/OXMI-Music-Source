import { Capacitor, registerPlugin } from '@capacitor/core';
import { REVERB_PRESETS, type MusicSong, type ReverbPresetId } from '../types/models';
import { DateFormatter } from '../utils/helpers';

interface OxmiPngNativePlugin {
  savePngToGallery(opts: {
    base64: string;
    fileName: string;
  }): Promise<{ saved: boolean; fileName?: string; uri?: string; location?: string }>;
  sharePngFile(opts: {
    base64: string;
    fileName: string;
    title?: string;
  }): Promise<{ shared: boolean }>;
}

const OxmiPngNative = registerPlugin<OxmiPngNativePlugin>('OxmiMusic');

/**
 * Generates a real stereo impulse response buffer for Web Audio ConvolverNode.
 * Runs 100% locally in memory — zero audio asset files or network calls needed.
 */
export function createReverbImpulse(
  ctx: BaseAudioContext,
  preset: ReverbPresetId
): AudioBuffer | null {
  if (preset === 'off') return null;
  const spec = REVERB_PRESETS[preset];
  if (!spec || spec.durationSec <= 0) return null;

  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.max(1, Math.floor(sampleRate * spec.durationSec));
  const impulse = ctx.createBuffer(2, length, sampleRate);

  // Subtle deterministic seed per preset so acoustic character stays consistent
  let seed = 1337 + preset.length * 91;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let ch = 0; ch < 2; ch++) {
    const channelData = impulse.getChannelData(ch);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env = Math.pow(1 - t, spec.decay);
      // Slight one-pole smoothing for natural warmth (no harsh hiss)
      const white = rand() * 2 - 1;
      const damping = preset === 'hall' || preset === 'ambient' ? 0.55 : preset === 'plate' ? 0.25 : 0.4;
      last = last * damping + white * (1 - damping);
      // Soft early-reflection lift on the first 25ms
      const early = i < sampleRate * 0.025 ? 0.65 + (i / (sampleRate * 0.025)) * 0.35 : 1;
      channelData[i] = last * env * early * 0.72;
    }
  }
  return impulse;
}

/** Safe tactile haptic feedback on supported Android/mobile browsers */
export function triggerHaptic(durationMs = 12, enabled = true): void {
  if (!enabled) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(durationMs);
    }
  } catch {
    // ignore unsupported vibration API
  }
}

export type ShareCardStyle = 'gradient' | 'oled' | 'cyberpunk';

function loadImageCorsSafe(src?: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    const isInline = src.startsWith('data:') || src.startsWith('blob:');
    if (!isInline) {
      img.crossOrigin = 'anonymous';
    }
    const timer = window.setTimeout(() => resolve(null), 4500);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    // Avoid Chrome reusing a non-CORS cached artwork response from the player <img>
    if (!isInline && /^https?:\/\//i.test(src)) {
      const sep = src.includes('?') ? '&' : '?';
      img.src = `${src}${sep}oxmi_cors=1`;
    } else {
      img.src = src;
    }
  });
}

function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  const mimeMatch = parts[0]?.match(/data:([^;]+);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const binary = atob(parts[1] || '');
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (result) resolve(result);
      else reject(new Error('Failed to encode image'));
    };
    reader.onerror = () => reject(new Error('FileReader failed'));
    reader.readAsDataURL(blob);
  });
}

function triggerWebDownloadSync(url: string, fileName: string): void {
  const a = document.createElement('a');
  a.style.display = 'none';
  a.href = url;
  a.download = fileName;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  // Keep anchor and URL alive long enough for mobile download managers to finish reading
  window.setTimeout(() => {
    a.remove();
    if (url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
  }, 60_000);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let line = words[0];

  for (let i = 1; i < words.length; i++) {
    const test = `${line} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      line = test;
    } else {
      lines.push(line);
      line = words[i];
      if (lines.length === maxLines - 1) {
        // Fill last line with ellipsis if needed
        const rest = [line, ...words.slice(i + 1)].join(' ');
        let clipped = rest;
        while (clipped.length > 0 && ctx.measureText(`${clipped}…`).width > maxWidth) {
          clipped = clipped.slice(0, -1).trimEnd();
        }
        lines.push(clipped !== rest ? `${clipped}…` : rest);
        return lines;
      }
    }
  }
  lines.push(line);
  return lines.slice(0, maxLines);
}

/**
 * Renders a high-resolution (1080x1350) Share Card PNG entirely offline via Canvas 2D.
 */
export async function renderShareCardPng(
  song: MusicSong,
  style: ShareCardStyle,
  lyricQuote?: string,
  artworkOverrideUrl?: string | null
): Promise<Blob> {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  // 1) Background
  if (style === 'oled') {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W * 0.5, 420, 40, W * 0.5, 420, 560);
    glow.addColorStop(0, 'rgba(124, 58, 237, 0.28)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
  } else if (style === 'cyberpunk') {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#07051A');
    bg.addColorStop(0.5, '#13072E');
    bg.addColorStop(1, '#041222');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    // Subtle neon scanlines
    ctx.fillStyle = 'rgba(0, 240, 255, 0.035)';
    for (let y = 0; y < H; y += 6) {
      ctx.fillRect(0, y, W, 2);
    }
    // Neon corner accents
    ctx.strokeStyle = '#00F0FF';
    ctx.lineWidth = 4;
    ctx.strokeRect(44, 44, W - 88, H - 88);
    ctx.strokeStyle = 'rgba(255, 46, 147, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(58, 58, W - 116, H - 116);
  } else {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#1E1B4B');
    bg.addColorStop(0.45, '#4C1D95');
    bg.addColorStop(1, '#0F172A');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    const orb1 = ctx.createRadialGradient(200, 220, 20, 200, 220, 480);
    orb1.addColorStop(0, 'rgba(139, 92, 246, 0.55)');
    orb1.addColorStop(1, 'rgba(139, 92, 246, 0)');
    ctx.fillStyle = orb1;
    ctx.fillRect(0, 0, W, H);
    const orb2 = ctx.createRadialGradient(880, 1080, 20, 880, 1080, 520);
    orb2.addColorStop(0, 'rgba(56, 189, 248, 0.42)');
    orb2.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = orb2;
    ctx.fillRect(0, 0, W, H);
  }

  // 2) Inner Card Surface
  const cardX = 92;
  const cardY = 104;
  const cardW = W - cardX * 2;
  const cardH = H - 208;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 48);
  ctx.fillStyle =
    style === 'oled'
      ? 'rgba(18, 18, 22, 0.92)'
      : style === 'cyberpunk'
        ? 'rgba(8, 10, 26, 0.86)'
        : 'rgba(15, 23, 42, 0.56)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle =
    style === 'cyberpunk'
      ? 'rgba(0, 240, 255, 0.45)'
      : 'rgba(255, 255, 255, 0.14)';
  ctx.stroke();

  // 3) Artwork Frame
  const artSize = 540;
  const artX = (W - artSize) / 2;
  const artY = 166;
  const img = await loadImageCorsSafe(artworkOverrideUrl || song.thumbnailUrl);

  ctx.save();
  drawRoundedRect(ctx, artX, artY, artSize, artSize, 36);
  ctx.clip();
  if (img) {
    const scale = Math.max(artSize / img.width, artSize / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, artX + (artSize - dw) / 2, artY + (artSize - dh) / 2, dw, dh);
  } else {
    const fallbackGrad = ctx.createLinearGradient(artX, artY, artX + artSize, artY + artSize);
    if (style === 'cyberpunk') {
      fallbackGrad.addColorStop(0, '#FF2E93');
      fallbackGrad.addColorStop(1, '#00F0FF');
    } else {
      fallbackGrad.addColorStop(0, '#7C3AED');
      fallbackGrad.addColorStop(1, '#2563EB');
    }
    ctx.fillStyle = fallbackGrad;
    ctx.fillRect(artX, artY, artSize, artSize);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '800 180px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('♪', W / 2, artY + artSize / 2 + 12);
  }
  ctx.restore();

  // Subtle border around artwork
  drawRoundedRect(ctx, artX, artY, artSize, artSize, 36);
  ctx.lineWidth = 3;
  ctx.strokeStyle =
    style === 'cyberpunk' ? 'rgba(0, 240, 255, 0.65)' : 'rgba(255, 255, 255, 0.22)';
  ctx.stroke();

  // 4) Title & Artist
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 54px "Plus Jakarta Sans", system-ui, sans-serif';
  const titleLines = wrapCanvasText(ctx, song.title, cardW - 100, 2);
  let cursorY = artY + artSize + 86;
  for (const line of titleLines) {
    ctx.fillText(line, W / 2, cursorY);
    cursorY += 64;
  }

  ctx.fillStyle = style === 'cyberpunk' ? '#00F0FF' : 'rgba(226, 232, 240, 0.85)';
  ctx.font = '600 32px "DM Sans", system-ui, sans-serif';
  const artistLines = wrapCanvasText(ctx, song.artist || 'Unknown Artist', cardW - 100, 1);
  if (artistLines[0]) {
    ctx.fillText(artistLines[0], W / 2, cursorY + 8);
    cursorY += 46;
  }

  // 5) Optional Lyric Quote
  const cleanQuote = (lyricQuote || '').trim();
  if (cleanQuote) {
    cursorY += 18;
    ctx.fillStyle = style === 'cyberpunk' ? 'rgba(255, 46, 147, 0.92)' : 'rgba(196, 181, 253, 0.95)';
    ctx.font = 'italic 600 28px "DM Sans", system-ui, sans-serif';
    const quoteLines = wrapCanvasText(ctx, `"${cleanQuote}"`, cardW - 120, 3);
    for (const qLine of quoteLines) {
      ctx.fillText(qLine, W / 2, cursorY);
      cursorY += 38;
    }
  }

  // 6) Decorative Waveform Bar
  const barCount = 34;
  const barGap = 10;
  const barW = 8;
  const totalWaveW = barCount * barW + (barCount - 1) * barGap;
  const waveStartX = (W - totalWaveW) / 2;
  const waveCenterY = cardY + cardH - 134;
  for (let i = 0; i < barCount; i++) {
    const seedVal = Math.abs(Math.sin((i + 1) * 0.72 + song.title.length * 0.3));
    const h = 14 + Math.round(seedVal * 44);
    ctx.fillStyle =
      i < barCount * 0.55
        ? style === 'cyberpunk'
          ? '#00F0FF'
          : '#A78BFA'
        : 'rgba(255,255,255,0.22)';
    drawRoundedRect(ctx, waveStartX + i * (barW + barGap), waveCenterY - h / 2, barW, h, 4);
    ctx.fill();
  }

  // 7) Footer Meta
  ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  const durStr = song.durationSeconds ? DateFormatter.formatSeconds(song.durationSeconds) : '';
  ctx.textAlign = 'left';
  ctx.fillText(style === 'cyberpunk' ? 'OXMI // AUDIO LAB' : 'OXMI MUSIC', cardX + 54, cardY + cardH - 52);
  ctx.textAlign = 'right';
  if (durStr) {
    ctx.fillStyle = style === 'cyberpunk' ? '#FF2E93' : 'rgba(148, 163, 184, 0.9)';
    ctx.fillText(durStr, cardX + cardW - 54, cardY + cardH - 52);
  }

  let dataUrl = '';
  try {
    dataUrl = canvas.toDataURL('image/png', 0.95);
  } catch {
    dataUrl = '';
  }

  return new Promise<Blob>((resolve, reject) => {
    try {
      canvas.toBlob(
        (blob) => {
          if (blob && blob.size > 0) {
            resolve(blob);
          } else if (dataUrl) {
            resolve(dataUrlToBlob(dataUrl));
          } else {
            reject(new Error('Failed to encode PNG'));
          }
        },
        'image/png',
        0.95
      );
    } catch {
      if (dataUrl) resolve(dataUrlToBlob(dataUrl));
      else reject(new Error('Canvas export blocked'));
    }
  });
}

export async function renderShareCard(
  song: MusicSong,
  style: ShareCardStyle,
  lyricQuote?: string,
  artworkOverrideUrl?: string | null
): Promise<{ blob: Blob; dataUrl: string }> {
  const blob = await renderShareCardPng(song, style, lyricQuote, artworkOverrideUrl);
  const dataUrl = await blobToBase64(blob);
  return { blob, dataUrl };
}

export async function downloadPngCard(
  blob: Blob,
  fileName: string,
  dataUrl?: string
): Promise<'gallery' | 'downloaded'> {
  if (Capacitor.isNativePlatform()) {
    const base64 = dataUrl || (await blobToBase64(blob));
    await OxmiPngNative.savePngToGallery({ base64, fileName });
    return 'gallery';
  }
  const url = URL.createObjectURL(blob);
  triggerWebDownloadSync(url, fileName);
  return 'downloaded';
}

export async function shareOrDownloadPng(
  blob: Blob,
  fileName: string,
  title: string,
  dataUrl?: string
): Promise<'shared' | 'downloaded' | 'gallery'> {
  if (Capacitor.isNativePlatform()) {
    const base64 = dataUrl || (await blobToBase64(blob));
    try {
      await OxmiPngNative.sharePngFile({ base64, fileName, title });
      return 'shared';
    } catch {
      await OxmiPngNative.savePngToGallery({ base64, fileName });
      return 'gallery';
    }
  }
  const file = new File([blob], fileName, { type: 'image/png' });
  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.canShare === 'function' &&
    typeof navigator.share === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title,
        files: [file],
      });
      return 'shared';
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') {
        return 'shared';
      }
    }
  }
  const url = URL.createObjectURL(blob);
  triggerWebDownloadSync(url, fileName);
  return 'downloaded';
}

export async function estimateBrowserStorageQuota(): Promise<{
  usageBytes: number;
  quotaBytes: number;
} | null> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      return {
        usageBytes: est.usage ?? 0,
        quotaBytes: est.quota ?? 0,
      };
    }
  } catch {
    // ignore
  }
  return null;
}
