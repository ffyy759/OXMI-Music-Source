import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  type AppNotification,
  type AppUser,
  type ChatConversation,
  type ChatMessage,
  type ChatPrivacySettings,
  type DisappearingMode,
  expiresAtFromMode,
  type PrivateUserData,
} from '../types/models';
import {
  createChatId,
  extractPeerUidFromChatId,
  PinHashHelper,
  Validators,
} from '../utils/helpers';
import { createSeedDatabase, type OxmiDatabase } from '../services/seedData';

const STORAGE_KEY = 'oxmi_chat_db_v1';
const THEME_KEY = 'oxmi_chat_theme_v1';

const EMPTY_PRIVACY: ChatPrivacySettings = {
  lockedChats: {},
  hiddenChats: {},
  hiddenUsers: {},
  blockedUsers: {},
};

function loadDatabase(): OxmiDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as OxmiDatabase;
      if (parsed && parsed.users && parsed.chats) return parsed;
    }
  } catch {
    // ignore corrupt storage
  }
  return createSeedDatabase();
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
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  currentUid: string | null;
  currentUser: AppUser | null;
  privacy: ChatPrivacySettings;
  unreadChatsCount: number;
  unreadNotifsCount: number;
  typingPeers: Record<string, boolean>; // `${chatId}:${peerUid}` -> true
  setLocalTyping: (chatId: string, isTyping: boolean) => void;

  // Auth
  login: (email: string, password: string) => void;
  register: (payload: RegisterPayload) => void;
  logout: () => void;
  resetPassword: (email: string) => void;
  isUsernameAvailable: (username: string, excludeUid?: string) => boolean;

  // Users & Social
  getUser: (uid: string) => AppUser | undefined;
  getPrivateInfo: (uid: string) => PrivateUserData | undefined;
  updateProfile: (data: {
    fullName: string;
    username: string;
    bio: string;
    photoUrl: string;
    phoneNumber?: string;
    dateOfBirth?: string;
    address?: string;
  }) => void;
  isFollowing: (targetUid: string) => boolean;
  toggleFollow: (targetUid: string) => void;
  getFollowers: (uid: string) => AppUser[];
  getFollowing: (uid: string) => AppUser[];
  suggestedUsers: AppUser[];
  searchUsers: (query: string) => AppUser[];

  // Privacy helpers
  isUserHidden: (targetUid: string) => boolean;
  isChatLocked: (chatId: string) => boolean;
  isBlockedByMe: (targetUid: string) => boolean;
  verifyChatLockPassword: (chatId: string, password: string) => boolean;
  matchingHiddenUserIds: (query: string) => string[];
  lockChat: (chatId: string, password: string) => void;
  unlockChat: (chatId: string) => void;
  hideProfile: (peerUid: string, password: string) => void;
  blockUser: (targetUid: string) => void;
  unblockUser: (targetUid: string) => void;

  // Chats & Messages
  visibleConversations: ChatConversation[];
  ensureConversation: (peerUid: string) => string;
  getMessages: (chatId: string) => ChatMessage[];
  sendMessage: (
    chatId: string,
    peerUid: string,
    text: string,
    replyTo?: ChatMessage | null
  ) => void;
  editMessage: (chatId: string, messageId: string, newText: string) => void;
  unsendMessage: (chatId: string, messageId: string) => void;
  deleteMessageForMe: (chatId: string, messageId: string) => void;
  toggleReaction: (chatId: string, messageId: string, emoji: string) => void;
  pinMessage: (chatId: string, message: ChatMessage) => void;
  unpinMessage: (chatId: string) => void;
  setDisappearingMode: (chatId: string, mode: DisappearingMode) => void;
  markChatRead: (chatId: string) => void;
  flushAfterViewMessages: (chatId: string, viewedIds: string[]) => void;

  // Notifications
  visibleNotifications: AppNotification[];
  markNotificationRead: (id: string) => void;
  markChatNotificationRead: (chatId: string) => void;
  markAllNotificationsRead: () => void;

  // Toast
  toast: { id: number; message: string; type: 'info' | 'error' | 'success' } | null;
  showToast: (message: string, type?: 'info' | 'error' | 'success') => void;
  dismissToast: () => void;
}

