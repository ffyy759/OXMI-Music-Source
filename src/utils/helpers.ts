/**
 * Generates a deterministic, unique chat document ID for any two users.
 */
export function createChatId(uidA: string, uidB: string): string {
  const sorted = [uidA, uidB].sort();
  return `${sorted[0]}_${sorted[1]}`;
}

export function extractPeerUidFromChatId(chatId: string, currentUid: string): string | null {
  if (!chatId || !currentUid) return null;
  const prefix = `${currentUid}_`;
  if (chatId.startsWith(prefix)) {
    const peer = chatId.slice(prefix.length);
    return peer && peer !== currentUid ? peer : null;
  }
  const suffix = `_${currentUid}`;
  if (chatId.endsWith(suffix)) {
    const peer = chatId.slice(0, chatId.length - suffix.length);
    return peer && peer !== currentUid ? peer : null;
  }
  return null;
}

const USERNAME_REGEX = /^(?![._])(?!.*[._]{2})[a-z0-9._]{3,24}(?<![._])$/;
const EMAIL_REGEX = /^[\w.\-+]+@([\w-]+\.)+[a-zA-Z]{2,}$/;
const PHONE_REGEX = /^\+?[0-9\s\-()]{7,18}$/;

export const Validators = {
  normalizeUsername(value: string): string {
    return value.trim().toLowerCase();
  },

  isValidUsernameFormat(value: string): boolean {
    const raw = value.trim();
    if (!raw || /\s/.test(raw)) return false;
    return USERNAME_REGEX.test(raw.toLowerCase());
  },

  fullName(value: string): string | null {
    const v = value.trim();
    if (!v) return 'Full name is required.';
    if (v.length < 2) return 'Enter at least 2 characters.';
    if (v.length > 50) return 'Name must be under 50 characters.';
    return null;
  },

  username(value: string): string | null {
    const raw = value.trim();
    if (!raw) return 'Username is required.';
    if (!this.isValidUsernameFormat(raw)) return 'Invalid username';
    return null;
  },

  chatPassword(value: string): string | null {
    const v = value.trim();
    if (!v) return 'Password is required.';
    if (v.length < 4) return 'Password must be at least 4 characters.';
    if (v.length > 32) return 'Password must be under 32 characters.';
    return null;
  },

  sanitizeEmail(value: string): string {
    return (value ?? '')
      .replace(/[\u200B-\u200D\u2060\uFEFF]/g, '')
      .replace(/\u00A0/g, ' ')
      .trim();
  },

  email(value: string): string | null {
    const v = this.sanitizeEmail(value);
    if (!v) return 'Email address is required.';
    if (!EMAIL_REGEX.test(v)) return 'Enter a valid email address.';
    return null;
  },

  phone(value: string): string | null {
    const v = value.trim();
    if (!v) return 'Phone number is required.';
    if (!PHONE_REGEX.test(v)) return 'Enter a valid phone number.';
    return null;
  },

  dateOfBirth(isoDate: string): string | null {
    if (!isoDate) return 'Please select your date of birth.';
    const dob = new Date(isoDate);
    if (Number.isNaN(dob.getTime())) return 'Please enter a valid date of birth.';
    const now = new Date();
    if (dob > now) return 'Date of birth cannot be in the future.';
    let age = now.getFullYear() - dob.getFullYear();
    const m = now.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) age--;
    if (age < 13) return 'You must be at least 13 years old to join.';
    if (age > 120) return 'Please enter a valid date of birth.';
    return null;
  },

  password(value: string): string | null {
    if (!value) return 'Password is required.';
    if (value.length < 8) return 'Password must be at least 8 characters.';
    if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) {
      return 'Include both letters and numbers.';
    }
    return null;
  },

  bioOptional(value: string): string | null {
    if (value.trim().length > 160) return 'Bio must be under 160 characters.';
    return null;
  },

  addressOptional(value: string): string | null {
    if (value.trim().length > 200) return 'Address must be under 200 characters.';
    return null;
  },
};

/**
 * Pure synchronous salted hash (SHA-256 style deterministic FNV/mixing fallback for
 * instant client-side password verification in non-HTTPS or synchronous contexts).
 * For local-only client privacy locks/hidden chats, secrets are never stored in plaintext.
 */
