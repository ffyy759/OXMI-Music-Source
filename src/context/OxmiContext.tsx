import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile as firebaseUpdateAuthProfile,
} from 'firebase/auth';
import {
  arrayUnion,
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  type QueryDocumentSnapshot,
  serverTimestamp,
  setDoc,
  startAfter,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  onDisconnect,
  onValue,
  ref as rtdbRef,
  remove as rtdbRemove,
  serverTimestamp as rtdbServerTimestamp,
  set as rtdbSet,
} from 'firebase/database';
import {
  type AppNotification,
  type AppUser,
  type ChatConversation,
  type ChatMessage,
  type ChatPrivacySettings,
  type DisappearingMode,
  expiresAtFromMode,
  getModeDurationMs,
  type PrivateUserData,
  type UserPresence,
} from '../types/models';
import {
  createChatId,
  extractPeerUidFromChatId,
  PinHashHelper,
  Validators,
} from '../utils/helpers';
import {
  auth,
  db as firestore,
  friendlyAuthError,
  handleFirestoreError,
  OperationType,
  rtdb,
  testFirestoreConnection,
} from '../services/firebase';

const THEME_KEY = 'oxmi_chat_theme_v1';
const LEGACY_MOCK_DB_KEY = 'oxmi_chat_db_v1';
const LAST_UID_KEY = 'oxmi_last_uid_v1';
const LAST_USER_KEY = 'oxmi_last_user_v1';
const LAST_CHATS_KEY = 'oxmi_last_chats_v1';
const LAST_PRIVACY_KEY = 'oxmi_last_privacy_v1';
const MESSAGES_PAGE_SIZE = 20;

function readCachedJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeCachedJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

function clearCachedSession(): void {
  try {
    localStorage.removeItem(LAST_UID_KEY);
    localStorage.removeItem(LAST_USER_KEY);
    localStorage.removeItem(LAST_CHATS_KEY);
    localStorage.removeItem(LAST_PRIVACY_KEY);
  } catch {
    // ignore
  }
}

export interface OxmiDatabase {
  currentUid: string | null;
  users: Record<string, AppUser>;
  privateData: Record<string, PrivateUserData>;
  presence: Record<string, UserPresence>;
  followers: Record<string, string[]>;
  following: Record<string, string[]>;
  chats: Record<string, ChatConversation>;
  messages: Record<string, ChatMessage[]>;
  notifications: Record<string, AppNotification[]>;
  privacySettings: Record<string, ChatPrivacySettings>;
}

const EMPTY_PRIVACY: ChatPrivacySettings = {
  lockedChats: {},
  hiddenChats: {},
  hiddenUsers: {},
  blockedUsers: {},
  clearedChats: {},
  deletedMessages: {},
};

const EMPTY_DB: OxmiDatabase = {
  currentUid: null,
  users: {},
  privateData: {},
  presence: {},
  followers: {},
  following: {},
  chats: {},
  messages: {},
  notifications: {},
  privacySettings: {},
};

function friendlyWriteError(err: unknown, fallback: string): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  const msg = err instanceof Error ? err.message : '';
  if (code === 'permission-denied' || msg.toLowerCase().includes('permission')) {
    return 'Permission denied by Firestore rules. Please check database rules.';
  }
  if (code === 'unavailable' || msg.toLowerCase().includes('offline')) {
    return 'You appear to be offline. Check your internet connection.';
  }
  if (code === 'not-found') {
    return 'Document not found. Please refresh and try again.';
  }
  if (msg && !msg.startsWith('{')) return msg;
  return fallback;
}

