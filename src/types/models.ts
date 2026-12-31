export type DisappearingMode = 'after_view' | '24h' | '7d' | '28d';

export const DISAPPEARING_MODES: Record<
  DisappearingMode,
  { value: DisappearingMode; label: string; shortLabel: string; description: string }
> = {
  after_view: {
    value: 'after_view',
    label: 'After viewing',
    shortLabel: 'After viewing',
    description: 'Deleted for both sides after seen when chat or app closes.',
  },
  '24h': {
    value: '24h',
    label: '24 hours',
    shortLabel: '24h',
    description: 'Messages auto-delete for both sides 24 hours after sending.',
  },
  '7d': {
    value: '7d',
    label: '7 days',
    shortLabel: '7d',
    description: 'Messages auto-delete for both sides 7 days after sending.',
  },
  '28d': {
    value: '28d',
    label: '28 days',
    shortLabel: '28d',
    description: 'Default: messages auto-delete for both sides after 28 days.',
  },
};

export function expiresAtFromMode(mode: DisappearingMode, nowMs: number = Date.now()): number {
  const hour = 60 * 60 * 1000;
  const day = 24 * hour;
  switch (mode) {
    case '24h':
      return nowMs + day;
    case '7d':
      return nowMs + 7 * day;
    case 'after_view':
    case '28d':
    default:
      return nowMs + 28 * day;
  }
}

export function getModeDurationMs(mode: DisappearingMode): number {
  const hour = 60 * 60 * 1000;
  const day = 24 * hour;
  switch (mode) {
    case '24h':
      return day;
    case '7d':
      return 7 * day;
    case 'after_view':
    case '28d':
    default:
      return 28 * day;
  }
}

export interface AppUser {
  uid: string;
  fullName: string;
  username: string;
  photoUrl: string;
  bio: string;
  followersCount: number;
  followingCount: number;
  createdAt: number;
  updatedAt: number;
}

export interface PrivateUserData {
  email: string;
  phoneNumber: string;
  dateOfBirth: string; // ISO YYYY-MM-DD
  address: string;
  passwordHash?: string;
}

export interface UserPresence {
  isOnline: boolean;
  lastSeen: number;
}

export interface ChatParticipantMeta {
  uid: string;
  fullName: string;
  username: string;
  photoUrl: string;
}

export interface PinnedMessageInfo {
  messageId: string;
  text: string;
  senderId: string;
  senderName: string;
  pinnedBy: string;
  pinnedAt: number;
}

export interface ChatConversation {
  chatId: string;
  participants: string[];
  participantMeta: Record<string, ChatParticipantMeta>;
  lastMessage: string;
  lastMessageId: string;
  lastMessageSenderId: string;
  lastMessageAt: number;
  unreadCounts: Record<string, number>;
  pinnedMessage?: PinnedMessageInfo | null;
  disappearingMode: DisappearingMode;
  disappearingUpdatedBy?: string;
  disappearingUpdatedAt?: number;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  senderId: string;
  recipientId: string;
  text: string;
  createdAt: number;
  expiresAt?: number;
  seenAt?: number;
  disappearingMode: DisappearingMode;
  readBy: string[];
  replyToMessageId?: string;
  replyToText?: string;
  replyToSenderId?: string;
  replyToSenderName?: string;
  isEdited?: boolean;
  editedAt?: number;
  isUnsent?: boolean;
  unsentAt?: number;
  deletedFor: string[];
  reactions: Record<string, string>; // uid -> emoji
}

export interface ChatPrivacySettings {
  lockedChats: Record<string, string>; // chatId -> salt$hash
  hiddenChats: Record<string, string>; // chatId -> salt$hash
  hiddenUsers: Record<string, string>; // peerUid -> salt$hash
  blockedUsers: Record<string, boolean>; // peerUid -> true
  clearedChats?: Record<string, number>; // chatId -> clearedAtMs (per user, local view filter)
  deletedMessages?: Record<string, string[]>; // chatId -> deleted messageIds (per user, persists across devices)
}

export type AppNotificationType = 'message' | 'follow';

export interface AppNotification {
  id: string;
  type: AppNotificationType;
  senderId: string;
  senderName: string;
  senderUsername: string;
  senderPhotoUrl: string;
  chatId?: string;
  preview: string;
  messageCount: number;
  isRead: boolean;
  createdAt: number;
  expiresAt?: number;
}

// Music models
export type OfflineAssetKind = 'full_audio' | 'preview_audio' | 'local_file' | 'metadata_only';

export interface MusicSong {
  id: string;
  title: string;
  artist: string;
  album?: string;
  durationSeconds?: number;
  thumbnailUrl?: string;
  previewUrl?: string;
  explicit?: boolean;
  youtubeVideoId?: string;
  isLocal?: boolean;
  isVideo?: boolean;
  mimeType?: string;
  localFileName?: string;
  fileSizeBytes?: number;
  addedAt?: number;
  source?: 'jiosaavn' | 'youtube' | 'audius' | 'itunes' | 'local';
}

export interface SavedSong {
  song: MusicSong;
  savedAt: string;
  fileSizeBytes: number;
  assetKind?: OfflineAssetKind;
  hasAudioBlob?: boolean;
  hasArtworkBlob?: boolean;
  hasLyrics?: boolean;
  audioSource?: 'jiosaavn' | 'audius' | 'preview' | 'local' | 'youtube' | 'metadata';
  lastPlayedAt?: number;
}

