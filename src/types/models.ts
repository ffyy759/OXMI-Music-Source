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
}

export interface SavedSong {
  song: MusicSong;
  savedAt: string;
  fileSizeBytes: number;
}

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

export const APP_CONSTANTS = {
  appName: 'OXMI CHAT',
  appTagline: 'Private social circle. Instant messaging.',
  logoUrl: '/images/oxmi_logo.png',
  quickReactions: ['❤️', '😂', '😮', '😢', '🙏', '👍', '🔥'],
  maxBioLength: 160,
  maxMessageLength: 2000,
  messageRetentionDays: 28,
} as const;
