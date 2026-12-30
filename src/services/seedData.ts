import type {
  AppNotification,
  AppUser,
  ChatConversation,
  ChatMessage,
  ChatPrivacySettings,
  PrivateUserData,
  UserPresence,
} from '../types/models';
import { createChatId, PinHashHelper } from '../utils/helpers';

export interface OxmiDatabase {
  currentUid: string | null;
  users: Record<string, AppUser>;
  privateData: Record<string, PrivateUserData>;
  presence: Record<string, UserPresence>;
  followers: Record<string, string[]>; // targetUid -> followerUids
  following: Record<string, string[]>; // followerUid -> targetUids
  chats: Record<string, ChatConversation>;
  messages: Record<string, ChatMessage[]>; // chatId -> messages sorted asc
  notifications: Record<string, AppNotification[]>; // recipientUid -> items
  privacySettings: Record<string, ChatPrivacySettings>; // uid -> settings
}

export const DEMO_USER_UID = 'user_me';
export const DEMO_LOGIN_EMAIL = 'demo@oxmichat.app';
export const DEMO_LOGIN_PASSWORD = 'Password123';

export function createSeedDatabase(): OxmiDatabase {
  const now = Date.now();
  const min = 60 * 1000;
  const hr = 60 * min;
  const day = 24 * hr;

  const users: Record<string, AppUser> = {
    user_me: {
      uid: 'user_me',
      fullName: 'Aarav Mehta',
      username: 'aarav_oxmi',
      photoUrl: '',
      bio: 'Building ideas, listening to late-night playlists, and keeping the circle close.',
      followersCount: 3,
      followingCount: 3,
      createdAt: now - 45 * day,
      updatedAt: now - 2 * day,
    },
    user_priya: {
      uid: 'user_priya',
      fullName: 'Priya Sharma',
      username: 'priya.s',
      photoUrl: '',
      bio: 'Product designer & lo-fi enthusiast. Always up for good music recommendations.',
      followersCount: 128,
      followingCount: 64,
      createdAt: now - 90 * day,
      updatedAt: now - 1 * day,
    },
    user_kabir: {
      uid: 'user_kabir',
      fullName: 'Kabir Verma',
      username: 'kabir_v',
      photoUrl: '',
      bio: 'Night owl developer, photography & coffee.',
      followersCount: 84,
      followingCount: 51,
      createdAt: now - 70 * day,
      updatedAt: now - 3 * day,
    },
    user_ananya: {
      uid: 'user_ananya',
      fullName: 'Ananya Rao',
      username: 'ananya.rao',
      photoUrl: '',
      bio: 'Travel stories, acoustic sessions, and quiet weekends.',
      followersCount: 215,
      followingCount: 92,
      createdAt: now - 120 * day,
      updatedAt: now - 4 * hr,
    },
    user_rohan: {
      uid: 'user_rohan',
      fullName: 'Rohan Kapoor',
      username: 'rohan_k',
      photoUrl: '',
      bio: 'Film scores, cricket, and midnight drives.',
      followersCount: 49,
      followingCount: 43,
      createdAt: now - 30 * day,
      updatedAt: now - 6 * hr,
    },
    user_zoya: {
      uid: 'user_zoya',
      fullName: 'Zoya Khan',
      username: 'zoya.creates',
      photoUrl: '',
      bio: 'Motion designer exploring clean interfaces and indie pop.',
      followersCount: 162,
      followingCount: 77,
      createdAt: now - 60 * day,
      updatedAt: now - 12 * hr,
    },
  };

  const defaultPwHash = PinHashHelper.hashSecret(DEMO_LOGIN_PASSWORD);

  const privateData: Record<string, PrivateUserData> = {
    user_me: {
      email: DEMO_LOGIN_EMAIL,
      phoneNumber: '+91 98765 43210',
      dateOfBirth: '1999-05-14',
      address: 'Mumbai, Maharashtra',
      passwordHash: defaultPwHash,
    },
    user_priya: {
      email: 'priya@oxmichat.app',
      phoneNumber: '+91 98111 22334',
      dateOfBirth: '2000-08-22',
      address: 'Bengaluru, Karnataka',
      passwordHash: defaultPwHash,
    },
    user_kabir: {
      email: 'kabir@oxmichat.app',
      phoneNumber: '+91 98222 33445',
      dateOfBirth: '1998-02-11',
      address: 'Delhi, India',
      passwordHash: defaultPwHash,
    },
    user_ananya: {
      email: 'ananya@oxmichat.app',
      phoneNumber: '+91 98333 44556',
      dateOfBirth: '2001-11-03',
      address: 'Pune, Maharashtra',
      passwordHash: defaultPwHash,
    },
    user_rohan: {
      email: 'rohan@oxmichat.app',
      phoneNumber: '+91 98444 55667',
      dateOfBirth: '1997-07-19',
      address: 'Jaipur, Rajasthan',
      passwordHash: defaultPwHash,
    },
    user_zoya: {
      email: 'zoya@oxmichat.app',
      phoneNumber: '+91 98555 66778',
      dateOfBirth: '2000-03-28',
      address: 'Hyderabad, Telangana',
      passwordHash: defaultPwHash,
    },
  };

  const presence: Record<string, UserPresence> = {
    user_me: { isOnline: true, lastSeen: now },
    user_priya: { isOnline: true, lastSeen: now },
    user_kabir: { isOnline: false, lastSeen: now - 18 * min },
    user_ananya: { isOnline: true, lastSeen: now },
    user_rohan: { isOnline: false, lastSeen: now - 3 * hr },
    user_zoya: { isOnline: true, lastSeen: now },
  };

  const chatPriyaId = createChatId('user_me', 'user_priya');
  const chatKabirId = createChatId('user_me', 'user_kabir');
  const chatAnanyaId = createChatId('user_me', 'user_ananya');

  const priyaMessages: ChatMessage[] = [
    {
      id: 'm_p_1',
      chatId: chatPriyaId,
      senderId: 'user_priya',
      recipientId: 'user_me',
      text: 'Hey Aarav! Have you checked out the new OXMI Music tab yet?',
      createdAt: now - 3 * hr,
      disappearingMode: '28d',
      readBy: ['user_priya', 'user_me'],
      deletedFor: [],
      reactions: { user_me: '🔥' },
    },
    {
      id: 'm_p_2',
      chatId: chatPriyaId,
      senderId: 'user_me',
      recipientId: 'user_priya',
      text: 'Just tried it — the synced lyrics and sleep timer are super smooth.',
      createdAt: now - 2.5 * hr,
      disappearingMode: '28d',
      readBy: ['user_me', 'user_priya'],
      replyToMessageId: 'm_p_1',
      replyToText: 'Hey Aarav! Have you checked out the new OXMI Music tab yet?',
      replyToSenderId: 'user_priya',
      replyToSenderName: 'Priya Sharma',
      deletedFor: [],
      reactions: {},
    },
    {
      id: 'm_p_3',
      chatId: chatPriyaId,
      senderId: 'user_priya',
      recipientId: 'user_me',
      text: 'Nice! Let me know what playlist you put together for tonight.',
      createdAt: now - 14 * min,
      disappearingMode: '28d',
      readBy: ['user_priya'],
      deletedFor: [],
      reactions: {},
    },
  ];

  const kabirMessages: ChatMessage[] = [
    {
      id: 'm_k_1',
      chatId: chatKabirId,
      senderId: 'user_kabir',
      recipientId: 'user_me',
      text: 'Switched this chat to 24h disappearing mode for testing.',
      createdAt: now - 1 * day,
      disappearingMode: '24h',
      expiresAt: now + 2 * hr,
      readBy: ['user_kabir', 'user_me'],
      deletedFor: [],
      reactions: { user_me: '👍' },
    },
    {
      id: 'm_k_2',
      chatId: chatKabirId,
      senderId: 'user_me',
      recipientId: 'user_kabir',
      text: 'Works cleanly! Are we still on for coffee tomorrow at 5?',
      createdAt: now - 5 * hr,
      disappearingMode: '24h',
      expiresAt: now + 19 * hr,
      readBy: ['user_me', 'user_kabir'],
      deletedFor: [],
      reactions: {},
    },
  ];

  const ananyaMessages: ChatMessage[] = [
    {
      id: 'm_a_1',
      chatId: chatAnanyaId,
      senderId: 'user_ananya',
      recipientId: 'user_me',
      text: 'Sent you the weekend trip shots! Love the new dark navy theme.',
      createdAt: now - 2 * day,
      disappearingMode: '28d',
      readBy: ['user_ananya', 'user_me'],
      deletedFor: [],
      reactions: { user_me: '❤️' },
    },
  ];

  const chats: Record<string, ChatConversation> = {
    [chatPriyaId]: {
      chatId: chatPriyaId,
      participants: ['user_me', 'user_priya'],
      participantMeta: {
        user_me: { uid: 'user_me', fullName: 'Aarav Mehta', username: 'aarav_oxmi', photoUrl: '' },
        user_priya: { uid: 'user_priya', fullName: 'Priya Sharma', username: 'priya.s', photoUrl: '' },
      },
      lastMessage: priyaMessages[priyaMessages.length - 1].text,
      lastMessageId: priyaMessages[priyaMessages.length - 1].id,
      lastMessageSenderId: 'user_priya',
      lastMessageAt: now - 14 * min,
      unreadCounts: { user_me: 1, user_priya: 0 },
      pinnedMessage: {
        messageId: 'm_p_2',
        text: 'Just tried it — the synced lyrics and sleep timer are super smooth.',
        senderId: 'user_me',
        senderName: 'Aarav Mehta',
        pinnedBy: 'user_priya',
        pinnedAt: now - 2 * hr,
      },
      disappearingMode: '28d',
    },
    [chatKabirId]: {
      chatId: chatKabirId,
      participants: ['user_me', 'user_kabir'],
      participantMeta: {
        user_me: { uid: 'user_me', fullName: 'Aarav Mehta', username: 'aarav_oxmi', photoUrl: '' },
        user_kabir: { uid: 'user_kabir', fullName: 'Kabir Verma', username: 'kabir_v', photoUrl: '' },
      },
      lastMessage: kabirMessages[kabirMessages.length - 1].text,
      lastMessageId: kabirMessages[kabirMessages.length - 1].id,
      lastMessageSenderId: 'user_me',
      lastMessageAt: now - 5 * hr,
      unreadCounts: { user_me: 0, user_kabir: 0 },
      disappearingMode: '24h',
    },
    [chatAnanyaId]: {
      chatId: chatAnanyaId,
      participants: ['user_me', 'user_ananya'],
      participantMeta: {
        user_me: { uid: 'user_me', fullName: 'Aarav Mehta', username: 'aarav_oxmi', photoUrl: '' },
        user_ananya: { uid: 'user_ananya', fullName: 'Ananya Rao', username: 'ananya.rao', photoUrl: '' },
      },
      lastMessage: ananyaMessages[ananyaMessages.length - 1].text,
      lastMessageId: ananyaMessages[ananyaMessages.length - 1].id,
      lastMessageSenderId: 'user_ananya',
      lastMessageAt: now - 2 * day,
      unreadCounts: { user_me: 0, user_ananya: 0 },
      disappearingMode: '28d',
    },
  };

  const notifications: Record<string, AppNotification[]> = {
    user_me: [
      {
        id: `msg_active_${chatPriyaId}`,
        type: 'message',
        senderId: 'user_priya',
        senderName: 'Priya Sharma',
        senderUsername: 'priya.s',
        senderPhotoUrl: '',
        chatId: chatPriyaId,
        preview: 'Nice! Let me know what playlist you put together for tonight.',
        messageCount: 1,
        isRead: false,
        createdAt: now - 14 * min,
      },
      {
        id: 'notif_follow_zoya',
        type: 'follow',
        senderId: 'user_zoya',
        senderName: 'Zoya Khan',
        senderUsername: 'zoya.creates',
        senderPhotoUrl: '',
        preview: '',
        messageCount: 1,
        isRead: false,
        createdAt: now - 2 * hr,
      },
      {
        id: 'notif_follow_ananya',
        type: 'follow',
        senderId: 'user_ananya',
        senderName: 'Ananya Rao',
        senderUsername: 'ananya.rao',
        senderPhotoUrl: '',
        preview: '',
        messageCount: 1,
        isRead: true,
        createdAt: now - 3 * day,
      },
    ],
  };

  return {
    currentUid: 'user_me',
    users,
    privateData,
    presence,
    followers: {
      user_me: ['user_priya', 'user_ananya', 'user_zoya'],
      user_priya: ['user_me'],
      user_kabir: ['user_me'],
      user_ananya: ['user_me'],
      user_rohan: [],
      user_zoya: [],
    },
    following: {
      user_me: ['user_priya', 'user_kabir', 'user_ananya'],
      user_priya: ['user_me'],
      user_ananya: ['user_me'],
      user_zoya: ['user_me'],
      user_kabir: [],
      user_rohan: [],
    },
    chats,
    messages: {
      [chatPriyaId]: priyaMessages,
      [chatKabirId]: kabirMessages,
      [chatAnanyaId]: ananyaMessages,
    },
    notifications,
    privacySettings: {
      user_me: {
        lockedChats: {},
        hiddenChats: {},
        hiddenUsers: {},
        blockedUsers: {},
      },
    },
  };
}