export type DownloadQueueState = 'queued' | 'running' | 'paused' | 'failed' | 'completed';

export interface DownloadQueueItem {
  song: MusicSong;
  state: DownloadQueueState;
  progress: number; // 0..100
  downloadedBytes: number;
  totalBytes: number;
  enqueuedAt: number;
  updatedAt: number;
  error?: string;
  attempts: number;
}

export interface OfflinePlaylist {
  id: string;
  name: string;
  description?: string;
  songs: MusicSong[];
  createdAt: number;
  updatedAt: number;
  pinned?: boolean;
}

export type EqualizerPresetId =
  | 'flat'
  | 'bass_boost'
  | 'vocal'
  | 'rock'
  | 'electronic'
  | 'pop'
  | 'classical'
  | 'podcast'
  | 'custom';

export interface EqualizerSettings {
  enabled: boolean;
  preset: EqualizerPresetId;
  bands: [number, number, number, number, number]; // dB for 60Hz, 230Hz, 910Hz, 3.6kHz, 14kHz
  preampDb: number;
  normalizeVolume: boolean;
}

export interface ListeningStatEntry {
  song: MusicSong;
  playCount: number;
  totalSeconds: number;
  lastPlayedAt: number;
}

export interface MusicListeningStats {
  totalPlays: number;
  totalSeconds: number;
  tracks: Record<string, ListeningStatEntry>;
}

export interface StorageBreakdown {
  downloadsCount: number;
  downloadsBytes: number;
  cacheCount: number;
  cacheBytes: number;
  localCount: number;
  localBytes: number;
  artworkCount: number;
  artworkBytes: number;
  lyricsCount: number;
  lyricsBytes: number;
}

export type OfflineSortOption = 'recent' | 'title' | 'artist' | 'duration' | 'size';

export interface MusicSection {
  title: string;
  songs: MusicSong[];
}

export type SleepTimerMode = 'off' | 'minutes' | 'endOfTrack';
export type RepeatMode = 'off' | 'all' | 'one';
export type AudioQuality = 'auto' | 'high' | 'low';

export interface LyricLine {
  timeMs: number | null;
  text: string;
}

export const SONG_CACHE_LIMITS_MB = [100, 250, 500, 1024, 2048, -1] as const; // -1 = unlimited
export const ARTWORK_CACHE_LIMITS_MB = [50, 100, 250, 500, -1] as const;

export const EQUALIZER_PRESETS: Record<
  EqualizerPresetId,
  { label: string; bands: [number, number, number, number, number] }
> = {
  flat: { label: 'Flat', bands: [0, 0, 0, 0, 0] },
  bass_boost: { label: 'Bass', bands: [7, 5, 1, 0, 1] },
  vocal: { label: 'Vocal', bands: [-2, 1, 5, 4, 1] },
  rock: { label: 'Rock', bands: [5, 2, -1, 3, 5] },
  electronic: { label: 'EDM', bands: [6, 3, -1, 2, 5] },
  pop: { label: 'Pop', bands: [-1, 2, 4, 2, -1] },
  classical: { label: 'Classic', bands: [3, 1, -1, 2, 4] },
  podcast: { label: 'Speech', bands: [-4, 0, 5, 4, -1] },
  custom: { label: 'Custom', bands: [0, 0, 0, 0, 0] },
};

export type ReverbPresetId = 'off' | 'room' | 'hall' | 'studio' | 'plate' | 'ambient';
export type PlayerThemeStyle = 'default' | 'oled' | 'cyberpunk' | 'glass';
export type LyricsScale = 'compact' | 'normal' | 'large' | 'xl';
export type LyricsAlign = 'center' | 'left';
export type MusicStartupTab = 'discover' | 'downloads' | 'local' | 'playlists' | 'liked' | 'stats';

export interface AudioLabSettings {
  balance: number; // -1 (left) to +1 (right)
  mono: boolean;
  reverbPreset: ReverbPresetId;
  reverbMix: number; // 0..1
  spatial8D: boolean;
  spatial8DSpeedSec: number; // seconds per full L->R->L cycle (2..16)
  limiterEnabled: boolean;
  fadeMs: number; // 0..1500ms smooth fade on play/pause
  sleepFadeOut: boolean;
}

export const REVERB_PRESETS: Record<
  ReverbPresetId,
  { label: string; durationSec: number; decay: number; defaultMix: number }
> = {
  off: { label: 'Off', durationSec: 0, decay: 0, defaultMix: 0 },
  room: { label: 'Room', durationSec: 0.9, decay: 2.8, defaultMix: 0.24 },
  studio: { label: 'Studio', durationSec: 0.65, decay: 3.6, defaultMix: 0.2 },
  hall: { label: 'Hall', durationSec: 2.4, decay: 2.2, defaultMix: 0.34 },
  plate: { label: 'Plate', durationSec: 1.7, decay: 2.6, defaultMix: 0.3 },
  ambient: { label: 'Ambient', durationSec: 3.6, decay: 1.7, defaultMix: 0.42 },
};

export const APP_CONSTANTS = {
  appName: 'OXMI CHAT',
  appTagline: 'Private social circle. Instant messaging.',
  logoUrl: '/images/oxmi_logo.png',
  quickReactions: ['❤️', '😂', '😮', '😢', '🙏', '👍', '🔥'],
  maxBioLength: 160,
  maxMessageLength: 2000,
  messageRetentionDays: 28,
} as const;