const OxmiContext = createContext<OxmiContextValue | null>(null);

export function OxmiProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<OxmiDatabase>(() => loadDatabase());
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'light' ? 'light' : 'dark';
  });
  const [typingPeers, setTypingPeers] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<OxmiContextValue['toast']>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // ignore quota errors
    }
  }, [db]);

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
      }, 3200);
    },
    []
  );

  const dismissToast = useCallback(() => setToast(null), []);
  const toggleTheme = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);

  const currentUid = db.currentUid;
  const currentUser = currentUid ? db.users[currentUid] ?? null : null;
  const privacy = (currentUid && db.privacySettings[currentUid]) || EMPTY_PRIVACY;

  const isUsernameAvailable = useCallback(
    (username: string, excludeUid?: string) => {
      const norm = Validators.normalizeUsername(username);
      if (!Validators.isValidUsernameFormat(norm)) return false;
      return !Object.values(db.users).some(
        (u) => u.uid !== excludeUid && u.username.toLowerCase() === norm
      );
    },
    [db.users]
  );

  const login = useCallback(
    (email: string, password: string) => {
      const normEmail = email.trim().toLowerCase();
      const entry = Object.entries(db.privateData).find(
        ([, info]) => info.email.toLowerCase() === normEmail
      );
      if (!entry) {
        throw new Error('No account found with that email address.');
      }
      const [uid, info] = entry;
      if (!PinHashHelper.verifySecret(password, info.passwordHash)) {
        throw new Error('Incorrect password. Please try again.');
      }
      setDb((prev) => ({
        ...prev,
        currentUid: uid,
        presence: { ...prev.presence, [uid]: { isOnline: true, lastSeen: Date.now() } },
      }));
    },
    [db.privateData]
  );

  const register = useCallback(
    (payload: RegisterPayload) => {
      const normUsername = Validators.normalizeUsername(payload.username);
      const normEmail = payload.email.trim().toLowerCase();
      if (!Validators.isValidUsernameFormat(normUsername)) {
        throw new Error('Invalid username');
      }
      if (!isUsernameAvailable(normUsername)) {
        throw new Error('Username already taken');
      }
      const emailTaken = Object.values(db.privateData).some(
        (p) => p.email.toLowerCase() === normEmail
      );
      if (emailTaken) {
        throw new Error('An account with this email already exists.');
      }
      const uid = `user_${Date.now()}`;
      const now = Date.now();
      const newUser: AppUser = {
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
      const newPriv: PrivateUserData = {
        email: normEmail,
        phoneNumber: payload.phoneNumber.trim(),
        dateOfBirth: payload.dateOfBirth,
        address: payload.address.trim(),
        passwordHash: PinHashHelper.hashSecret(payload.password),
      };
      setDb((prev) => ({
        ...prev,
        currentUid: uid,
        users: { ...prev.users, [uid]: newUser },
        privateData: { ...prev.privateData, [uid]: newPriv },
        presence: { ...prev.presence, [uid]: { isOnline: true, lastSeen: now } },
        followers: { ...prev.followers, [uid]: [] },
        following: { ...prev.following, [uid]: [] },
        notifications: { ...prev.notifications, [uid]: [] },
        privacySettings: { ...prev.privacySettings, [uid]: { ...EMPTY_PRIVACY } },
      }));
    },
    [db.privateData, isUsernameAvailable]
  );

  const logout = useCallback(() => {
    setDb((prev) => {
      if (!prev.currentUid) return prev;
      return {
        ...prev,
        currentUid: null,
        presence: {
          ...prev.presence,
          [prev.currentUid]: { isOnline: false, lastSeen: Date.now() },
        },
      };
    });
  }, []);

  const resetPassword = useCallback(
    (email: string) => {
      const norm = email.trim().toLowerCase();
      const exists = Object.values(db.privateData).some((p) => p.email.toLowerCase() === norm);
      if (!exists) {
        throw new Error('No account found with that email address.');
      }
    },
    [db.privateData]
  );

  const getUser = useCallback((uid: string) => db.users[uid], [db.users]);
  const getPrivateInfo = useCallback((uid: string) => db.privateData[uid], [db.privateData]);

  const updateProfile = useCallback(
    (data: {
      fullName: string;
      username: string;
      bio: string;
      photoUrl: string;
      phoneNumber?: string;
      dateOfBirth?: string;
      address?: string;
    }) => {
      if (!currentUid) return;
      const normUsername = Validators.normalizeUsername(data.username);
      if (!Validators.isValidUsernameFormat(normUsername)) {
        throw new Error('Invalid username');
      }
      if (!isUsernameAvailable(normUsername, currentUid)) {
        throw new Error('Username already taken');
      }
      setDb((prev) => {
        const user = prev.users[currentUid];
        if (!user) return prev;
        const updatedUser: AppUser = {
          ...user,
          fullName: data.fullName.trim(),
          username: normUsername,
          bio: data.bio.trim(),
          photoUrl: data.photoUrl,
          updatedAt: Date.now(),
        };
        const updatedChats = { ...prev.chats };
        Object.keys(updatedChats).forEach((cid) => {
          const c = updatedChats[cid];
          if (c.participants.includes(currentUid)) {
            updatedChats[cid] = {
              ...c,
              participantMeta: {
                ...c.participantMeta,
                [currentUid]: {
                  uid: currentUid,
                  fullName: updatedUser.fullName,
                  username: updatedUser.username,
                  photoUrl: updatedUser.photoUrl,
                },
              },
            };
          }
        });
        const priv = prev.privateData[currentUid];
        return {
          ...prev,
          users: { ...prev.users, [currentUid]: updatedUser },
          chats: updatedChats,
          privateData: priv
            ? {
                ...prev.privateData,
                [currentUid]: {
                  ...priv,
                  phoneNumber: data.phoneNumber ?? priv.phoneNumber,
                  dateOfBirth: data.dateOfBirth ?? priv.dateOfBirth,
                  address: data.address ?? priv.address,
                },
              }
            : prev.privateData,
        };
      });
    },
    [currentUid, isUsernameAvailable]
  );

  const isFollowing = useCallback(
    (targetUid: string) => {
      if (!currentUid) return false;
      return (db.following[currentUid] ?? []).includes(targetUid);
    },
    [currentUid, db.following]
  );

  const toggleFollow = useCallback(
    (targetUid: string) => {
      if (!currentUid || currentUid === targetUid) return;
      setDb((prev) => {
        const myFollowing = prev.following[currentUid] ?? [];
        const targetFollowers = prev.followers[targetUid] ?? [];
        const currentlyFollowing = myFollowing.includes(targetUid);

        const nextMyFollowing = currentlyFollowing
          ? myFollowing.filter((id) => id !== targetUid)
          : [...myFollowing, targetUid];
        const nextTargetFollowers = currentlyFollowing
          ? targetFollowers.filter((id) => id !== currentUid)
          : Array.from(new Set([...targetFollowers, currentUid]));

        const me = prev.users[currentUid];
        const target = prev.users[targetUid];
        if (!me || !target) return prev;

        const nextUsers = {
          ...prev.users,
          [currentUid]: { ...me, followingCount: nextMyFollowing.length },
          [targetUid]: { ...target, followersCount: nextTargetFollowers.length },
        };

        const nextNotifs = { ...prev.notifications };
        if (!currentlyFollowing) {
          const items = nextNotifs[targetUid] ?? [];
          nextNotifs[targetUid] = [
            {
              id: `notif_follow_${currentUid}_${Date.now()}`,
              type: 'follow',
              senderId: currentUid,
              senderName: me.fullName,
              senderUsername: me.username,
              senderPhotoUrl: me.photoUrl,
              preview: '',
              messageCount: 1,
              isRead: false,
              createdAt: Date.now(),
            },
            ...items,
          ];
        }

        return {
          ...prev,
          users: nextUsers,
          following: { ...prev.following, [currentUid]: nextMyFollowing },
          followers: { ...prev.followers, [targetUid]: nextTargetFollowers },
          notifications: nextNotifs,
        };
      });
    },
    [currentUid]
  );

  const getFollowers = useCallback(
    (uid: string) => (db.followers[uid] ?? []).map((id) => db.users[id]).filter(Boolean),
    [db.followers, db.users]
  );

  const getFollowing = useCallback(
    (uid: string) => (db.following[uid] ?? []).map((id) => db.users[id]).filter(Boolean),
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
    (query: string) => {
      const trimmed = query.trim();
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

  const updatePrivacy = useCallback(
    (updater: (prev: ChatPrivacySettings) => ChatPrivacySettings) => {
      if (!currentUid) return;
      setDb((prev) => ({
        ...prev,
        privacySettings: {
          ...prev.privacySettings,
          [currentUid]: updater(prev.privacySettings[currentUid] ?? EMPTY_PRIVACY),
        },
      }));
    },
    [currentUid]
  );

  const lockChat = useCallback(
    (chatId: string, password: string) => {
      const hash = PinHashHelper.hashSecret(password);
      updatePrivacy((p) => ({ ...p, lockedChats: { ...p.lockedChats, [chatId]: hash } }));
    },
    [updatePrivacy]
  );

  const unlockChat = useCallback(
    (chatId: string) => {
      updatePrivacy((p) => {
        const next = { ...p.lockedChats };
        delete next[chatId];
        return { ...p, lockedChats: next };
      });
    },
    [updatePrivacy]
  );

  const hideProfile = useCallback(
    (peerUid: string, password: string) => {
      if (!currentUid) return;
      const hash = PinHashHelper.hashSecret(password);
      const cid = createChatId(currentUid, peerUid);
      updatePrivacy((p) => ({
        ...p,
        hiddenUsers: { ...p.hiddenUsers, [peerUid]: hash },
        hiddenChats: { ...p.hiddenChats, [cid]: hash },
      }));
    },
    [currentUid, updatePrivacy]
  );

  const blockUser = useCallback(
    (targetUid: string) => {
      if (!currentUid) return;
      updatePrivacy((p) => ({ ...p, blockedUsers: { ...p.blockedUsers, [targetUid]: true } }));
      if ((db.following[currentUid] ?? []).includes(targetUid)) {
        toggleFollow(targetUid);
      }
    },
    [currentUid, db.following, toggleFollow, updatePrivacy]
  );

  const unblockUser = useCallback(
    (targetUid: string) => {
      updatePrivacy((p) => {
        const next = { ...p.blockedUsers };
        delete next[targetUid];
        return { ...p, blockedUsers: next };
      });
    },
    [updatePrivacy]
  );

  const suggestedUsers = useMemo(
    () =>
      Object.values(db.users).filter(
        (u) => u.uid !== currentUid && !isUserHidden(u.uid) && !isBlockedByMe(u.uid)
      ),
    [db.users, currentUid, isUserHidden, isBlockedByMe]
  );

  const searchUsers = useCallback(
    (query: string) => {
      const q = query.trim().toLowerCase();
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
    (peerUid: string) => {
      if (!currentUid) return '';
      const chatId = createChatId(currentUid, peerUid);
      if (db.chats[chatId]) return chatId;
      const me = db.users[currentUid];
      const peer = db.users[peerUid];
      if (!me || !peer) return chatId;
      const newChat: ChatConversation = {
        chatId,
        participants: [currentUid, peerUid],
        participantMeta: {
          [currentUid]: { uid: me.uid, fullName: me.fullName, username: me.username, photoUrl: me.photoUrl },
          [peerUid]: { uid: peer.uid, fullName: peer.fullName, username: peer.username, photoUrl: peer.photoUrl },
        },
        lastMessage: '',
        lastMessageId: '',
        lastMessageSenderId: '',
        lastMessageAt: Date.now(),
        unreadCounts: { [currentUid]: 0, [peerUid]: 0 },
        disappearingMode: '28d',
      };
      setDb((prev) => ({
        ...prev,
        chats: { ...prev.chats, [chatId]: newChat },
        messages: { ...prev.messages, [chatId]: prev.messages[chatId] ?? [] },
      }));
      return chatId;
    },
    [currentUid, db.chats, db.users]
  );

  const getMessages = useCallback(
    (chatId: string) => {
      const now = Date.now();
      return (db.messages[chatId] ?? []).filter((m) => {
        if (currentUid && m.deletedFor.includes(currentUid)) return false;
        if (m.expiresAt && m.expiresAt <= now) return false;
        return true;
      });
    },
    [db.messages, currentUid]
  );

  const setLocalTyping = useCallback((_chatId: string, _isTyping: boolean) => {
    // Ephemeral typing simulation handled cleanly during auto-replies
  }, []);

  const sendMessage = useCallback(
    (chatId: string, peerUid: string, text: string, replyTo?: ChatMessage | null) => {
      if (!currentUid || !text.trim()) return;
      const trimmed = text.trim();
      const now = Date.now();
      const msgId = `msg_${now}_${Math.random().toString(36).slice(2, 7)}`;

      setDb((prev) => {
        const chat = prev.chats[chatId];
        const mode: DisappearingMode = chat?.disappearingMode ?? '28d';
        const me = prev.users[currentUid];
        const peer = prev.users[peerUid];
        const replySenderName = replyTo
          ? replyTo.senderId === currentUid
            ? me?.fullName ?? 'You'
            : peer?.fullName ?? 'User'
          : undefined;

        const newMsg: ChatMessage = {
          id: msgId,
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

        const existingMsgs = prev.messages[chatId] ?? [];
        const updatedChat: ChatConversation = chat
          ? {
              ...chat,
              lastMessage: trimmed,
              lastMessageId: msgId,
              lastMessageSenderId: currentUid,
              lastMessageAt: now,
              unreadCounts: {
                ...chat.unreadCounts,
                [currentUid]: 0,
                [peerUid]: (chat.unreadCounts[peerUid] ?? 0) + 1,
              },
            }
          : {
              chatId,
              participants: [currentUid, peerUid],
              participantMeta: {
                [currentUid]: {
                  uid: currentUid,
                  fullName: me?.fullName ?? 'User',
                  username: me?.username ?? 'user',
                  photoUrl: me?.photoUrl ?? '',
                },
                [peerUid]: {
                  uid: peerUid,
                  fullName: peer?.fullName ?? 'User',
                  username: peer?.username ?? 'user',
                  photoUrl: peer?.photoUrl ?? '',
                },
              },
              lastMessage: trimmed,
              lastMessageId: msgId,
              lastMessageSenderId: currentUid,
              lastMessageAt: now,
              unreadCounts: { [currentUid]: 0, [peerUid]: 1 },
              disappearingMode: '28d',
            };

        return {
          ...prev,
          chats: { ...prev.chats, [chatId]: updatedChat },
          messages: { ...prev.messages, [chatId]: [...existingMsgs, newMsg] },
        };
      });

      // Gentle simulated typing indicator & quick reply for online demo peers
      if (!privacy.blockedUsers[peerUid] && db.presence[peerUid]?.isOnline) {
        const key = `${chatId}:${peerUid}`;
        window.setTimeout(() => {
          setTypingPeers((prev) => ({ ...prev, [key]: true }));
        }, 700);
        window.setTimeout(() => {
          setTypingPeers((prev) => {
            const next = { ...prev };
            delete next[key];
            return next;
          });
        }, 2300);
      }
    },
    [currentUid, db.presence, privacy.blockedUsers]
  );

  const editMessage = useCallback((chatId: string, messageId: string, newText: string) => {
    const trimmed = newText.trim();
    if (!trimmed) return;
    setDb((prev) => {
      const msgs = (prev.messages[chatId] ?? []).map((m) =>
        m.id === messageId ? { ...m, text: trimmed, isEdited: true, editedAt: Date.now() } : m
      );
      const chat = prev.chats[chatId];
      const nextChat =
        chat && chat.lastMessageId === messageId ? { ...chat, lastMessage: trimmed } : chat;
      return {
        ...prev,
        messages: { ...prev.messages, [chatId]: msgs },
        chats: nextChat ? { ...prev.chats, [chatId]: nextChat } : prev.chats,
      };
    });
  }, []);

  const unsendMessage = useCallback((chatId: string, messageId: string) => {
    setDb((prev) => {
      const msgs = (prev.messages[chatId] ?? []).map((m) =>
        m.id === messageId
          ? { ...m, text: 'Message unsent', isUnsent: true, unsentAt: Date.now(), reactions: {} }
          : m
      );
      const chat = prev.chats[chatId];
      const nextChat =
        chat && chat.lastMessageId === messageId
          ? { ...chat, lastMessage: 'Message unsent' }
          : chat;
      const clearedPin =
        nextChat?.pinnedMessage?.messageId === messageId ? { ...nextChat, pinnedMessage: null } : nextChat;
      return {
        ...prev,
        messages: { ...prev.messages, [chatId]: msgs },
        chats: clearedPin ? { ...prev.chats, [chatId]: clearedPin } : prev.chats,
      };
    });
  }, []);

  const deleteMessageForMe = useCallback(
    (chatId: string, messageId: string) => {
      if (!currentUid) return;
      setDb((prev) => {
        const msgs = (prev.messages[chatId] ?? []).map((m) =>
          m.id === messageId
            ? { ...m, deletedFor: Array.from(new Set([...m.deletedFor, currentUid])) }
            : m
        );
        return { ...prev, messages: { ...prev.messages, [chatId]: msgs } };
      });
    },
    [currentUid]
  );

  const toggleReaction = useCallback(
    (chatId: string, messageId: string, emoji: string) => {
      if (!currentUid) return;
      setDb((prev) => {
        const msgs = (prev.messages[chatId] ?? []).map((m) => {
          if (m.id !== messageId) return m;
          const next = { ...m.reactions };
          if (next[currentUid] === emoji) {
            delete next[currentUid];
          } else {
            next[currentUid] = emoji;
          }
          return { ...m, reactions: next };
        });
        return { ...prev, messages: { ...prev.messages, [chatId]: msgs } };
      });
    },
    [currentUid]
  );

  const pinMessage = useCallback(
    (chatId: string, message: ChatMessage) => {
      if (!currentUid) return;
      setDb((prev) => {
        const chat = prev.chats[chatId];
        if (!chat) return prev;
        const sender = prev.users[message.senderId];
        return {
          ...prev,
          chats: {
            ...prev.chats,
            [chatId]: {
              ...chat,
              pinnedMessage: {
                messageId: message.id,
                text: message.text,
                senderId: message.senderId,
                senderName: sender?.fullName ?? 'User',
                pinnedBy: currentUid,
                pinnedAt: Date.now(),
              },
            },
          },
        };
      });
    },
    [currentUid]
  );

  const unpinMessage = useCallback((chatId: string) => {
    setDb((prev) => {
      const chat = prev.chats[chatId];
      if (!chat) return prev;
      return { ...prev, chats: { ...prev.chats, [chatId]: { ...chat, pinnedMessage: null } } };
    });
  }, []);

  const setDisappearingMode = useCallback(
    (chatId: string, mode: DisappearingMode) => {
      if (!currentUid) return;
      setDb((prev) => {
        const chat = prev.chats[chatId];
        if (!chat) return prev;
        return {
          ...prev,
          chats: {
            ...prev.chats,
            [chatId]: {
              ...chat,
              disappearingMode: mode,
              disappearingUpdatedBy: currentUid,
              disappearingUpdatedAt: Date.now(),
            },
          },
        };
      });
    },
    [currentUid]
  );

  const markChatRead = useCallback(
    (chatId: string) => {
      if (!currentUid) return;
      setDb((prev) => {
        const chat = prev.chats[chatId];
        if (!chat) return prev;
        const needsUnreadReset = (chat.unreadCounts[currentUid] ?? 0) > 0;
        const nextNotifs = (prev.notifications[currentUid] ?? []).map((n) =>
          n.chatId === chatId && !n.isRead ? { ...n, isRead: true } : n
        );
        const nextMsgs = (prev.messages[chatId] ?? []).map((m) =>
          m.senderId !== currentUid && !m.readBy.includes(currentUid)
            ? { ...m, readBy: [...m.readBy, currentUid], seenAt: Date.now() }
            : m
        );
        if (!needsUnreadReset && nextMsgs.every((m, idx) => m === (prev.messages[chatId] ?? [])[idx])) {
          return prev;
        }
        return {
          ...prev,
          chats: {
            ...prev.chats,
            [chatId]: {
              ...chat,
              unreadCounts: { ...chat.unreadCounts, [currentUid]: 0 },
            },
          },
          messages: { ...prev.messages, [chatId]: nextMsgs },
          notifications: { ...prev.notifications, [currentUid]: nextNotifs },
        };
      });
    },
    [currentUid]
  );

  const flushAfterViewMessages = useCallback((chatId: string, viewedIds: string[]) => {
    if (viewedIds.length === 0) return;
    const set = new Set(viewedIds);
    setDb((prev) => ({
      ...prev,
      messages: {
        ...prev.messages,
        [chatId]: (prev.messages[chatId] ?? []).filter((m) => !set.has(m.id)),
      },
    }));
  }, []);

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
    (id: string) => {
      if (!currentUid) return;
      setDb((prev) => ({
        ...prev,
        notifications: {
          ...prev.notifications,
          [currentUid]: (prev.notifications[currentUid] ?? []).map((n) =>
            n.id === id ? { ...n, isRead: true } : n
          ),
        },
      }));
    },
    [currentUid]
  );

  const markChatNotificationRead = useCallback(
    (chatId: string) => {
      if (!currentUid) return;
      setDb((prev) => ({
        ...prev,
        notifications: {
          ...prev.notifications,
          [currentUid]: (prev.notifications[currentUid] ?? []).map((n) =>
            n.chatId === chatId ? { ...n, isRead: true } : n
          ),
        },
      }));
    },
    [currentUid]
  );

  const markAllNotificationsRead = useCallback(() => {
    if (!currentUid) return;
    setDb((prev) => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        [currentUid]: (prev.notifications[currentUid] ?? []).map((n) => ({ ...n, isRead: true })),
      },
    }));
  }, [currentUid]);

  const value: OxmiContextValue = {
    db,
    theme,
    toggleTheme,
    currentUid,
    currentUser,
    privacy,
    unreadChatsCount,
    unreadNotifsCount,
    typingPeers,
    setLocalTyping,
    login,
    register,
    logout,
    resetPassword,
    isUsernameAvailable,
    getUser,
    getPrivateInfo,
    updateProfile,
    isFollowing,
    toggleFollow,
    getFollowers,
    getFollowing,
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
    sendMessage,
    editMessage,
    unsendMessage,
    deleteMessageForMe,
    toggleReaction,
    pinMessage,
    unpinMessage,
    setDisappearingMode,
    markChatRead,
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
