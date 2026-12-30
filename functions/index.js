const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const admin = require('firebase-admin');

admin.initializeApp();

const db = admin.firestore();
const messaging = admin.messaging();

const RETENTION_DAYS = 28;
const RETENTION_MS = RETENTION_DAYS * 24 * 60 * 60 * 1000;

/**
 * Sends a targeted FCM push notification whenever a new chat message is created.
 * - Includes sender name, sender avatar (when available), and message preview.
 * - Never notifies the sender.
 * - Computes recipient's total unread messages count and attaches it to:
 *   - Android `notificationCount` (launcher icon badge number when app is closed)
 *   - iOS `apns.payload.aps.badge` (app icon badge number on iOS)
 *   - `data.unreadCount` (used by foreground local notification handler)
 * - Uses `chat_${chatId}` as Android tag so tray notifications stay grouped per chat.
 * - Automatically prunes invalid/expired FCM tokens.
 */
exports.onNewChatMessage = onDocumentCreated(
  'chats/{chatId}/messages/{messageId}',
  async (event) => {
    const snap = event.data;
    if (!snap) return;

    const message = snap.data();
    const { chatId, messageId } = event.params;
    const senderId = message.senderId;
    const recipientId = message.recipientId;
    const text = (message.text || '').toString().trim();

    if (!senderId || !recipientId || senderId === recipientId || !text) {
      return;
    }

    // Fetch sender public profile, recipient private FCM tokens, privacy settings, and recipient chats in parallel
    const [senderDoc, tokensDoc, settingsDoc, recipientChatsSnap] = await Promise.all([
      db.collection('users').doc(senderId).get(),
      db
        .collection('users')
        .doc(recipientId)
        .collection('private')
        .doc('tokens')
        .get(),
      db
        .collection('users')
        .doc(recipientId)
        .collection('private')
        .doc('chat_settings')
        .get(),
      db
        .collection('chats')
        .where('participants', 'array-contains', recipientId)
        .limit(100)
        .get(),
    ]);

    if (settingsDoc.exists) {
      const settings = settingsDoc.data() || {};
      const blockedUsers = settings.blockedUsers || {};
      const hiddenUsers = settings.hiddenUsers || {};
      const hiddenChats = settings.hiddenChats || {};
      if (blockedUsers[senderId] === true || hiddenUsers[senderId] || hiddenChats[chatId]) {
        return;
      }
    }

    if (!tokensDoc.exists) return;
    const rawTokens = tokensDoc.data()?.tokens;
    const tokens = Array.isArray(rawTokens)
      ? [...new Set(rawTokens.filter((t) => typeof t === 'string' && t.length > 0))]
      : [];
    if (tokens.length === 0) return;

    // Total unread messages across all recipient chats for Instagram-style app icon badge.
    let totalUnread = 0;
    let thisChatUnread = 0;
    recipientChatsSnap.forEach((doc) => {
      const counts = doc.data()?.unreadCounts || {};
      const val = Number(counts[recipientId] || 0);
      if (Number.isFinite(val) && val > 0) {
        totalUnread += val;
        if (doc.id === chatId) {
          thisChatUnread = val;
        }
      }
    });
    const badgeCount = Math.max(1, totalUnread);

    const senderData = senderDoc.data() || {};
    const senderName = senderData.fullName || 'OXMI CHAT';
    const senderPhotoUrl = senderData.photoUrl || '';
    const preview = text.length > 110 ? `${text.slice(0, 110)}…` : text;
    const bodyText =
      thisChatUnread > 1 ? `${thisChatUnread} new messages: ${preview}` : preview;

    const payload = {
      tokens,
      notification: {
        title: senderName,
        body: bodyText,
        ...(senderPhotoUrl ? { imageUrl: senderPhotoUrl } : {}),
      },
      data: {
        chatId,
        senderId,
        senderName,
        messageId,
        preview,
        unreadCount: String(badgeCount),
        chatUnreadCount: String(Math.max(1, thisChatUnread)),
        click_action: 'FLUTTER_NOTIFICATION_CLICK',
      },
      android: {
        priority: 'high',
        notification: {
          channelId: 'oxmi_chat_messages',
          icon: 'ic_stat_oxmi',
          color: '#6D28D9',
          tag: `chat_${chatId}`,
          notificationCount: badgeCount,
          ...(senderPhotoUrl ? { imageUrl: senderPhotoUrl } : {}),
        },
      },
      apns: {
        payload: {
          aps: {
            badge: badgeCount,
            sound: 'default',
            'thread-id': chatId,
          },
        },
      },
    };

    const response = await messaging.sendEachForMulticast(payload);

    // Clean up expired or unregistered tokens
    const invalidTokens = [];
    response.responses.forEach((res, idx) => {
      if (!res.success) {
        const code = res.error?.code;
        if (
          code === 'messaging/invalid-registration-token' ||
          code === 'messaging/registration-token-not-registered'
        ) {
          invalidTokens.push(tokens[idx]);
        }
      }
    });

    if (invalidTokens.length > 0) {
      await db
        .collection('users')
        .doc(recipientId)
        .collection('private')
        .doc('tokens')
        .set(
          {
            tokens: admin.firestore.FieldValue.arrayRemove(...invalidTokens),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
    }
  }
);

/**
 * Scheduled cleanup running every 24 hours:
 * Deletes all chat messages older than 28 days, removes empty/stale chat documents,
 * clears expired pinned message banners, and purges notifications older than 28 days
 * so Firebase Firestore storage stays lean and never fills up.
 */
exports.cleanupExpiredChats = onSchedule('every 24 hours', async () => {
  const now = admin.firestore.Timestamp.now();
  const cutoff = admin.firestore.Timestamp.fromMillis(Date.now() - RETENTION_MS);
  let deletedMessages = 0;
  let deletedChats = 0;
  let deletedNotifications = 0;

  // 1) Clean expired messages (24h, 7d, 28d via expiresAt + legacy 28d createdAt),
  //    clear stale pinned/lastMessage previews, and remove empty stale conversations.
  let lastChatDoc = null;
  while (true) {
    let chatsQuery = db
      .collection('chats')
      .orderBy(admin.firestore.FieldPath.documentId())
      .limit(200);
    if (lastChatDoc) {
      chatsQuery = chatsQuery.startAfter(lastChatDoc);
    }
    const chatsSnap = await chatsQuery.get();
    if (chatsSnap.empty) break;
    lastChatDoc = chatsSnap.docs[chatsSnap.docs.length - 1];

    for (const chatDoc of chatsSnap.docs) {
      const deletedIds = new Set();

      // Delete messages whose disappearing timer (`expiresAt`) has passed
      while (true) {
        const expiredByTimerSnap = await chatDoc.ref
          .collection('messages')
          .where('expiresAt', '<=', now)
          .limit(400)
          .get();
        if (expiredByTimerSnap.empty) break;

        const batch = db.batch();
        expiredByTimerSnap.docs.forEach((doc) => {
          deletedIds.add(doc.id);
          batch.delete(doc.ref);
        });
        await batch.commit();
        deletedMessages += expiredByTimerSnap.size;
      }

      // Fallback: delete legacy messages without `expiresAt` older than 28 days
      while (true) {
        const oldMsgsSnap = await chatDoc.ref
          .collection('messages')
          .where('createdAt', '<=', cutoff)
          .limit(400)
          .get();
        if (oldMsgsSnap.empty) break;

        const batch = db.batch();
        oldMsgsSnap.docs.forEach((doc) => {
          deletedIds.add(doc.id);
          batch.delete(doc.ref);
        });
        await batch.commit();
        deletedMessages += oldMsgsSnap.size;
      }

      const chatData = chatDoc.data() || {};
      const lastAt = chatData.lastMessageAt;
      const chatExpiresAt = chatData.expiresAt;
      const isChatStale =
        (lastAt && typeof lastAt.toMillis === 'function' && lastAt.toMillis() <= cutoff.toMillis()) ||
        (!lastAt && chatExpiresAt && typeof chatExpiresAt.toMillis === 'function' && chatExpiresAt.toMillis() <= now.toMillis());

      const latestRemainingSnap = await chatDoc.ref
        .collection('messages')
        .orderBy('createdAt', 'desc')
        .limit(1)
        .get();

      if (latestRemainingSnap.empty && isChatStale) {
        await chatDoc.ref.delete();
        deletedChats += 1;
        continue;
      }

      const chatUpdates = {};
      const pinned = chatData.pinnedMessage;
      if (pinned) {
        const pinnedAt = pinned.pinnedAt;
        const pinnedExpired =
          pinnedAt && typeof pinnedAt.toMillis === 'function' && pinnedAt.toMillis() <= cutoff.toMillis();
        if (
          pinnedExpired ||
          (pinned.messageId && deletedIds.has(pinned.messageId)) ||
          latestRemainingSnap.empty
        ) {
          chatUpdates.pinnedMessage = admin.firestore.FieldValue.delete();
        }
      }

      const lastId = (chatData.lastMessageId || '').toString();
      const shouldClearLast =
        (latestRemainingSnap.empty && (chatData.lastMessage || lastId)) ||
        (lastId && deletedIds.has(lastId));
      if (shouldClearLast) {
        if (latestRemainingSnap.empty) {
          chatUpdates.lastMessage = '';
          chatUpdates.lastMessageId = '';
          chatUpdates.lastMessageSenderId = '';
        } else {
          const latest = latestRemainingSnap.docs[0];
          const latestData = latest.data() || {};
          const rawText = (latestData.text || '').toString();
          chatUpdates.lastMessage = latestData.isUnsent
            ? 'This message was unsent'
            : rawText.length > 100
              ? `${rawText.slice(0, 100)}…`
              : rawText;
          chatUpdates.lastMessageId = latest.id;
          chatUpdates.lastMessageSenderId = (latestData.senderId || '').toString();
        }
      }

      if (Object.keys(chatUpdates).length > 0) {
        await chatDoc.ref.update(chatUpdates);
      }
    }

    if (chatsSnap.size < 200) break;
  }

  // 2) Clean notifications older than 28 days (paginated safely so other `items`
  // subcollections like followers/following are skipped without looping).
  let lastNotifDoc = null;
  while (true) {
    let query = db
      .collectionGroup('items')
      .where('createdAt', '<=', cutoff)
      .orderBy('createdAt', 'asc')
      .limit(400);
    if (lastNotifDoc) {
      query = query.startAfter(lastNotifDoc);
    }

    const oldItemsSnap = await query.get();
    if (oldItemsSnap.empty) break;

    lastNotifDoc = oldItemsSnap.docs[oldItemsSnap.docs.length - 1];
    const batch = db.batch();
    let batchDeletes = 0;

    oldItemsSnap.docs.forEach((doc) => {
      // Only delete docs inside `notifications/{uid}/items` (never followers/following)
      if (doc.ref.path.startsWith('notifications/')) {
        batch.delete(doc.ref);
        batchDeletes += 1;
        deletedNotifications += 1;
      }
    });

    if (batchDeletes > 0) {
      await batch.commit();
    }
    if (oldItemsSnap.size < 400) break;
  }

  console.log(
    `OXMI 28-day cleanup finished: deletedMessages=${deletedMessages}, deletedChats=${deletedChats}, deletedNotifications=${deletedNotifications}`
  );
});