function sha256HexSync(input: string): string {
  // Compact pure-JS SHA-256 implementation (FIPS 180-4)
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const bytes = new TextEncoder().encode(input);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);

  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Uint32Array(64);
  const rotr = (n: number, b: number) => (n >>> b) | (n << (32 - b));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7].map((v) => v.toString(16).padStart(8, '0')).join('');
}

export const PinHashHelper = {
  hashSecret(secret: string): string {
    const normalized = secret.trim();
    const saltBytes = new Uint8Array(16);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(saltBytes);
    } else {
      for (let i = 0; i < 16; i++) saltBytes[i] = Math.floor(Math.random() * 256);
    }
    const saltHex = Array.from(saltBytes).map((b) => b.toString(16).padStart(2, '0')).join('');
    return `${saltHex}$${sha256HexSync(`${saltHex}:${normalized}`)}`;
  },

  verifySecret(candidate: string, storedHash: string): boolean {
    const normalized = candidate.trim();
    if (!normalized || !storedHash.includes('$')) return false;
    const parts = storedHash.split('$');
    if (parts.length !== 2) return false;
    const [saltHex, expectedHex] = parts;
    const actualHex = sha256HexSync(`${saltHex}:${normalized}`);
    if (actualHex.length !== expectedHex.length) return false;
    let diff = 0;
    for (let i = 0; i < actualHex.length; i++) {
      diff |= actualHex.charCodeAt(i) ^ expectedHex.charCodeAt(i);
    }
    return diff === 0;
  },
};

export const DateFormatter = {
  formatMessageTime(ts?: number): string {
    if (!ts) return '';
    return new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  },

  formatChatListTime(ts?: number): string {
    if (!ts) return '';
    const local = new Date(ts);
    const now = new Date();
    const diffMs = now.getTime() - local.getTime();
    const diffDays = Math.floor(diffMs / 86400000);

    if (
      local.getFullYear() === now.getFullYear() &&
      local.getMonth() === now.getMonth() &&
      local.getDate() === now.getDate()
    ) {
      return local.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    }
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const localStart = new Date(local.getFullYear(), local.getMonth(), local.getDate()).getTime();
    if ((todayStart - localStart) / 86400000 === 1) return 'Yesterday';
    if (diffDays < 7) return local.toLocaleDateString([], { weekday: 'short' });
    return local.toLocaleDateString([], { day: 'numeric', month: 'short' });
  },

  formatLastSeen(ts?: number): string {
    if (!ts) return 'Offline';
    const diffMin = Math.floor((Date.now() - ts) / 60000);
    if (diffMin < 1) return 'Last seen just now';
    if (diffMin < 60) return `Last seen ${diffMin}m ago`;
    const local = new Date(ts);
    const now = new Date();
    if (
      local.getFullYear() === now.getFullYear() &&
      local.getMonth() === now.getMonth() &&
      local.getDate() === now.getDate()
    ) {
      return `Last seen today at ${local.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
    }
    return `Last seen ${local.toLocaleDateString([], { day: 'numeric', month: 'short' })}`;
  },

  formatRelative(ts?: number): string {
    if (!ts) return '';
    const diffSec = Math.floor((Date.now() - ts) / 1000);
    if (diffSec < 45) return 'Just now';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDays = Math.floor(diffHr / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return new Date(ts).toLocaleDateString([], { day: 'numeric', month: 'short' });
  },

  formatDob(iso?: string): string {
    if (!iso) return 'Select date';
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return iso;
    return dt.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
  },

  formatDayHeader(ts: number): string {
    const local = new Date(ts);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const dateOnly = new Date(local.getFullYear(), local.getMonth(), local.getDate()).getTime();
    const dayDiff = Math.round((today - dateOnly) / 86400000);
    if (dayDiff === 0) return 'Today';
    if (dayDiff === 1) return 'Yesterday';
    if (local.getFullYear() === now.getFullYear()) {
      return local.toLocaleDateString([], { day: 'numeric', month: 'short' });
    }
    return local.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
  },

  isSameDay(a: number, b: number): boolean {
    const da = new Date(a);
    const db = new Date(b);
    return (
      da.getFullYear() === db.getFullYear() &&
      da.getMonth() === db.getMonth() &&
      da.getDate() === db.getDate()
    );
  },

  formatSeconds(seconds?: number): string {
    if (!seconds || seconds <= 0 || !Number.isFinite(seconds)) return '0:00';
    const s = Math.floor(seconds);
    const m = Math.floor(s / 60);
    const rem = String(s % 60).padStart(2, '0');
    return `${m}:${rem}`;
  },
};