function toMillis(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'object' && val !== null && 'toMillis' in val && typeof (val as { toMillis: unknown }).toMillis === 'function') {
    try {
      return (val as { toMillis: () => number }).toMillis();
    } catch {
      return 0;
    }
  }
  if (typeof val === 'object' && val !== null && 'seconds' in val) {
    const secs = Number((val as { seconds?: unknown }).seconds ?? 0);
    return Number.isFinite(secs) ? secs * 1000 : 0;
  }
  if (typeof val === 'string') {
    const parsed = Date.parse(val);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function mapUserDoc(uid: string, data: Record<string, unknown>): AppUser {
  return {
    uid: String(data.uid || uid),
    fullName: String(data.fullName || data.name || 'OXMI User'),
    username: String(data.username || 'user').toLowerCase(),
    photoUrl: String(data.photoUrl || ''),
    bio: String(data.bio || ''),
    followersCount: Number(data.followersCount ?? 0),
    followingCount: Number(data.followingCount ?? 0),
    createdAt: toMillis(data.createdAt),
    updatedAt: toMillis(data.updatedAt),
  };
}

function mapChatDoc(chatId: string, data: Record<string, unknown>): ChatConversation {
  const rawParticipants = Array.isArray(data.participants) ? data.participants.map(String) : [];
  const rawMeta = (data.participantMeta ?? {}) as Record<string, Record<string, unknown>>;
  const participantMeta: ChatConversation['participantMeta'] = {};
  Object.entries(rawMeta).forEach(([k, v]) => {
    participantMeta[k] = {
      uid: String(v?.uid || k),
      fullName: String(v?.fullName || v?.name || 'OXMI User'),
      username: String(v?.username || 'user'),
      photoUrl: String(v?.photoUrl || ''),
    };
  });

  const rawUnread = (data.unreadCounts ?? {}) as Record<string, unknown>;
  const unreadCounts: Record<string, number> = {};
  Object.entries(rawUnread).forEach(([k, v]) => {
    unreadCounts[k] = Number(v ?? 0);
  });

  const rawPinned = data.pinnedMessage as Record<string, unknown> | null | undefined;
  const pinnedMessage =
    rawPinned && rawPinned.messageId
      ? {
          messageId: String(rawPinned.messageId),
          text: String(rawPinned.text || ''),
          senderId: String(rawPinned.senderId || ''),
          senderName: String(rawPinned.senderName || 'User'),
          pinnedBy: String(rawPinned.pinnedBy || ''),
          pinnedAt: toMillis(rawPinned.pinnedAt),
        }
      : null;

  return {
    chatId: String(data.chatId || chatId),
    participants: rawParticipants,
    participantMeta,
    lastMessage: String(data.lastMessage || ''),
    lastMessageId: String(data.lastMessageId || ''),
    lastMessageSenderId: String(data.lastMessageSenderId || ''),
    lastMessageAt: toMillis(data.lastMessageAt),
    unreadCounts,
    pinnedMessage,
    disappearingMode: (data.disappearingMode as DisappearingMode) || '28d',
    disappearingUpdatedBy: data.disappearingUpdatedBy ? String(data.disappearingUpdatedBy) : undefined,
    disappearingUpdatedAt: data.disappearingUpdatedAt ? toMillis(data.disappearingUpdatedAt) : undefined,
  };
}

function mapMessageDoc(chatId: string, msgId: string, data: Record<string, unknown>): ChatMessage {
  const reactionsRaw = (data.reactions ?? {}) as Record<string, unknown>;
  const reactions: Record<string, string> = {};
  Object.entries(reactionsRaw).forEach(([k, v]) => {
    if (typeof v === 'string' && v) reactions[k] = v;
  });

  return {
    id: String(data.id || msgId),
    chatId: String(data.chatId || chatId),
    senderId: String(data.senderId || ''),
    recipientId: String(data.recipientId || ''),
    text: String(data.text || ''),
    createdAt: toMillis(data.createdAt) || Date.now(),
    expiresAt: data.expiresAt ? toMillis(data.expiresAt) : undefined,
    seenAt: data.seenAt ? toMillis(data.seenAt) : undefined,
    disappearingMode: (data.disappearingMode as DisappearingMode) || '28d',
    readBy: Array.isArray(data.readBy) ? data.readBy.map(String) : [],
    replyToMessageId: data.replyToMessageId ? String(data.replyToMessageId) : undefined,
    replyToText: data.replyToText ? String(data.replyToText) : undefined,
    replyToSenderId: data.replyToSenderId ? String(data.replyToSenderId) : undefined,
    replyToSenderName: data.replyToSenderName ? String(data.replyToSenderName) : undefined,
    isEdited: Boolean(data.isEdited),
    editedAt: data.editedAt ? toMillis(data.editedAt) : undefined,
    isUnsent: Boolean(data.isUnsent),
    unsentAt: data.unsentAt ? toMillis(data.unsentAt) : undefined,
    deletedFor: Array.isArray(data.deletedFor) ? data.deletedFor.map(String) : [],
    reactions,
  };
}

function mapNotificationDoc(id: string, data: Record<string, unknown>): AppNotification {
  return {
    id,
    type: data.type === 'follow' ? 'follow' : 'message',
    senderId: String(data.senderId || ''),
    senderName: String(data.senderName || 'OXMI User'),
    senderUsername: String(data.senderUsername || 'user'),
    senderPhotoUrl: String(data.senderPhotoUrl || ''),
    chatId: data.chatId ? String(data.chatId) : undefined,
    preview: String(data.preview || ''),
    messageCount: Number(data.messageCount ?? 1),
    isRead: Boolean(data.isRead),
    createdAt: toMillis(data.createdAt) || Date.now(),
    expiresAt: data.expiresAt ? toMillis(data.expiresAt) : undefined,
  };
}

export interface RegisterPayload {
  fullName: string;
  username: string;
  dateOfBirth: string;
  phoneNumber: string;
  email: string;
  password: string;
  address: string;
}

export interface OxmiContextValue {
  db: OxmiDatabase;
  authReady: boolean;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  currentUid: string | null;
  currentUser: AppUser | null;
  privacy: ChatPrivacySettings;
  unreadChatsCount: number;
  unreadNotifsCount: number;
  typingPeers: Record<string, boolean>;
  setLocalTyping: (chatId: string, isTyping: boolean) => void;
  watchChat: (chatId: string | null) => void;

  // Auth
  login: (email: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  isUsernameAvailable: (username: string, excludeUid?: string) => Promise<boolean>;

  // Users & Social
  getUser: (uid: string) => AppUser | undefined;
  fetchUser: (uid: string) => Promise<AppUser | null>;
  getPrivateInfo: (uid: string) => PrivateUserData | undefined;
  updateProfile: (data: {
    fullName: string;
    username: string;
    bio: string;
    photoUrl: string;
    phoneNumber?: string;
    dateOfBirth?: string;
    address?: string;
  }) => Promise<void>;
  isFollowing: (targetUid: string) => boolean;
  toggleFollow: (targetUid: string) => Promise<void>;
  getFollowers: (uid: string) => AppUser[];
  getFollowing: (uid: string) => AppUser[];
  loadConnections: (uid: string) => Promise<void>;
  suggestedUsers: AppUser[];
  searchUsers: (query: string) => AppUser[];

  // Privacy helpers
  isUserHidden: (targetUid: string) => boolean;
  isChatLocked: (chatId: string) => boolean;
  isBlockedByMe: (targetUid: string) => boolean;
  verifyChatLockPassword: (chatId: string, password: string) => boolean;
  matchingHiddenUserIds: (query: string) => string[];
  lockChat: (chatId: string, password: string) => Promise<void>;
  unlockChat: (chatId: string) => Promise<void>;
  hideProfile: (peerUid: string, password: string) => Promise<void>;
  blockUser: (targetUid: string) => Promise<void>;
  unblockUser: (targetUid: string) => Promise<void>;

  // Chats & Messages
  visibleConversations: ChatConversation[];
  ensureConversation: (peerUid: string) => Promise<string>;
  getMessages: (chatId: string) => ChatMessage[];
  loadOlderMessages: (chatId: string) => Promise<number>;
  hasMoreMessages: (chatId: string) => boolean;
  isLoadingOlderMessages: (chatId: string) => boolean;
  sendMessage: (
    chatId: string,
    peerUid: string,
    text: string,
    replyTo?: ChatMessage | null
  ) => Promise<void>;
  editMessage: (chatId: string, messageId: string, newText: string) => Promise<void>;
  unsendMessage: (chatId: string, messageId: string) => Promise<void>;
  deleteMessageForMe: (chatId: string, messageId: string) => Promise<void>;
  toggleReaction: (chatId: string, messageId: string, emoji: string) => Promise<void>;
  pinMessage: (chatId: string, message: ChatMessage) => Promise<void>;
  unpinMessage: (chatId: string) => Promise<void>;
  setDisappearingMode: (chatId: string, mode: DisappearingMode) => Promise<void>;
  markChatRead: (chatId: string) => Promise<void>;
  clearChatForMe: (chatId: string) => Promise<void>;
  flushAfterViewMessages: (chatId: string, viewedIds: string[]) => Promise<void>;

  // Notifications
  visibleNotifications: AppNotification[];
  markNotificationRead: (id: string) => Promise<void>;
  markChatNotificationRead: (chatId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;

  // Toast
  toast: { id: number; message: string; type: 'info' | 'error' | 'success' } | null;
  showToast: (message: string, type?: 'info' | 'error' | 'success') => void;
  dismissToast: () => void;
}

const OxmiContext = createContext<OxmiContextValue | null>(null);

export function OxmiProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<OxmiDatabase>(EMPTY_DB);
  const [authReady, setAuthReady] = useState(false);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'light' ? 'light' : 'dark';
  });
  const [typingPeers, setTypingPeers] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<OxmiContextValue['toast']>(null);
  const typingTimerRef = useRef<number | null>(null);
  const pendingMessagesRef = useRef<Record<string, ChatMessage[]>>({});
  const olderMessagesRef = useRef<Record<string, ChatMessage[]>>({});
  const oldestCursorRef = useRef<Record<string, QueryDocumentSnapshot | null>>({});
  const loadingOlderRef = useRef<Record<string, boolean>>({});
  const confirmedChatIdsRef = useRef<Set<string>>(new Set());
  const lastPurgeByChatRef = useRef<Record<string, number>>({});
  const shownListenerErrorRef = useRef<Set<string>>(new Set());
  const purgeExpiredRef = useRef<((chatId: string, loadedMsgs?: ChatMessage[]) => Promise<void>) | null>(null);
  const [hasMoreByChat, setHasMoreByChat] = useState<Record<string, boolean>>({});
  const [loadingOlderByChat, setLoadingOlderByChat] = useState<Record<string, boolean>>({});
  const dbRef = useRef<OxmiDatabase>(db);
  useEffect(() => {
    dbRef.current = db;
  }, [db]);

  // Purge any leftover mock localStorage database from previous versions
  useEffect(() => {
    try {
      localStorage.removeItem(LEGACY_MOCK_DB_KEY);
    } catch {
      // ignore
    }
    void testFirestoreConnection();
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const showToast = useCallback(
    (message: string, type: 'info' | 'error' | 'success' = 'info') => {
      const id = Date.now();
      setToast({ id, message, type });
      window.setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, 3400);
    },
    []
  );

  const dismissToast = useCallback(() => setToast(null), []);
  const toggleTheme = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);

  // Auth state listener (real Firebase Authentication + persistent offline session)
  useEffect(() => {
    let settled = false;

    const hydrateCachedSession = (uid: string) => {
      const cachedUser = readCachedJson<AppUser>(LAST_USER_KEY);
      const cachedChats = readCachedJson<Record<string, ChatConversation>>(LAST_CHATS_KEY);
      const cachedPrivacy = readCachedJson<ChatPrivacySettings>(LAST_PRIVACY_KEY);
      setDb((prev) => ({
        ...prev,
        currentUid: uid,
        users:
          cachedUser && cachedUser.uid === uid
            ? { ...prev.users, [uid]: cachedUser }
            : prev.users,
        chats:
          cachedChats && Object.keys(prev.chats).length === 0 ? cachedChats : prev.chats,
        privacySettings:
          cachedPrivacy && !prev.privacySettings[uid]
            ? { ...prev.privacySettings, [uid]: cachedPrivacy }
            : prev.privacySettings,
      }));
    };

    // If launching without internet with a previously logged-in account, open immediately
    const initialLastUid = localStorage.getItem(LAST_UID_KEY);
    if (initialLastUid && typeof navigator !== 'undefined' && !navigator.onLine) {
      hydrateCachedSession(initialLastUid);
      setAuthReady(true);
    }

    const fallbackTimer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      const lastUid = localStorage.getItem(LAST_UID_KEY);
      if (lastUid && !navigator.onLine) {
        hydrateCachedSession(lastUid);
      }
      setAuthReady(true);
    }, navigator.onLine ? 3000 : 200);

    const unsub = onAuthStateChanged(auth, (fbUser) => {
      settled = true;
      window.clearTimeout(fallbackTimer);
      if (!fbUser) {
        const lastUid = localStorage.getItem(LAST_UID_KEY);
        if (!navigator.onLine && lastUid) {
          // Offline boot: keep the logged-in user inside the app until explicit logout
          hydrateCachedSession(lastUid);
          setAuthReady(true);
          return;
        }
        clearCachedSession();
        pendingMessagesRef.current = {};
        olderMessagesRef.current = {};
        oldestCursorRef.current = {};
        loadingOlderRef.current = {};
        confirmedChatIdsRef.current.clear();
        lastPurgeByChatRef.current = {};
        shownListenerErrorRef.current.clear();
        setHasMoreByChat({});
        setLoadingOlderByChat({});
        setDb({ ...EMPTY_DB, currentUid: null });
        setTypingPeers({});
        setActiveChatId(null);
      } else {
        try {
          localStorage.setItem(LAST_UID_KEY, fbUser.uid);
        } catch {
          // ignore
        }
        const cachedUser = readCachedJson<AppUser>(LAST_USER_KEY);
        const cachedChats = readCachedJson<Record<string, ChatConversation>>(LAST_CHATS_KEY);
        const cachedPrivacy = readCachedJson<ChatPrivacySettings>(LAST_PRIVACY_KEY);
        setDb((prev) => ({
          ...EMPTY_DB,
          currentUid: fbUser.uid,
          users:
            prev.currentUid === fbUser.uid
              ? prev.users
              : cachedUser && cachedUser.uid === fbUser.uid
                ? { [fbUser.uid]: cachedUser }
                : {},
          chats:
            prev.currentUid === fbUser.uid
              ? prev.chats
              : cachedChats ?? {},
          privacySettings:
            prev.currentUid === fbUser.uid
              ? prev.privacySettings
              : cachedPrivacy
                ? { [fbUser.uid]: cachedPrivacy }
                : {},
        }));
      }
      setAuthReady(true);
    });
    return () => {
      window.clearTimeout(fallbackTimer);
      unsub();
    };
  }, []);

  const currentUid = db.currentUid;
  const currentUser = currentUid ? db.users[currentUid] ?? null : null;
  const privacy = (currentUid && db.privacySettings[currentUid]) || EMPTY_PRIVACY;

  // Real-time listeners gated on authenticated user
  useEffect(() => {
    if (!authReady || !currentUid) return;

    const unsubs: Array<() => void> = [];

    // 1) Users directory (bounded for quota efficiency)
    const usersQuery = query(collection(firestore, 'users'), limit(100));
    unsubs.push(
      onSnapshot(
        usersQuery,
        (snap) => {
          const nextUsers: Record<string, AppUser> = {};
          snap.forEach((d) => {
            nextUsers[d.id] = mapUserDoc(d.id, d.data() as Record<string, unknown>);
          });
          setDb((prev) => ({ ...prev, users: nextUsers }));
          if (nextUsers[currentUid]) {
            writeCachedJson(LAST_USER_KEY, nextUsers[currentUid]);
          }
        },
        (err) => {
          try {
            handleFirestoreError(err, OperationType.LIST, 'users');
          } catch {
            // Logged structured error cleanly
          }
        }
      )
    );

    // 2) Current user's private info
    const privPath = `users/${currentUid}/private/data`;
    unsubs.push(
      onSnapshot(
        doc(firestore, 'users', currentUid, 'private', 'data'),
        (snap) => {
          if (!snap.exists()) return;
          const data = snap.data() as Record<string, unknown>;
          setDb((prev) => ({
            ...prev,
            privateData: {
              ...prev.privateData,
              [currentUid]: {
                email: String(data.email || auth.currentUser?.email || ''),
                phoneNumber: String(data.phoneNumber || ''),
                dateOfBirth: String(data.dateOfBirth || ''),
                address: String(data.address || ''),
              },
            },
          }));
        },
        (err) => {
          try {
            handleFirestoreError(err, OperationType.GET, privPath);
          } catch {
            // Logged cleanly
          }
        }
      )
    );

    // 3) Current user's privacy settings (locked/hidden/blocked)
    const privacyPath = `users/${currentUid}/privacy/settings`;
    unsubs.push(
      onSnapshot(
        doc(firestore, 'users', currentUid, 'privacy', 'settings'),
        (snap) => {
          const data = snap.exists() ? (snap.data() as Partial<ChatPrivacySettings>) : {};
          const nextPriv: ChatPrivacySettings = {
            lockedChats: (data.lockedChats ?? {}) as Record<string, string>,
            hiddenChats: (data.hiddenChats ?? {}) as Record<string, string>,
            hiddenUsers: (data.hiddenUsers ?? {}) as Record<string, string>,
            blockedUsers: (data.blockedUsers ?? {}) as Record<string, boolean>,
            clearedChats: (data.clearedChats ?? {}) as Record<string, number>,
            deletedMessages: (data.deletedMessages ?? {}) as Record<string, string[]>,
          };
          writeCachedJson(LAST_PRIVACY_KEY, nextPriv);
          setDb((prev) => ({
            ...prev,
            privacySettings: {
              ...prev.privacySettings,
              [currentUid]: nextPriv,
            },
          }));
        },
        (err) => {
          try {
            handleFirestoreError(err, OperationType.GET, privacyPath);
          } catch {
            // Logged cleanly
          }
        }
      )
    );

    // 4) Current user's following & followers (auto-hydrate missing user profiles!)
    unsubs.push(
      onSnapshot(
        query(collection(firestore, 'users', currentUid, 'following'), limit(200)),
        (snap) => {
          const ids = snap.docs.map((d) => d.id);
          setDb((prev) => ({ ...prev, following: { ...prev.following, [currentUid]: ids } }));
          const missing = snap.docs.filter((d) => d.id).map((d) => ({
            id: d.id,
            data: d.data() as Record<string, unknown>,
          }));
          if (missing.length > 0) {
            void Promise.allSettled(
              missing.slice(0, 60).map(async ({ id, data }) => {
                const docSnap = await getDoc(doc(firestore, 'users', id));
                if (docSnap.exists()) {
                  return mapUserDoc(id, docSnap.data() as Record<string, unknown>);
                }
                if (typeof data.fullName === 'string' && data.fullName.trim()) {
                  return mapUserDoc(id, {
                    uid: id,
                    fullName: data.fullName,
                    username: data.username ?? 'user',
                    photoUrl: data.photoUrl ?? '',
                  });
                }
                return null;
              })
            ).then((results) => {
              const fetched: Record<string, AppUser> = {};
              for (const r of results) {
                if (r.status === 'fulfilled' && r.value) fetched[r.value.uid] = r.value;
              }
              if (Object.keys(fetched).length > 0) {
                setDb((prev) => ({ ...prev, users: { ...prev.users, ...fetched } }));
              }
            });
          }
        },
        () => {
          // Non-fatal if subcollection missing
        }
      )
    );
    unsubs.push(
      onSnapshot(
        query(collection(firestore, 'users', currentUid, 'followers'), limit(200)),
        (snap) => {
          const ids = snap.docs.map((d) => d.id);
          setDb((prev) => ({
            ...prev,
            followers: {
              ...prev.followers,
              [currentUid]: Array.from(new Set([...(prev.followers[currentUid] ?? []), ...ids])),
            },
          }));
          if (snap.docs.length > 0) {
            void Promise.allSettled(
              snap.docs.slice(0, 60).map(async (d) => {
                const id = d.id;
                const data = d.data() as Record<string, unknown>;
                const docSnap = await getDoc(doc(firestore, 'users', id));
                if (docSnap.exists()) {
                  return mapUserDoc(id, docSnap.data() as Record<string, unknown>);
                }
                if (typeof data.fullName === 'string' && data.fullName.trim()) {
                  return mapUserDoc(id, {
                    uid: id,
                    fullName: data.fullName,
                    username: data.username ?? 'user',
                    photoUrl: data.photoUrl ?? '',
                  });
                }
                return null;
              })
            ).then((results) => {
              const fetched: Record<string, AppUser> = {};
              for (const r of results) {
                if (r.status === 'fulfilled' && r.value) fetched[r.value.uid] = r.value;
              }
              if (Object.keys(fetched).length > 0) {
                setDb((prev) => ({ ...prev, users: { ...prev.users, ...fetched } }));
              }
            });
          }
        },
        () => {
          // Non-fatal if subcollection missing
        }
      )
    );

    // 5) Real-time conversations list
    const chatsQuery = query(
      collection(firestore, 'chats'),
      where('participants', 'array-contains', currentUid),
      limit(60)
    );
    unsubs.push(
      onSnapshot(
        chatsQuery,
        (snap) => {
          const nextChats: Record<string, ChatConversation> = {};
          snap.forEach((d) => {
            nextChats[d.id] = mapChatDoc(d.id, d.data() as Record<string, unknown>);
          });
          writeCachedJson(LAST_CHATS_KEY, nextChats);
          setDb((prev) => ({ ...prev, chats: nextChats }));
        },
        (err) => {
          try {
            handleFirestoreError(err, OperationType.LIST, 'chats');
          } catch {
            // Logged cleanly
          }
          const code =
            typeof err === 'object' && err !== null && 'code' in err
              ? String((err as { code?: unknown }).code ?? '')
              : '';
          if (code === 'permission-denied' && !shownListenerErrorRef.current.has('chats')) {
            shownListenerErrorRef.current.add('chats');
            showToast('Chat sync blocked by Firestore rules.', 'error');
          }
        }
      )
    );

    // 6) Notifications
    const notifsQuery = query(
      collection(firestore, 'users', currentUid, 'notifications'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    unsubs.push(
      onSnapshot(
        notifsQuery,
        (snap) => {
          const items = snap.docs.map((d) =>
            mapNotificationDoc(d.id, d.data() as Record<string, unknown>)
          );
          setDb((prev) => ({
            ...prev,
            notifications: { ...prev.notifications, [currentUid]: items },
          }));
        },
        () => {
          // Non-fatal if index not created yet
        }
      )
    );

    // 7) Realtime Database presence (online/lastSeen + onDisconnect)
    try {
      const myPresenceRef = rtdbRef(rtdb, `presence/${currentUid}`);
      const connectedRef = rtdbRef(rtdb, '.info/connected');
      const unsubConn = onValue(connectedRef, (snap) => {
        if (snap.val() === true) {
          void onDisconnect(myPresenceRef).set({
            isOnline: false,
            lastSeen: rtdbServerTimestamp(),
          });
          void rtdbSet(myPresenceRef, {
            isOnline: true,
            lastSeen: rtdbServerTimestamp(),
          });
        }
      });
      unsubs.push(unsubConn);

      const allPresenceRef = rtdbRef(rtdb, 'presence');
      const unsubPresence = onValue(
        allPresenceRef,
        (snap) => {
          const raw = (snap.val() ?? {}) as Record<string, { isOnline?: boolean; lastSeen?: number }>;
          const mapped: Record<string, UserPresence> = {};
          Object.entries(raw).forEach(([uid, val]) => {
            mapped[uid] = {
              isOnline: Boolean(val?.isOnline),
              lastSeen: Number(val?.lastSeen ?? 0),
            };
          });
          setDb((prev) => ({ ...prev, presence: mapped }));
        },
        () => {
          // ignore if RTDB rules restrict root read
        }
      );
      unsubs.push(unsubPresence);
    } catch {
      // Non-fatal if RTDB unavailable
    }

    return () => {
      unsubs.forEach((u) => {
        try {
          u();
        } catch {
          // ignore
        }
      });
    };
  }, [authReady, currentUid]);

  // Real-time message & typing listeners for the currently open chat room
  useEffect(() => {
    if (!authReady || !currentUid || !activeChatId) return;

    // Only listen to the 20 MOST RECENT messages to minimize Firestore reads.
    // Older messages load lazily via loadOlderMessages() when the user scrolls up.
    const msgQuery = query(
      collection(firestore, 'chats', activeChatId, 'messages'),
      orderBy('createdAt', 'desc'),
      limit(MESSAGES_PAGE_SIZE)
    );
    const unsubMsgs = onSnapshot(
      msgQuery,
      (snap) => {
        const remoteList = snap.docs
          .map((d) =>
            mapMessageDoc(
              activeChatId,
              d.id,
              d.data({ serverTimestamps: 'estimate' }) as Record<string, unknown>
            )
          )
          .reverse();
        const remoteIds = new Set(remoteList.map((m) => m.id));

        // Seed pagination cursor & hasMore only if user hasn't already loaded older pages
        const hasLoadedOlder = (olderMessagesRef.current[activeChatId]?.length ?? 0) > 0;
        if (!hasLoadedOlder) {
          oldestCursorRef.current[activeChatId] =
            snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
          setHasMoreByChat((prev) => ({
            ...prev,
            [activeChatId]: snap.docs.length >= MESSAGES_PAGE_SIZE,
          }));
        }

        // Remove any older cached messages that are now part of the latest live 20
        const olderCached = (olderMessagesRef.current[activeChatId] ?? []).filter(
          (om) => !remoteIds.has(om.id)
        );
        olderMessagesRef.current[activeChatId] = olderCached;

        const remainingPending = (pendingMessagesRef.current[activeChatId] ?? []).filter(
          (pm) => !remoteIds.has(pm.id)
        );
        pendingMessagesRef.current[activeChatId] = remainingPending;

        const merged = [...olderCached, ...remoteList, ...remainingPending].sort(
          (a, b) => a.createdAt - b.createdAt
        );
        setDb((prev) => ({
          ...prev,
          messages: { ...prev.messages, [activeChatId]: merged },
        }));

        // Automatically purge expired (24h/7d/28d) & completed after_view docs from Firestore
        void purgeExpiredRef.current?.(activeChatId, remoteList);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, `chats/${activeChatId}/messages`);
        } catch {
          // Logged cleanly
        }
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code ?? '')
            : '';
        if (code === 'permission-denied' && !shownListenerErrorRef.current.has(`msgs:${activeChatId}`)) {
          shownListenerErrorRef.current.add(`msgs:${activeChatId}`);
          showToast('Messages blocked by Firestore rules.', 'error');
        }
      }
    );

    let unsubTyping: (() => void) | null = null;
    try {
      const typingRef = rtdbRef(rtdb, `typing/${activeChatId}`);
      unsubTyping = onValue(
        typingRef,
        (snap) => {
          const val = (snap.val() ?? {}) as Record<string, boolean>;
          setTypingPeers((prev) => {
            const next = { ...prev };
            Object.keys(next).forEach((k) => {
              if (k.startsWith(`${activeChatId}:`)) delete next[k];
            });
            Object.entries(val).forEach(([uid, isTyping]) => {
              if (uid !== currentUid && isTyping) {
                next[`${activeChatId}:${uid}`] = true;
              }
            });
            return next;
          });
        },
        () => {
          // ignore if RTDB typing path restricted
        }
      );
    } catch {
      // ignore
    }

    return () => {
      unsubMsgs();
      unsubTyping?.();
    };
  }, [authReady, currentUid, activeChatId]);

  const watchChat = useCallback((chatId: string | null) => {
    setActiveChatId(chatId);
  }, []);

  const isUsernameAvailable = useCallback(async (username: string, excludeUid?: string) => {
    const norm = Validators.normalizeUsername(username);
    if (!Validators.isValidUsernameFormat(norm)) return false;

    try {
      const unameSnap = await getDoc(doc(firestore, 'usernames', norm));
      if (unameSnap.exists()) {
        const owner = String((unameSnap.data() as { uid?: string }).uid || '');
        if (!excludeUid || owner !== excludeUid) return false;
      }
    } catch {
      // Fall through to users query check
    }

    try {
      const q = query(collection(firestore, 'users'), where('username', '==', norm), limit(2));
      const snap = await getDocs(q);
      const conflict = snap.docs.some((d) => d.id !== excludeUid);
      return !conflict;
    } catch {
      return !Object.values(db.users).some(
        (u) => u.uid !== excludeUid && u.username.toLowerCase() === norm
      );
    }
  }, [db.users]);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const cleanEmail = Validators.sanitizeEmail(email).toLowerCase();
      await signInWithEmailAndPassword(auth, cleanEmail, password);
    } catch (err) {
      throw new Error(friendlyAuthError(err));
    }
  }, []);

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const normUsername = Validators.normalizeUsername(payload.username);
      const normEmail = payload.email.trim().toLowerCase();
      if (!Validators.isValidUsernameFormat(normUsername)) {
        throw new Error('Invalid username');
      }
      const available = await isUsernameAvailable(normUsername);
      if (!available) {
        throw new Error('Username already taken');
      }

      let uid = '';
      try {
        const cred = await createUserWithEmailAndPassword(auth, normEmail, payload.password);
        uid = cred.user.uid;
        await firebaseUpdateAuthProfile(cred.user, { displayName: payload.fullName.trim() });
      } catch (err) {
        throw new Error(friendlyAuthError(err));
      }

      const now = Date.now();
      const userDoc: AppUser = {
        uid,
        fullName: payload.fullName.trim(),
        username: normUsername,
        photoUrl: '',
        bio: '',
        followersCount: 0,
        followingCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      const privDoc: PrivateUserData = {
        email: normEmail,
        phoneNumber: payload.phoneNumber.trim(),
        dateOfBirth: payload.dateOfBirth,
        address: payload.address.trim(),
      };

      try {
        const batch = writeBatch(firestore);
        batch.set(doc(firestore, 'users', uid), {
          ...userDoc,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(firestore, 'usernames', normUsername), {
          uid,
          createdAt: serverTimestamp(),
        });
        batch.set(doc(firestore, 'users', uid, 'private', 'data'), {
          ...privDoc,
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(firestore, 'users', uid, 'privacy', 'settings'), EMPTY_PRIVACY);
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
      }
    },
    [isUsernameAvailable]
  );

  const logout = useCallback(async () => {
    clearCachedSession();
    const uid = auth.currentUser?.uid;
    if (uid) {
      try {
        await rtdbSet(rtdbRef(rtdb, `presence/${uid}`), {
          isOnline: false,
          lastSeen: rtdbServerTimestamp(),
        });
      } catch {
        // ignore
      }
    }
    await signOut(auth);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim().toLowerCase());
    } catch (err) {
      throw new Error(friendlyAuthError(err));
    }
  }, []);

  const getUser = useCallback((uid: string) => db.users[uid], [db.users]);
  const fetchUser = useCallback(async (uid: string): Promise<AppUser | null> => {
    if (!uid) return null;
    const cached = dbRef.current.users[uid];
    try {
      const snap = await getDoc(doc(firestore, 'users', uid));
      if (snap.exists()) {
        const mapped = mapUserDoc(uid, snap.data() as Record<string, unknown>);
        setDb((prev) => ({
          ...prev,
          users: { ...prev.users, [uid]: mapped },
        }));
        return mapped;
      }
    } catch {
      // Fall back to cached/chat meta below
    }
    if (cached) return cached;
    for (const chat of Object.values(dbRef.current.chats)) {
      const meta = chat.participantMeta?.[uid];
      if (meta && meta.fullName) {
        const mapped = mapUserDoc(uid, {
          uid,
          fullName: meta.fullName,
          username: meta.username || 'user',
          photoUrl: meta.photoUrl || '',
        });
        setDb((prev) => ({
          ...prev,
          users: { ...prev.users, [uid]: mapped },
        }));
        return mapped;
      }
    }
    return null;
  }, []);
  const getPrivateInfo = useCallback((uid: string) => db.privateData[uid], [db.privateData]);

  const updateProfile = useCallback(
    async (data: {
      fullName: string;
      username: string;
      bio: string;
      photoUrl: string;
      phoneNumber?: string;
      dateOfBirth?: string;
      address?: string;
    }) => {
      if (!currentUid || !currentUser) return;
      const normUsername = Validators.normalizeUsername(data.username);
      if (!Validators.isValidUsernameFormat(normUsername)) {
        throw new Error('Invalid username');
      }
      const oldUsername = currentUser.username.toLowerCase();
      if (normUsername !== oldUsername) {
        const avail = await isUsernameAvailable(normUsername, currentUid);
        if (!avail) throw new Error('Username already taken');
      }

      const fullName = data.fullName.trim();
      const bio = data.bio.trim();

      try {
        const batch = writeBatch(firestore);
        batch.set(
          doc(firestore, 'users', currentUid),
          {
            uid: currentUid,
            fullName,
            username: normUsername,
            bio,
            photoUrl: data.photoUrl,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );

        if (normUsername !== oldUsername) {
          batch.set(doc(firestore, 'usernames', normUsername), {
            uid: currentUid,
            updatedAt: serverTimestamp(),
          });
          if (oldUsername) {
            batch.delete(doc(firestore, 'usernames', oldUsername));
          }
        }

        const priv = db.privateData[currentUid];
        batch.set(
          doc(firestore, 'users', currentUid, 'private', 'data'),
          {
            email: priv?.email || auth.currentUser?.email || '',
            phoneNumber: data.phoneNumber ?? priv?.phoneNumber ?? '',
            dateOfBirth: data.dateOfBirth ?? priv?.dateOfBirth ?? '',
            address: data.address ?? priv?.address ?? '',
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );

        // Refresh participant metadata in active conversations
        Object.values(db.chats).forEach((c) => {
          if (c.participants.includes(currentUid)) {
            batch.update(doc(firestore, 'chats', c.chatId), {
              [`participantMeta.${currentUid}`]: {
                uid: currentUid,
                fullName,
                username: normUsername,
                photoUrl: data.photoUrl,
              },
            });
          }
        });

        await batch.commit();
        if (auth.currentUser) {
          await firebaseUpdateAuthProfile(auth.currentUser, { displayName: fullName });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${currentUid}`);
      }
    },
    [currentUid, currentUser, db.chats, db.privateData, isUsernameAvailable]
  );

  const isFollowing = useCallback(
    (targetUid: string) => {
      if (!currentUid) return false;
      return (db.following[currentUid] ?? []).includes(targetUid);
    },
    [currentUid, db.following]
  );

  const loadConnections = useCallback(async (uid: string) => {
    if (!uid) return;
    const followerIds = new Set<string>();
    const followingIds = new Set<string>();
    const fallbackSnapshots = new Map<string, Record<string, unknown>>();

    const [flRes, fgRes, cgRes] = await Promise.allSettled([
      getDocs(query(collection(firestore, 'users', uid, 'followers'), limit(200))),
      getDocs(query(collection(firestore, 'users', uid, 'following'), limit(200))),
      getDocs(query(collectionGroup(firestore, 'following'), where('uid', '==', uid), limit(200))),
    ]);

    const gotFollowers = flRes.status === 'fulfilled' || cgRes.status === 'fulfilled';
    const gotFollowing = fgRes.status === 'fulfilled';

    if (flRes.status === 'fulfilled') {
      flRes.value.docs.forEach((d) => {
        if (!d.id || d.id === uid) return;
        followerIds.add(d.id);
        fallbackSnapshots.set(d.id, d.data() as Record<string, unknown>);
      });
    }
    if (fgRes.status === 'fulfilled') {
      fgRes.value.docs.forEach((d) => {
        if (!d.id || d.id === uid) return;
        followingIds.add(d.id);
        fallbackSnapshots.set(d.id, d.data() as Record<string, unknown>);
      });
    }
    // Cross-collection discovery: finds followers even when cross-user writes to /followers were blocked!
    if (cgRes.status === 'fulfilled') {
      cgRes.value.docs.forEach((d) => {
        const parentUserId = d.ref.parent?.parent?.id;
        if (parentUserId && parentUserId !== uid) {
          followerIds.add(parentUserId);
        }
      });
    }

    // Collect participant metadata fallback from loaded chats
    const chatMetaMap = new Map<string, { fullName: string; username: string; photoUrl: string }>();
    for (const chat of Object.values(dbRef.current.chats)) {
      if (!chat.participantMeta) continue;
      for (const [metaUid, meta] of Object.entries(chat.participantMeta)) {
        if (meta?.fullName) {
          chatMetaMap.set(metaUid, {
            fullName: meta.fullName,
            username: meta.username || 'user',
            photoUrl: meta.photoUrl || '',
          });
        }
      }
    }

    const allIds = Array.from(new Set([...followerIds, ...followingIds]));
    const fetchedUsers: Record<string, AppUser> = {};

    const CHUNK_SIZE = 30;
    for (let i = 0; i < Math.min(allIds.length, 200); i += CHUNK_SIZE) {
      const chunk = allIds.slice(i, i + CHUNK_SIZE);
      const userResults = await Promise.allSettled(
        chunk.map(async (id) => {
          try {
            const snap = await getDoc(doc(firestore, 'users', id));
            if (snap.exists()) {
              return mapUserDoc(id, snap.data() as Record<string, unknown>);
            }
          } catch {
            // Fall through to metadata fallback
          }
          const fb = fallbackSnapshots.get(id);
          if (fb && typeof fb.fullName === 'string' && fb.fullName.trim()) {
            return mapUserDoc(id, {
              uid: id,
              fullName: fb.fullName,
              username: fb.username ?? 'user',
              photoUrl: fb.photoUrl ?? '',
            });
          }
          const chatMeta = chatMetaMap.get(id);
          if (chatMeta) {
            return mapUserDoc(id, {
              uid: id,
              fullName: chatMeta.fullName,
              username: chatMeta.username,
              photoUrl: chatMeta.photoUrl,
            });
          }
          return null;
        })
      );
      for (const r of userResults) {
        if (r.status === 'fulfilled' && r.value) {
          fetchedUsers[r.value.uid] = r.value;
        }
      }
    }

    const flList = Array.from(followerIds);
    const fgList = Array.from(followingIds);

    setDb((prev) => ({
      ...prev,
      users: Object.keys(fetchedUsers).length > 0 ? { ...prev.users, ...fetchedUsers } : prev.users,
      followers: gotFollowers ? { ...prev.followers, [uid]: flList } : prev.followers,
      following: gotFollowing ? { ...prev.following, [uid]: fgList } : prev.following,
    }));
  }, []);

  const toggleFollow = useCallback(
    async (targetUid: string) => {
      if (!currentUid || currentUid === targetUid) return;
      const myFollowRef = doc(firestore, 'users', currentUid, 'following', targetUid);
      const targetFollowerRef = doc(firestore, 'users', targetUid, 'followers', currentUid);
      const meRef = doc(firestore, 'users', currentUid);
      const targetRef = doc(firestore, 'users', targetUid);
      const currentlyFollowing = (db.following[currentUid] ?? []).includes(targetUid);
      const me = db.users[currentUid];

      // 1) Optimistic UI update immediately so Follow/Unfollow feels instantaneous
      const delta = currentlyFollowing ? -1 : 1;
      setDb((prev) => {
        const curFollowing = prev.following[currentUid] ?? [];
        const nextFollowing = currentlyFollowing
          ? curFollowing.filter((id) => id !== targetUid)
          : Array.from(new Set([...curFollowing, targetUid]));
        const curFollowers = prev.followers[targetUid] ?? [];
        const nextFollowers = currentlyFollowing
          ? curFollowers.filter((id) => id !== currentUid)
          : Array.from(new Set([...curFollowers, currentUid]));
        const nextUsers = { ...prev.users };
        if (nextUsers[currentUid]) {
          nextUsers[currentUid] = {
            ...nextUsers[currentUid],
            followingCount: Math.max(0, nextUsers[currentUid].followingCount + delta),
          };
        }
        if (nextUsers[targetUid]) {
          nextUsers[targetUid] = {
            ...nextUsers[targetUid],
            followersCount: Math.max(0, nextUsers[targetUid].followersCount + delta),
          };
        }
        return {
          ...prev,
          users: nextUsers,
          following: { ...prev.following, [currentUid]: nextFollowing },
          followers: { ...prev.followers, [targetUid]: nextFollowers },
        };
      });

      // 2) Primary write: current user's own following subcollection (never blocked by cross-user rules!)
      const targetUser = db.users[targetUid];
      try {
        if (currentlyFollowing) {
          await deleteDoc(myFollowRef);
        } else {
          await setDoc(myFollowRef, {
            uid: targetUid,
            fullName: targetUser?.fullName ?? '',
            username: targetUser?.username ?? '',
            photoUrl: targetUser?.photoUrl ?? '',
            createdAt: serverTimestamp(),
          });
        }
      } catch (err) {
        // Revert optimistic update if primary write actually failed
        setDb((prev) => {
          const curFollowing = prev.following[currentUid] ?? [];
          const revertedFollowing = currentlyFollowing
            ? Array.from(new Set([...curFollowing, targetUid]))
            : curFollowing.filter((id) => id !== targetUid);
          const nextUsers = { ...prev.users };
          if (nextUsers[currentUid]) {
            nextUsers[currentUid] = {
              ...nextUsers[currentUid],
              followingCount: Math.max(0, nextUsers[currentUid].followingCount - delta),
            };
          }
          if (nextUsers[targetUid]) {
            nextUsers[targetUid] = {
              ...nextUsers[targetUid],
              followersCount: Math.max(0, nextUsers[targetUid].followersCount - delta),
            };
          }
          return {
            ...prev,
            users: nextUsers,
            following: { ...prev.following, [currentUid]: revertedFollowing },
          };
        });
        try {
          handleFirestoreError(err, OperationType.WRITE, `users/${currentUid}/following/${targetUid}`);
        } catch {
          // logged
        }
        throw new Error(friendlyWriteError(err, 'Unable to update follow status.'));
      }

      // 3) Secondary independent best-effort writes (never roll back primary follow!)
      const secondary: Array<Promise<unknown>> = [
        currentlyFollowing
          ? deleteDoc(targetFollowerRef).catch(() => {})
          : setDoc(targetFollowerRef, {
              uid: currentUid,
              fullName: me?.fullName ?? auth.currentUser?.displayName ?? '',
              username: me?.username ?? '',
              photoUrl: me?.photoUrl ?? '',
              createdAt: serverTimestamp(),
            }).catch(() => {}),
        updateDoc(meRef, { followingCount: increment(delta) }).catch(() => {}),
        updateDoc(targetRef, { followersCount: increment(delta) }).catch(() => {}),
      ];
      if (!currentlyFollowing) {
        secondary.push(
          setDoc(doc(firestore, 'users', targetUid, 'notifications', `follow_${currentUid}`), {
            type: 'follow',
            senderId: currentUid,
            senderName: me?.fullName ?? auth.currentUser?.displayName ?? 'OXMI User',
            senderUsername: me?.username ?? 'user',
            senderPhotoUrl: me?.photoUrl ?? '',
            preview: '',
            messageCount: 1,
            isRead: false,
            createdAt: serverTimestamp(),
          }).catch(() => {})
        );
      }
      void Promise.allSettled(secondary);
    },
    [currentUid, db.following, db.users]
  );

  const getFollowers = useCallback(
    (uid: string) => {
      const seen = new Set<string>();
      const out: AppUser[] = [];
      for (const id of db.followers[uid] ?? []) {
        if (!id || id === uid || seen.has(id)) continue;
        const user = db.users[id];
        if (!user) continue;
        seen.add(id);
        out.push(user);
      }
      return out;
    },
    [db.followers, db.users]
  );

  const getFollowing = useCallback(
    (uid: string) => {
      const seen = new Set<string>();
      const out: AppUser[] = [];
      for (const id of db.following[uid] ?? []) {
        if (!id || id === uid || seen.has(id)) continue;
        const user = db.users[id];
        if (!user) continue;
        seen.add(id);
        out.push(user);
      }
      return out;
    },
    [db.following, db.users]
  );

  // Privacy helpers
  const isUserHidden = useCallback(
    (targetUid: string) => {
      if (!targetUid || !currentUid) return false;
      if (privacy.hiddenUsers[targetUid]) return true;
      const cid = createChatId(currentUid, targetUid);
      return Boolean(privacy.hiddenChats[cid]);
    },
    [currentUid, privacy]
  );

  const isChatLocked = useCallback((chatId: string) => Boolean(privacy.lockedChats[chatId]), [privacy]);
  const isBlockedByMe = useCallback(
    (targetUid: string) => Boolean(privacy.blockedUsers[targetUid]),
    [privacy]
  );

  const verifyChatLockPassword = useCallback(
    (chatId: string, password: string) => {
      const hash = privacy.lockedChats[chatId];
      if (!hash) return false;
      return PinHashHelper.verifySecret(password, hash);
    },
    [privacy]
  );

  const matchingHiddenUserIds = useCallback(
    (queryStr: string) => {
      const trimmed = queryStr.trim();
      if (trimmed.length < 4 || !currentUid) return [];
      const seen = new Set<string>();
      const out: string[] = [];
      Object.entries(privacy.hiddenUsers).forEach(([peerUid, hash]) => {
        if (PinHashHelper.verifySecret(trimmed, hash) && !seen.has(peerUid)) {
          seen.add(peerUid);
          out.push(peerUid);
        }
      });
      Object.entries(privacy.hiddenChats).forEach(([cid, hash]) => {
        if (!PinHashHelper.verifySecret(trimmed, hash)) return;
        const peer = extractPeerUidFromChatId(cid, currentUid);
        if (peer && !seen.has(peer)) {
          seen.add(peer);
          out.push(peer);
        }
      });
      return out;
    },
    [currentUid, privacy]
  );

  const savePrivacy = useCallback(
    async (next: ChatPrivacySettings) => {
      if (!currentUid) return;
      // Optimistic local update so lock/hide/block/clear apply instantly
      setDb((prev) => ({
        ...prev,
        privacySettings: {
          ...prev.privacySettings,
          [currentUid]: next,
        },
      }));
      try {
        await setDoc(doc(firestore, 'users', currentUid, 'privacy', 'settings'), next, { merge: true });
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.WRITE, `users/${currentUid}/privacy/settings`);
        } catch {
          // logged
        }
        throw new Error(friendlyWriteError(err, 'Unable to update privacy settings.'));
      }
    },
    [currentUid]
  );

  const lockChat = useCallback(
    async (chatId: string, password: string) => {
      const hash = PinHashHelper.hashSecret(password);
      await savePrivacy({ ...privacy, lockedChats: { ...privacy.lockedChats, [chatId]: hash } });
    },
    [privacy, savePrivacy]
  );

  const unlockChat = useCallback(
    async (chatId: string) => {
      const next = { ...privacy.lockedChats };
      delete next[chatId];
      await savePrivacy({ ...privacy, lockedChats: next });
    },
    [privacy, savePrivacy]
  );

  const hideProfile = useCallback(
    async (peerUid: string, password: string) => {
      if (!currentUid) return;
      const hash = PinHashHelper.hashSecret(password);
      const cid = createChatId(currentUid, peerUid);
      await savePrivacy({
        ...privacy,
        hiddenUsers: { ...privacy.hiddenUsers, [peerUid]: hash },
        hiddenChats: { ...privacy.hiddenChats, [cid]: hash },
      });
    },
    [currentUid, privacy, savePrivacy]
  );

  const blockUser = useCallback(
    async (targetUid: string) => {
      if (!currentUid) return;
      await savePrivacy({ ...privacy, blockedUsers: { ...privacy.blockedUsers, [targetUid]: true } });
      if ((db.following[currentUid] ?? []).includes(targetUid)) {
        await toggleFollow(targetUid);
      }
    },
    [currentUid, privacy, db.following, toggleFollow, savePrivacy]
  );

  const unblockUser = useCallback(
    async (targetUid: string) => {
      const next = { ...privacy.blockedUsers };
      delete next[targetUid];
      await savePrivacy({ ...privacy, blockedUsers: next });
    },
    [privacy, savePrivacy]
  );

  const suggestedUsers = useMemo(
    () =>
      Object.values(db.users).filter(
        (u) => u.uid !== currentUid && !isUserHidden(u.uid) && !isBlockedByMe(u.uid)
      ),
    [db.users, currentUid, isUserHidden, isBlockedByMe]
  );

  const searchUsers = useCallback(
    (qRaw: string) => {
      const q = qRaw.trim().toLowerCase();
      return Object.values(db.users).filter((u) => {
        if (u.uid === currentUid) return false;
        if (isUserHidden(u.uid)) return false;
        if (!q) return true;
        return u.fullName.toLowerCase().includes(q) || u.username.toLowerCase().includes(q);
      });
    },
    [db.users, currentUid, isUserHidden]
  );

  // Conversations & Messages
  const visibleConversations = useMemo(() => {
    if (!currentUid) return [];
    return Object.values(db.chats)
      .filter((c) => {
        if (!c.participants.includes(currentUid)) return false;
        const peerUid = c.participants.find((id) => id !== currentUid) ?? currentUid;
        if (privacy.hiddenChats[c.chatId] || isUserHidden(peerUid)) return false;
        return true;
      })
      .sort((a, b) => b.lastMessageAt - a.lastMessageAt);
  }, [db.chats, currentUid, privacy.hiddenChats, isUserHidden]);

  const unreadChatsCount = useMemo(() => {
    if (!currentUid) return 0;
    return visibleConversations.reduce((sum, c) => {
      const peerUid = c.participants.find((id) => id !== currentUid) ?? currentUid;
      if (privacy.blockedUsers[peerUid]) return sum;
      return sum + (c.unreadCounts[currentUid] ?? 0);
    }, 0);
  }, [visibleConversations, currentUid, privacy.blockedUsers]);

  const ensureConversation = useCallback(
    async (peerUid: string) => {
      if (!currentUid || !peerUid || peerUid === currentUid) return '';
      const chatId = createChatId(currentUid, peerUid);
      const cachedChat = db.chats[chatId];
      if (
        confirmedChatIdsRef.current.has(chatId) &&
        cachedChat &&
        cachedChat.participants.includes(currentUid) &&
        cachedChat.participants.includes(peerUid)
      ) {
        return chatId;
      }

      const me = db.users[currentUid];
      const peer = db.users[peerUid];
      const existingPeerMeta = cachedChat?.participantMeta?.[peerUid];
      const existingMyMeta = cachedChat?.participantMeta?.[currentUid];
      const sortedParticipants = [currentUid, peerUid].sort();
      const chatRef = doc(firestore, 'chats', chatId);
      try {
        const snap = await getDoc(chatRef);
        if (!snap.exists()) {
          await setDoc(
            chatRef,
            {
              chatId,
              participants: sortedParticipants,
              participantMeta: {
                [currentUid]: {
                  uid: currentUid,
                  fullName: me?.fullName ?? existingMyMeta?.fullName ?? auth.currentUser?.displayName ?? 'OXMI User',
                  username: me?.username ?? existingMyMeta?.username ?? 'user',
                  photoUrl: me?.photoUrl ?? existingMyMeta?.photoUrl ?? '',
                },
                [peerUid]: {
                  uid: peerUid,
                  fullName: peer?.fullName ?? existingPeerMeta?.fullName ?? 'OXMI User',
                  username: peer?.username ?? existingPeerMeta?.username ?? 'user',
                  photoUrl: peer?.photoUrl ?? existingPeerMeta?.photoUrl ?? '',
                },
              },
              lastMessage: '',
              lastMessageId: '',
              lastMessageSenderId: '',
              lastMessageAt: serverTimestamp(),
              unreadCounts: { [currentUid]: 0, [peerUid]: 0 },
              disappearingMode: '28d',
            },
            { merge: true }
          );
          confirmedChatIdsRef.current.add(chatId);
        } else {
          const data = snap.data() as Record<string, unknown>;
          const remoteParts = Array.isArray(data.participants) ? data.participants.map(String) : [];
          if (!remoteParts.includes(currentUid) || !remoteParts.includes(peerUid)) {
            await setDoc(
              chatRef,
              {
                chatId,
                participants: sortedParticipants,
              },
              { merge: true }
            ).catch(() => {});
          }
          confirmedChatIdsRef.current.add(chatId);
        }
      } catch (err) {
        // Still allow opening the chat room — sendMessage will retry creating the doc if needed
        try {
          handleFirestoreError(err, OperationType.WRITE, `chats/${chatId}`);
        } catch {
          // logged
        }
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code ?? '')
            : '';
        if (code === 'permission-denied') {
          throw new Error(friendlyWriteError(err, 'Unable to start conversation.'));
        }
      }
      return chatId;
    },
    [currentUid, db.chats, db.users]
  );

  const recordDeletedMessagesForMe = useCallback(
    async (chatId: string, messageIds: string[]) => {
      if (!currentUid || messageIds.length === 0) return;
      const latestPrivacy = dbRef.current.privacySettings[currentUid] ?? EMPTY_PRIVACY;
      const existing = latestPrivacy.deletedMessages?.[chatId] ?? [];
      const merged = Array.from(new Set([...existing, ...messageIds])).slice(-200);
      const nextPrivacy: ChatPrivacySettings = {
        ...latestPrivacy,
        deletedMessages: {
          ...(latestPrivacy.deletedMessages ?? {}),
          [chatId]: merged,
        },
      };
      writeCachedJson(LAST_PRIVACY_KEY, nextPrivacy);
      setDb((prev) => ({
        ...prev,
        privacySettings: {
          ...prev.privacySettings,
          [currentUid]: {
            ...(prev.privacySettings[currentUid] ?? EMPTY_PRIVACY),
            deletedMessages: {
              ...(prev.privacySettings[currentUid]?.deletedMessages ?? {}),
              [chatId]: merged,
            },
          },
        },
      }));
      try {
        await setDoc(
          doc(firestore, 'users', currentUid, 'privacy', 'settings'),
          { deletedMessages: { [chatId]: merged } },
          { merge: true }
        );
      } catch {
        // Local cache still suppresses deleted messages cleanly if offline
      }
    },
    [currentUid]
  );

  const syncChatMetaAfterRemoval = useCallback(
    async (chatId: string, removedIds: Set<string>, fallbackLastText?: string) => {
      if (removedIds.size === 0) return;
      const chat = dbRef.current.chats[chatId];
      if (!chat) return;
      const deletedSet = new Set(
        dbRef.current.privacySettings[currentUid ?? '']?.deletedMessages?.[chatId] ?? []
      );
      const remaining = (dbRef.current.messages[chatId] ?? []).filter(
        (m) => !removedIds.has(m.id) && !deletedSet.has(m.id) && (!currentUid || !m.deletedFor.includes(currentUid))
      );
      const lastRemaining = remaining.length > 0 ? remaining[remaining.length - 1] : null;
      const affectedLast = Boolean(chat.lastMessageId && removedIds.has(chat.lastMessageId));
      const affectedPin = Boolean(chat.pinnedMessage?.messageId && removedIds.has(chat.pinnedMessage.messageId));
      if (!affectedLast && !affectedPin) return;

      const chatUpdates: Record<string, unknown> = {};
      if (affectedLast) {
        if (fallbackLastText !== undefined) {
          chatUpdates.lastMessage = fallbackLastText;
        } else {
          chatUpdates.lastMessage = lastRemaining ? (lastRemaining.isUnsent ? 'Message unsent' : lastRemaining.text) : '';
          chatUpdates.lastMessageId = lastRemaining?.id ?? '';
          chatUpdates.lastMessageSenderId = lastRemaining?.senderId ?? '';
        }
      }
      if (affectedPin) {
        chatUpdates.pinnedMessage = null;
      }

      setDb((prev) => {
        const cur = prev.chats[chatId];
        if (!cur) return prev;
        return {
          ...prev,
          chats: {
            ...prev.chats,
            [chatId]: {
              ...cur,
              ...(affectedLast
                ? {
                    lastMessage: String(chatUpdates.lastMessage ?? ''),
                    lastMessageId:
                      fallbackLastText !== undefined ? cur.lastMessageId : String(chatUpdates.lastMessageId ?? ''),
                    lastMessageSenderId:
                      fallbackLastText !== undefined
                        ? cur.lastMessageSenderId
                        : String(chatUpdates.lastMessageSenderId ?? ''),
                  }
                : {}),
              ...(affectedPin ? { pinnedMessage: null } : {}),
            },
          },
        };
      });

      try {
        await updateDoc(doc(firestore, 'chats', chatId), chatUpdates);
      } catch {
        // Non-fatal if rules restrict chat doc updates
      }
    },
    [currentUid]
  );

  const purgeExpiredMessages = useCallback(
    async (chatId: string, loadedMsgs?: ChatMessage[]) => {
      if (!currentUid || !chatId || (typeof navigator !== 'undefined' && !navigator.onLine)) return;
      const now = Date.now();
      const sourceMsgs = loadedMsgs ?? dbRef.current.messages[chatId] ?? [];
      const peerUid =
        dbRef.current.chats[chatId]?.participants.find((id) => id !== currentUid) ||
        extractPeerUidFromChatId(chatId, currentUid);

      const expiredIds = new Set<string>();
      for (const m of sourceMsgs) {
        const isTimeExpired =
          (typeof m.expiresAt === 'number' && m.expiresAt > 0 && m.expiresAt <= now) ||
          (!m.expiresAt && m.createdAt > 0 && m.createdAt + getModeDurationMs(m.disappearingMode) <= now);
        const isExpiredAfterViewSenderCleanup =
          m.disappearingMode === 'after_view' &&
          m.senderId === currentUid &&
          ((m.isUnsent && m.text === 'Message expired') ||
            ((peerUid ? m.readBy.includes(peerUid) : false) &&
              ((typeof m.seenAt === 'number' && m.seenAt > 0 && now - m.seenAt > 10000) ||
                activeChatId !== chatId)));
        if (isTimeExpired || isExpiredAfterViewSenderCleanup) {
          expiredIds.add(m.id);
        }
      }

      // Throttled Firestore query to catch older expired docs outside the live 20-message window
      const lastSweep = lastPurgeByChatRef.current[chatId] ?? 0;
      if (now - lastSweep > 5 * 60 * 1000) {
        lastPurgeByChatRef.current[chatId] = now;
        try {
          const expiredQuery = query(
            collection(firestore, 'chats', chatId, 'messages'),
            where('expiresAt', '<=', Timestamp.fromMillis(now)),
            limit(50)
          );
          const snap = await getDocs(expiredQuery);
          snap.docs.forEach((d) => expiredIds.add(d.id));
        } catch {
          // Non-fatal if index or rules limit this query
        }
      }

      if (expiredIds.size === 0) return;
      const ids = Array.from(expiredIds);
      const removedLocally = new Set<string>();
      const deniedIds: string[] = [];

      const results = await Promise.allSettled(
        ids.map((id) => deleteDoc(doc(firestore, 'chats', chatId, 'messages', id)))
      );
      results.forEach((res, idx) => {
        const id = ids[idx];
        if (res.status === 'fulfilled') {
          removedLocally.add(id);
        } else {
          const err = res.reason;
          const code =
            typeof err === 'object' && err !== null && 'code' in err
              ? String((err as { code?: unknown }).code ?? '')
              : '';
          if (code === 'not-found') {
            removedLocally.add(id);
          } else if (code === 'permission-denied') {
            deniedIds.push(id);
          }
        }
      });

      const allToRemove = new Set<string>([...removedLocally, ...deniedIds]);
      if (allToRemove.size > 0) {
        olderMessagesRef.current[chatId] = (olderMessagesRef.current[chatId] ?? []).filter(
          (m) => !allToRemove.has(m.id)
        );
        pendingMessagesRef.current[chatId] = (pendingMessagesRef.current[chatId] ?? []).filter(
          (m) => !allToRemove.has(m.id)
        );
        setDb((prev) => ({
          ...prev,
          messages: {
            ...prev.messages,
            [chatId]: (prev.messages[chatId] ?? []).filter((m) => !allToRemove.has(m.id)),
          },
        }));
      }
      if (removedLocally.size > 0) {
        void syncChatMetaAfterRemoval(chatId, removedLocally);
      }
      if (deniedIds.length > 0) {
        void recordDeletedMessagesForMe(chatId, deniedIds);
      }
    },
    [activeChatId, currentUid, recordDeletedMessagesForMe, syncChatMetaAfterRemoval]
  );

  useEffect(() => {
    purgeExpiredRef.current = purgeExpiredMessages;
  }, [purgeExpiredMessages]);

  // Periodic background sweep across all chats so 24h/7d/28d/after_view messages get deleted from Firebase
  useEffect(() => {
    if (!authReady || !currentUid) return;
    const sweepAll = () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      const chatIds = Object.keys(dbRef.current.chats);
      chatIds.forEach((cid) => {
        void purgeExpiredRef.current?.(cid);
      });
    };
    const initTimer = window.setTimeout(sweepAll, 4000);
    const interval = window.setInterval(sweepAll, 5 * 60 * 1000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(interval);
    };
  }, [authReady, currentUid]);

  const getMessages = useCallback(
    (chatId: string) => {
      const now = Date.now();
      const clearedAt = privacy.clearedChats?.[chatId] ?? 0;
      const deletedSet = new Set(privacy.deletedMessages?.[chatId] ?? []);
      return (db.messages[chatId] ?? []).filter((m) => {
        if (deletedSet.has(m.id)) return false;
        if (currentUid && m.deletedFor.includes(currentUid)) return false;
        if (clearedAt > 0 && m.createdAt <= clearedAt) return false;
        if (m.expiresAt && m.expiresAt <= now) return false;
        if (!m.expiresAt && m.createdAt > 0 && m.createdAt + getModeDurationMs(m.disappearingMode) <= now) {
          return false;
        }
        return true;
      });
    },
    [db.messages, currentUid, privacy.clearedChats, privacy.deletedMessages]
  );

  const hasMoreMessages = useCallback(
    (chatId: string) => Boolean(hasMoreByChat[chatId]),
    [hasMoreByChat]
  );

  const isLoadingOlderMessages = useCallback(
    (chatId: string) => Boolean(loadingOlderByChat[chatId]),
    [loadingOlderByChat]
  );

  const loadOlderMessages = useCallback(
    async (chatId: string): Promise<number> => {
      if (!currentUid || !chatId) return 0;
      if (loadingOlderRef.current[chatId]) return 0;
      const cursor = oldestCursorRef.current[chatId];
      if (!cursor || hasMoreByChat[chatId] === false) return 0;

      loadingOlderRef.current[chatId] = true;
      setLoadingOlderByChat((prev) => ({ ...prev, [chatId]: true }));
      try {
        const olderQuery = query(
          collection(firestore, 'chats', chatId, 'messages'),
          orderBy('createdAt', 'desc'),
          startAfter(cursor),
          limit(MESSAGES_PAGE_SIZE)
        );
        const snap = await getDocs(olderQuery);
        const fetched = snap.docs
          .map((d) =>
            mapMessageDoc(
              chatId,
              d.id,
              d.data({ serverTimestamps: 'estimate' }) as Record<string, unknown>
            )
          )
          .reverse();

        if (snap.docs.length > 0) {
          oldestCursorRef.current[chatId] = snap.docs[snap.docs.length - 1];
        }
        setHasMoreByChat((prev) => ({
          ...prev,
          [chatId]: snap.docs.length >= MESSAGES_PAGE_SIZE,
        }));

        if (fetched.length > 0) {
          const existingOlder = olderMessagesRef.current[chatId] ?? [];
          const existingIds = new Set(existingOlder.map((m) => m.id));
          const uniqueNew = fetched.filter((m) => !existingIds.has(m.id));
          olderMessagesRef.current[chatId] = [...uniqueNew, ...existingOlder].sort(
            (a, b) => a.createdAt - b.createdAt
          );

          setDb((prev) => {
            const currentList = prev.messages[chatId] ?? [];
            const curIds = new Set(currentList.map((m) => m.id));
            const toPrepend = fetched.filter((m) => !curIds.has(m.id));
            if (toPrepend.length === 0) return prev;
            const merged = [...toPrepend, ...currentList].sort((a, b) => a.createdAt - b.createdAt);
            return {
              ...prev,
              messages: { ...prev.messages, [chatId]: merged },
            };
          });
        }
        return fetched.length;
      } catch {
        return 0;
      } finally {
        loadingOlderRef.current[chatId] = false;
        setLoadingOlderByChat((prev) => ({ ...prev, [chatId]: false }));
      }
    },
    [currentUid, hasMoreByChat]
  );

  const setLocalTyping = useCallback(
    (chatId: string, isTyping: boolean) => {
      if (!currentUid || !chatId) return;
      try {
        const tRef = rtdbRef(rtdb, `typing/${chatId}/${currentUid}`);
        if (typingTimerRef.current) {
          window.clearTimeout(typingTimerRef.current);
          typingTimerRef.current = null;
        }
        if (isTyping) {
          void rtdbSet(tRef, true);
          void onDisconnect(tRef).remove();
          typingTimerRef.current = window.setTimeout(() => {
            void rtdbRemove(tRef);
          }, 3500);
        } else {
          void rtdbRemove(tRef);
        }
      } catch {
        // ignore
      }
    },
    [currentUid]
  );

  const sendMessage = useCallback(
    async (chatId: string, rawPeerUid: string, text: string, replyTo?: ChatMessage | null) => {
      if (!currentUid || !text.trim()) return;
      const peerUid = rawPeerUid || extractPeerUidFromChatId(chatId, currentUid);
      if (!peerUid || peerUid === currentUid) {
        throw new Error('Invalid recipient. Please reopen this chat.');
      }
      const trimmed = text.trim();
      const now = Date.now();
      const me = db.users[currentUid];
      const peer = db.users[peerUid];
      const chat = db.chats[chatId];
      const existingPeerMeta = chat?.participantMeta?.[peerUid];
      const existingMyMeta = chat?.participantMeta?.[currentUid];
      const mode: DisappearingMode = chat?.disappearingMode ?? '28d';

      // Clear any future-skewed clearedChats timestamp so sender's own new message never hides
      const curClearedAt = privacy.clearedChats?.[chatId] ?? 0;
      if (curClearedAt >= now) {
        const safeCleared = Math.max(0, now - 5000);
        setDb((prev) => ({
          ...prev,
          privacySettings: {
            ...prev.privacySettings,
            [currentUid]: {
              ...(prev.privacySettings[currentUid] ?? EMPTY_PRIVACY),
              clearedChats: {
                ...(prev.privacySettings[currentUid]?.clearedChats ?? {}),
                [chatId]: safeCleared,
              },
            },
          },
        }));
        void setDoc(
          doc(firestore, 'users', currentUid, 'privacy', 'settings'),
          { clearedChats: { [chatId]: safeCleared } },
          { merge: true }
        ).catch(() => {});
      }

      const msgRef = doc(collection(firestore, 'chats', chatId, 'messages'));
      const replySenderName = replyTo
        ? replyTo.senderId === currentUid
          ? me?.fullName ?? 'You'
          : peer?.fullName ?? existingPeerMeta?.fullName ?? 'User'
        : undefined;

      const msgPayload: Record<string, unknown> = {
        id: msgRef.id,
        chatId,
        senderId: currentUid,
        recipientId: peerUid,
        text: trimmed,
        createdAt: serverTimestamp(),
        expiresAt: Timestamp.fromMillis(expiresAtFromMode(mode, now)),
        disappearingMode: mode,
        readBy: [currentUid],
        deletedFor: [],
        reactions: {},
      };
      if (replyTo) {
        msgPayload.replyToMessageId = replyTo.id;
        msgPayload.replyToText = replyTo.text;
        msgPayload.replyToSenderId = replyTo.senderId;
        msgPayload.replyToSenderName = replySenderName ?? 'User';
      }

      const baseMeta = {
        [currentUid]: {
          uid: currentUid,
          fullName: me?.fullName ?? existingMyMeta?.fullName ?? auth.currentUser?.displayName ?? 'OXMI User',
          username: me?.username ?? existingMyMeta?.username ?? 'user',
          photoUrl: me?.photoUrl ?? existingMyMeta?.photoUrl ?? '',
        },
        [peerUid]: {
          uid: peerUid,
          fullName: peer?.fullName ?? existingPeerMeta?.fullName ?? 'OXMI User',
          username: peer?.username ?? existingPeerMeta?.username ?? 'user',
          photoUrl: peer?.photoUrl ?? existingPeerMeta?.photoUrl ?? '',
        },
      };

      const sortedParticipants = [currentUid, peerUid].sort();

      // Optimistic local message so user sees their message/reply INSTANTLY on screen!
      const optimisticMsg: ChatMessage = {
        id: msgRef.id,
        chatId,
        senderId: currentUid,
        recipientId: peerUid,
        text: trimmed,
        createdAt: now,
        expiresAt: expiresAtFromMode(mode, now),
        disappearingMode: mode,
        readBy: [currentUid],
        replyToMessageId: replyTo?.id,
        replyToText: replyTo?.text,
        replyToSenderId: replyTo?.senderId,
        replyToSenderName: replySenderName,
        deletedFor: [],
        reactions: {},
      };
      pendingMessagesRef.current[chatId] = [
        ...(pendingMessagesRef.current[chatId] ?? []),
        optimisticMsg,
      ];
      setDb((prev) => {
        const existingMsgs = prev.messages[chatId] ?? [];
        const existingChat = prev.chats[chatId];
        return {
          ...prev,
          messages: {
            ...prev.messages,
            [chatId]: existingMsgs.some((m) => m.id === msgRef.id)
              ? existingMsgs
              : [...existingMsgs, optimisticMsg],
          },
          chats: {
            ...prev.chats,
            [chatId]: existingChat
              ? {
                  ...existingChat,
                  participants: sortedParticipants,
                  participantMeta: { ...existingChat.participantMeta, ...baseMeta },
                  lastMessage: trimmed,
                  lastMessageId: msgRef.id,
                  lastMessageSenderId: currentUid,
                  lastMessageAt: now,
                  unreadCounts: { ...existingChat.unreadCounts, [currentUid]: 0 },
                }
              : {
                  chatId,
                  participants: sortedParticipants,
                  participantMeta: baseMeta,
                  lastMessage: trimmed,
                  lastMessageId: msgRef.id,
                  lastMessageSenderId: currentUid,
                  lastMessageAt: now,
                  unreadCounts: { [currentUid]: 0, [peerUid]: 1 },
                  disappearingMode: mode,
                },
          },
        };
      });

      const chatRef = doc(firestore, 'chats', chatId);

      // Step 1: ALWAYS ensure parent chats/{chatId} exists FIRST with sorted participants & meta
      // when not yet confirmed on the server or missing either participant. This prevents stale cache
      // bugs where the recipient's chatsQuery (array-contains peerUid) never discovers the chat!
      const needsChatEnsure =
        !confirmedChatIdsRef.current.has(chatId) ||
        !chat ||
        !Array.isArray(chat.participants) ||
        !chat.participants.includes(peerUid) ||
        !chat.participants.includes(currentUid);

      if (needsChatEnsure) {
        try {
          await setDoc(
            chatRef,
            {
              chatId,
              participants: sortedParticipants,
              participantMeta: baseMeta,
              lastMessage: trimmed,
              lastMessageId: msgRef.id,
              lastMessageSenderId: currentUid,
              lastMessageAt: serverTimestamp(),
              unreadCounts: { [currentUid]: 0, [peerUid]: 0 },
              ...(chat ? {} : { disappearingMode: mode }),
            },
            { merge: true }
          );
          confirmedChatIdsRef.current.add(chatId);
        } catch {
          // Continue to message write attempt anyway (may already exist on server)
        }
      }

      // Step 2: Write the message document itself (with 1 automatic retry for flaky networks)
      let delivered = false;
      let lastErr: unknown = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          await setDoc(msgRef, msgPayload);
          delivered = true;
          break;
        } catch (err) {
          lastErr = err;
          if (attempt === 0) {
            await new Promise((r) => window.setTimeout(r, 450));
          }
        }
      }

      if (!delivered) {
        // Remove failed optimistic message and surface error cleanly
        pendingMessagesRef.current[chatId] = (pendingMessagesRef.current[chatId] ?? []).filter(
          (m) => m.id !== msgRef.id
        );
        setDb((prev) => ({
          ...prev,
          messages: {
            ...prev.messages,
            [chatId]: (prev.messages[chatId] ?? []).filter((m) => m.id !== msgRef.id),
          },
        }));
        try {
          handleFirestoreError(lastErr, OperationType.WRITE, `chats/${chatId}/messages/${msgRef.id}`);
        } catch {
          // logged
        }
        throw new Error(friendlyWriteError(lastErr, 'Unable to send message.'));
      }

      setLocalTyping(chatId, false);

      // Step 3: Update conversation metadata & increment peer's unread count (multi-tier fallback
      // so the recipient's chat list ALWAYS updates even if rules restrict increment/meta fields)
      try {
        await updateDoc(chatRef, {
          participants: sortedParticipants,
          participantMeta: baseMeta,
          lastMessage: trimmed,
          lastMessageId: msgRef.id,
          lastMessageSenderId: currentUid,
          lastMessageAt: serverTimestamp(),
          [`unreadCounts.${currentUid}`]: 0,
          [`unreadCounts.${peerUid}`]: increment(1),
        });
        confirmedChatIdsRef.current.add(chatId);
      } catch {
        try {
          await updateDoc(chatRef, {
            participants: sortedParticipants,
            lastMessage: trimmed,
            lastMessageId: msgRef.id,
            lastMessageSenderId: currentUid,
            lastMessageAt: serverTimestamp(),
          });
          confirmedChatIdsRef.current.add(chatId);
        } catch {
          try {
            await setDoc(
              chatRef,
              {
                chatId,
                participants: sortedParticipants,
                participantMeta: baseMeta,
                lastMessage: trimmed,
                lastMessageId: msgRef.id,
                lastMessageSenderId: currentUid,
                lastMessageAt: serverTimestamp(),
                unreadCounts: { [currentUid]: 0, [peerUid]: 1 },
                ...(chat ? {} : { disappearingMode: mode }),
              },
              { merge: true }
            );
            confirmedChatIdsRef.current.add(chatId);
          } catch {
            // Non-fatal — message is already safely saved in messages subcollection
          }
        }
      }

      // Step 4: Best-effort recipient notification (NEVER blocks or rolls back the sent message!)
      try {
        const notifRef = doc(firestore, 'users', peerUid, 'notifications', `msg_active_${chatId}`);
        await setDoc(
          notifRef,
          {
            type: 'message',
            senderId: currentUid,
            senderName: me?.fullName ?? existingMyMeta?.fullName ?? auth.currentUser?.displayName ?? 'OXMI User',
            senderUsername: me?.username ?? existingMyMeta?.username ?? 'user',
            senderPhotoUrl: me?.photoUrl ?? existingMyMeta?.photoUrl ?? '',
            chatId,
            preview: trimmed.slice(0, 120),
            messageCount: increment(1),
            isRead: false,
            createdAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch {
        try {
          const fallbackNotifRef = doc(collection(firestore, 'users', peerUid, 'notifications'));
          await setDoc(fallbackNotifRef, {
            type: 'message',
            senderId: currentUid,
            senderName: me?.fullName ?? existingMyMeta?.fullName ?? auth.currentUser?.displayName ?? 'OXMI User',
            senderUsername: me?.username ?? existingMyMeta?.username ?? 'user',
            senderPhotoUrl: me?.photoUrl ?? existingMyMeta?.photoUrl ?? '',
            chatId,
            preview: trimmed.slice(0, 120),
            messageCount: 1,
            isRead: false,
            createdAt: serverTimestamp(),
          });
        } catch {
          // Non-fatal
        }
      }
    },
    [currentUid, db.chats, db.users, privacy.clearedChats, setLocalTyping]
  );

  const editMessage = useCallback(
    async (chatId: string, messageId: string, newText: string) => {
      const trimmed = newText.trim();
      if (!trimmed) return;
      const now = Date.now();
      const prevMsgs = db.messages[chatId] ?? [];
      const prevChat = db.chats[chatId];

      setDb((prev) => ({
        ...prev,
        messages: {
          ...prev.messages,
          [chatId]: (prev.messages[chatId] ?? []).map((m) =>
            m.id === messageId ? { ...m, text: trimmed, isEdited: true, editedAt: now } : m
          ),
        },
        chats:
          prev.chats[chatId]?.lastMessageId === messageId
            ? { ...prev.chats, [chatId]: { ...prev.chats[chatId], lastMessage: trimmed } }
            : prev.chats,
      }));

      try {
        await updateDoc(doc(firestore, 'chats', chatId, 'messages', messageId), {
          text: trimmed,
          isEdited: true,
          editedAt: serverTimestamp(),
        });
      } catch (err) {
        setDb((prev) => ({
          ...prev,
          messages: { ...prev.messages, [chatId]: prevMsgs },
          chats: prevChat ? { ...prev.chats, [chatId]: prevChat } : prev.chats,
        }));
        throw new Error(friendlyWriteError(err, 'Unable to edit message.'));
      }

      if (prevChat?.lastMessageId === messageId) {
        void updateDoc(doc(firestore, 'chats', chatId), { lastMessage: trimmed }).catch(() => {});
      }
    },
    [db.chats, db.messages]
  );

  const unsendMessage = useCallback(
    async (chatId: string, messageId: string) => {
      const now = Date.now();
      const prevMsgs = dbRef.current.messages[chatId] ?? [];
      const prevPending = pendingMessagesRef.current[chatId] ?? [];
      const prevOlder = olderMessagesRef.current[chatId] ?? [];
      const prevChat = dbRef.current.chats[chatId];
      const msgRef = doc(firestore, 'chats', chatId, 'messages', messageId);

      // Optimistically remove from UI & caches immediately
      pendingMessagesRef.current[chatId] = prevPending.filter((m) => m.id !== messageId);
      olderMessagesRef.current[chatId] = prevOlder.filter((m) => m.id !== messageId);
      setDb((prev) => ({
        ...prev,
        messages: {
          ...prev.messages,
          [chatId]: (prev.messages[chatId] ?? []).filter((m) => m.id !== messageId),
        },
      }));

      // 1) Primary: Permanently delete the message document from Firestore for BOTH sides
      let deleted = false;
      let deleteErr: unknown = null;
      try {
        await deleteDoc(msgRef);
        deleted = true;
      } catch (err) {
        deleteErr = err;
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code ?? '')
            : '';
        if (code === 'not-found') {
          deleted = true;
        }
      }

      if (deleted) {
        await syncChatMetaAfterRemoval(chatId, new Set([messageId]));
        return;
      }

      // 2) Fallback: If Firestore rules disallow deleteDoc, mark as unsent for both sides
      const fallbackMarked = await updateDoc(msgRef, {
        text: 'Message unsent',
        isUnsent: true,
        unsentAt: serverTimestamp(),
        reactions: {},
      })
        .then(() => true)
        .catch(() =>
          updateDoc(msgRef, {
            text: 'Message unsent',
            isUnsent: true,
          })
            .then(() => true)
            .catch(() => false)
        );

      if (fallbackMarked) {
        setDb((prev) => ({
          ...prev,
          messages: {
            ...prev.messages,
            [chatId]: prevMsgs.map((m) =>
              m.id === messageId
                ? { ...m, text: 'Message unsent', isUnsent: true, unsentAt: now, reactions: {} }
                : m
            ),
          },
        }));
        await syncChatMetaAfterRemoval(chatId, new Set([messageId]), 'Message unsent');
        return;
      }

      // 3) Both delete & update failed — rollback cleanly and show error
      pendingMessagesRef.current[chatId] = prevPending;
      olderMessagesRef.current[chatId] = prevOlder;
      setDb((prev) => ({
        ...prev,
        messages: { ...prev.messages, [chatId]: prevMsgs },
        chats: prevChat ? { ...prev.chats, [chatId]: prevChat } : prev.chats,
      }));
      throw new Error(friendlyWriteError(deleteErr, 'Unable to delete message for everyone.'));
    },
    [syncChatMetaAfterRemoval]
  );

  const deleteMessageForMe = useCallback(
    async (chatId: string, messageId: string) => {
      if (!currentUid) return;
      // 1) Immediately mark deleted in local message list & persist on user's OWN privacy doc
      //    so Delete for Me ALWAYS works even on the other person's messages and across devices!
      setDb((prev) => ({
        ...prev,
        messages: {
          ...prev.messages,
          [chatId]: (prev.messages[chatId] ?? []).map((m) =>
            m.id === messageId && !m.deletedFor.includes(currentUid)
              ? { ...m, deletedFor: [...m.deletedFor, currentUid] }
              : m
          ),
        },
      }));
      await recordDeletedMessagesForMe(chatId, [messageId]);

      // 2) Best-effort backward-compat deletedFor mark on the message doc (never blocks or rolls back)
      void updateDoc(doc(firestore, 'chats', chatId, 'messages', messageId), {
        deletedFor: arrayUnion(currentUid),
      }).catch(() => {});
    },
    [currentUid, recordDeletedMessagesForMe]
  );

  const toggleReaction = useCallback(
    async (chatId: string, messageId: string, emoji: string) => {
      if (!currentUid) return;
      const prevMsgs = db.messages[chatId] ?? [];
      const msg = prevMsgs.find((m) => m.id === messageId);
      const nextVal = msg?.reactions[currentUid] === emoji ? '' : emoji;

      setDb((prev) => ({
        ...prev,
        messages: {
          ...prev.messages,
          [chatId]: (prev.messages[chatId] ?? []).map((m) => {
            if (m.id !== messageId) return m;
            const nextReactions = { ...m.reactions };
            if (nextVal) nextReactions[currentUid] = nextVal;
            else delete nextReactions[currentUid];
            return { ...m, reactions: nextReactions };
          }),
        },
      }));

      try {
        await updateDoc(doc(firestore, 'chats', chatId, 'messages', messageId), {
          [`reactions.${currentUid}`]: nextVal,
        });
      } catch (err) {
        setDb((prev) => ({
          ...prev,
          messages: { ...prev.messages, [chatId]: prevMsgs },
        }));
        throw new Error(friendlyWriteError(err, 'Unable to react to message.'));
      }
    },
    [currentUid, db.messages]
  );

  const pinMessage = useCallback(
    async (chatId: string, message: ChatMessage) => {
      if (!currentUid) return;
      const sender = db.users[message.senderId];
      const prevChat = db.chats[chatId];
      const pinData = {
        messageId: message.id,
        text: message.text,
        senderId: message.senderId,
        senderName: sender?.fullName ?? 'User',
        pinnedBy: currentUid,
        pinnedAt: Date.now(),
      };
      setDb((prev) =>
        prev.chats[chatId]
          ? { ...prev, chats: { ...prev.chats, [chatId]: { ...prev.chats[chatId], pinnedMessage: pinData } } }
          : prev
      );
      try {
        await updateDoc(doc(firestore, 'chats', chatId), {
          pinnedMessage: { ...pinData, pinnedAt: serverTimestamp() },
        });
      } catch (err) {
        if (prevChat) {
          setDb((prev) => ({ ...prev, chats: { ...prev.chats, [chatId]: prevChat } }));
        }
        throw new Error(friendlyWriteError(err, 'Unable to pin message.'));
      }
    },
    [currentUid, db.chats, db.users]
  );

  const unpinMessage = useCallback(
    async (chatId: string) => {
      const prevChat = db.chats[chatId];
      setDb((prev) =>
        prev.chats[chatId]
          ? { ...prev, chats: { ...prev.chats, [chatId]: { ...prev.chats[chatId], pinnedMessage: null } } }
          : prev
      );
      try {
        await updateDoc(doc(firestore, 'chats', chatId), { pinnedMessage: null });
      } catch (err) {
        if (prevChat) {
          setDb((prev) => ({ ...prev, chats: { ...prev.chats, [chatId]: prevChat } }));
        }
        throw new Error(friendlyWriteError(err, 'Unable to unpin message.'));
      }
    },
    [db.chats]
  );

  const setDisappearingMode = useCallback(
    async (chatId: string, mode: DisappearingMode) => {
      if (!currentUid) return;
      const prevChat = db.chats[chatId];
      setDb((prev) =>
        prev.chats[chatId]
          ? { ...prev, chats: { ...prev.chats, [chatId]: { ...prev.chats[chatId], disappearingMode: mode } } }
          : prev
      );
      try {
        await updateDoc(doc(firestore, 'chats', chatId), {
          disappearingMode: mode,
          disappearingUpdatedBy: currentUid,
          disappearingUpdatedAt: serverTimestamp(),
        });
      } catch {
        try {
          await setDoc(
            doc(firestore, 'chats', chatId),
            {
              disappearingMode: mode,
              disappearingUpdatedBy: currentUid,
              disappearingUpdatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        } catch (err) {
          if (prevChat) {
            setDb((prev) => ({ ...prev, chats: { ...prev.chats, [chatId]: prevChat } }));
          }
          throw new Error(friendlyWriteError(err, 'Unable to update timer.'));
        }
      }
    },
    [currentUid, db.chats]
  );

  const markChatRead = useCallback(
    async (chatId: string) => {
      if (!currentUid) return;
      const chat = db.chats[chatId];
      const currentUnread = chat?.unreadCounts[currentUid] ?? 0;
      const unreadMsgs = (db.messages[chatId] ?? []).filter(
        (m) => m.senderId !== currentUid && !m.readBy.includes(currentUid)
      );
      const unreadNotifs = (db.notifications[currentUid] ?? []).filter(
        (n) => !n.isRead && n.chatId === chatId
      );

      if (currentUnread <= 0 && unreadMsgs.length === 0 && unreadNotifs.length === 0) return;

      // 1) Optimistically clear unread badge & matching notifications immediately in UI
      setDb((prev) => {
        const nextChats = { ...prev.chats };
        if (nextChats[chatId]) {
          nextChats[chatId] = {
            ...nextChats[chatId],
            unreadCounts: { ...nextChats[chatId].unreadCounts, [currentUid]: 0 },
          };
        }
        const nextNotifs = { ...prev.notifications };
        if (nextNotifs[currentUid]) {
          nextNotifs[currentUid] = nextNotifs[currentUid].map((n) =>
            n.chatId === chatId ? { ...n, isRead: true, messageCount: 0 } : n
          );
        }
        return { ...prev, chats: nextChats, notifications: nextNotifs };
      });

      // 2) Independently reset chat unreadCounts.{currentUid} -> 0
      if (currentUnread > 0 || chat) {
        try {
          await updateDoc(doc(firestore, 'chats', chatId), {
            [`unreadCounts.${currentUid}`]: 0,
          });
        } catch {
          try {
            await setDoc(
              doc(firestore, 'chats', chatId),
              { unreadCounts: { [currentUid]: 0 } },
              { merge: true }
            );
          } catch {
            // Non-fatal
          }
        }
      }

      // 3) Independently mark ALL unread message notifications for this chat as read
      const notifIds = new Set<string>([`msg_active_${chatId}`]);
      unreadNotifs.forEach((n) => notifIds.add(n.id));
      await Promise.allSettled(
        Array.from(notifIds).map((nid) =>
          updateDoc(doc(firestore, 'users', currentUid, 'notifications', nid), {
            isRead: true,
            messageCount: 0,
          }).catch(() =>
            nid === `msg_active_${chatId}`
              ? setDoc(
                  doc(firestore, 'users', currentUid, 'notifications', nid),
                  { isRead: true, messageCount: 0 },
                  { merge: true }
                )
              : Promise.resolve()
          )
        )
      );

      // 4) Independently mark individual messages as read (read receipts)
      if (unreadMsgs.length > 0) {
        await Promise.allSettled(
          unreadMsgs.slice(-40).map((m) =>
            updateDoc(doc(firestore, 'chats', chatId, 'messages', m.id), {
              readBy: arrayUnion(currentUid),
              seenAt: serverTimestamp(),
            }).catch(() =>
              updateDoc(doc(firestore, 'chats', chatId, 'messages', m.id), {
                readBy: arrayUnion(currentUid),
              })
            )
          )
        );
      }
    },
    [currentUid, db.chats, db.messages, db.notifications]
  );

  const clearChatForMe = useCallback(
    async (chatId: string) => {
      if (!currentUid) return;
      const msgs = db.messages[chatId] ?? [];
      const latestMsgTs = msgs.reduce((max, m) => Math.max(max, m.createdAt || 0), 0);
      const chatLastTs = db.chats[chatId]?.lastMessageAt || 0;
      const clearedAt = Math.min(Math.max(latestMsgTs, chatLastTs) || Date.now() - 1000, Date.now());

      // Clear local pagination caches immediately so older messages don't reappear on scroll
      olderMessagesRef.current[chatId] = [];
      pendingMessagesRef.current[chatId] = [];
      oldestCursorRef.current[chatId] = null;
      setHasMoreByChat((prev) => ({ ...prev, [chatId]: false }));

      // Persist clearedChats[chatId] on the user's OWN privacy doc (1 write, never blocked by peer rules,
      // works from BOTH the chat list menu and inside the room, and NEVER affects the friend's side!)
      await savePrivacy({
        ...privacy,
        clearedChats: {
          ...(privacy.clearedChats ?? {}),
          [chatId]: clearedAt,
        },
      });

      // Best-effort backward-compat deletedFor mark on currently loaded docs
      if (msgs.length > 0) {
        void Promise.allSettled(
          msgs
            .filter((m) => !m.deletedFor.includes(currentUid))
            .slice(-40)
            .map((m) =>
              updateDoc(doc(firestore, 'chats', chatId, 'messages', m.id), {
                deletedFor: arrayUnion(currentUid),
              })
            )
        );
      }
    },
    [currentUid, db.chats, db.messages, privacy, savePrivacy]
  );

  const flushAfterViewMessages = useCallback(
    async (chatId: string, viewedIds: string[]) => {
      const uniqueIds = Array.from(new Set(viewedIds.filter(Boolean)));
      if (uniqueIds.length === 0) return;

      const removedSet = new Set<string>(uniqueIds);
      const fallbackHideIds: string[] = [];

      // Remove immediately from local caches so they disappear on next open/render
      olderMessagesRef.current[chatId] = (olderMessagesRef.current[chatId] ?? []).filter(
        (m) => !removedSet.has(m.id)
      );
      pendingMessagesRef.current[chatId] = (pendingMessagesRef.current[chatId] ?? []).filter(
        (m) => !removedSet.has(m.id)
      );
      setDb((prev) => ({
        ...prev,
        messages: {
          ...prev.messages,
          [chatId]: (prev.messages[chatId] ?? []).filter((m) => !removedSet.has(m.id)),
        },
      }));

      // Attempt permanent deleteDoc in Firebase first
      const results = await Promise.allSettled(
        uniqueIds.map((id) => deleteDoc(doc(firestore, 'chats', chatId, 'messages', id)))
      );

      const fallbackUpdates: Promise<unknown>[] = [];
      results.forEach((res, idx) => {
        if (res.status === 'rejected') {
          const id = uniqueIds[idx];
          const err = res.reason;
          const code =
            typeof err === 'object' && err !== null && 'code' in err
              ? String((err as { code?: unknown }).code ?? '')
              : '';
          if (code === 'permission-denied' && currentUid) {
            fallbackHideIds.push(id);
            const msgRef = doc(firestore, 'chats', chatId, 'messages', id);
            // Signal to the sender's client to finish deleteDoc permanently from Firebase
            fallbackUpdates.push(
              updateDoc(msgRef, {
                deletedFor: arrayUnion(currentUid),
                readBy: arrayUnion(currentUid),
                seenAt: serverTimestamp(),
                isUnsent: true,
                text: 'Message expired',
                reactions: {},
              }).catch(() =>
                updateDoc(msgRef, {
                  deletedFor: arrayUnion(currentUid),
                  readBy: arrayUnion(currentUid),
                }).catch(() => {})
              )
            );
          }
        }
      });

      if (fallbackUpdates.length > 0) {
        await Promise.allSettled(fallbackUpdates);
      }
      if (fallbackHideIds.length > 0) {
        void recordDeletedMessagesForMe(chatId, fallbackHideIds);
      }
      await syncChatMetaAfterRemoval(chatId, removedSet);
    },
    [currentUid, recordDeletedMessagesForMe, syncChatMetaAfterRemoval]
  );

  // Notifications
  const visibleNotifications = useMemo(() => {
    if (!currentUid) return [];
    return (db.notifications[currentUid] ?? []).filter((n) => {
      if (n.chatId && privacy.hiddenChats[n.chatId]) return false;
      if (isUserHidden(n.senderId) || isBlockedByMe(n.senderId)) return false;
      return true;
    });
  }, [db.notifications, currentUid, privacy.hiddenChats, isUserHidden, isBlockedByMe]);

  const unreadNotifsCount = useMemo(
    () => visibleNotifications.filter((n) => !n.isRead).length,
    [visibleNotifications]
  );

  const markNotificationRead = useCallback(
    async (id: string) => {
      if (!currentUid) return;
      try {
        await updateDoc(doc(firestore, 'users', currentUid, 'notifications', id), {
          isRead: true,
        });
      } catch {
        // Non-fatal
      }
    },
    [currentUid]
  );

  const markChatNotificationRead = useCallback(
    async (chatId: string) => {
      if (!currentUid) return;
      const matching = (db.notifications[currentUid] ?? []).filter(
        (n) => !n.isRead && n.chatId === chatId
      );
      setDb((prev) => {
        const list = prev.notifications[currentUid];
        if (!list) return prev;
        return {
          ...prev,
          notifications: {
            ...prev.notifications,
            [currentUid]: list.map((n) =>
              n.chatId === chatId ? { ...n, isRead: true, messageCount: 0 } : n
            ),
          },
        };
      });
      const ids = new Set<string>([`msg_active_${chatId}`]);
      matching.forEach((n) => ids.add(n.id));
      await Promise.allSettled(
        Array.from(ids).map((nid) =>
          updateDoc(doc(firestore, 'users', currentUid, 'notifications', nid), {
            isRead: true,
            messageCount: 0,
          })
        )
      );
    },
    [currentUid, db.notifications]
  );

  const markAllNotificationsRead = useCallback(async () => {
    if (!currentUid) return;
    const unread = (db.notifications[currentUid] ?? []).filter((n) => !n.isRead);
    if (unread.length === 0) return;
    setDb((prev) => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        [currentUid]: (prev.notifications[currentUid] ?? []).map((n) => ({
          ...n,
          isRead: true,
          messageCount: 0,
        })),
      },
    }));
    await Promise.allSettled(
      unread.map((n) =>
        updateDoc(doc(firestore, 'users', currentUid, 'notifications', n.id), {
          isRead: true,
          messageCount: 0,
        })
      )
    );
  }, [currentUid, db.notifications]);

  const value: OxmiContextValue = {
    db,
    authReady,
    theme,
    toggleTheme,
    currentUid,
    currentUser,
    privacy,
    unreadChatsCount,
    unreadNotifsCount,
    typingPeers,
    setLocalTyping,
    watchChat,
    login,
    register,
    logout,
    resetPassword,
    isUsernameAvailable,
    getUser,
    fetchUser,
    getPrivateInfo,
    updateProfile,
    isFollowing,
    toggleFollow,
    getFollowers,
    getFollowing,
    loadConnections,
    suggestedUsers,
    searchUsers,
    isUserHidden,
    isChatLocked,
    isBlockedByMe,
    verifyChatLockPassword,
    matchingHiddenUserIds,
    lockChat,
    unlockChat,
    hideProfile,
    blockUser,
    unblockUser,
    visibleConversations,
    ensureConversation,
    getMessages,
    loadOlderMessages,
    hasMoreMessages,
    isLoadingOlderMessages,
    sendMessage,
    editMessage,
    unsendMessage,
    deleteMessageForMe,
    toggleReaction,
    pinMessage,
    unpinMessage,
    setDisappearingMode,
    markChatRead,
    clearChatForMe,
    flushAfterViewMessages,
    visibleNotifications,
    markNotificationRead,
    markChatNotificationRead,
    markAllNotificationsRead,
    toast,
    showToast,
    dismissToast,
  };

  return <OxmiContext.Provider value={value}>{children}</OxmiContext.Provider>;
}

export function useOxmi(): OxmiContextValue {
  const ctx = useContext(OxmiContext);
  if (!ctx) throw new Error('useOxmi must be used inside OxmiProvider');
  return ctx;
}
