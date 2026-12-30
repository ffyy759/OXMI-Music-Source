import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../domain/entities/app_notification.dart';
import '../../domain/entities/chat_conversation.dart';
import '../../domain/entities/chat_privacy_settings.dart';
import 'app_providers.dart';

/// Real-time 1-to-1 conversation list for the signed-in user (includes hidden).
final conversationsProvider = StreamProvider<List<ChatConversation>>((ref) {
  final uid = ref.watch(authUidProvider).asData?.value;
  if (uid == null) return Stream.value(const []);
  return ref.watch(chatRepositoryProvider).watchConversations(uid);
});

/// Real-time private chat lock/hide settings for the signed-in user.
final chatPrivacySettingsProvider = StreamProvider<ChatPrivacySettings>((ref) {
  final uid = ref.watch(authUidProvider).asData?.value;
  if (uid == null) return Stream.value(ChatPrivacySettings.empty);
  return ref.watch(chatPrivacyRepositoryProvider).watchSettings(uid);
});

/// Conversations excluding any chat or peer hidden by the current user.
final visibleConversationsProvider = Provider<AsyncValue<List<ChatConversation>>>((ref) {
  final uid = ref.watch(authUidProvider).asData?.value ?? '';
  final chatsAsync = ref.watch(conversationsProvider);
  final privacy =
      ref.watch(chatPrivacySettingsProvider).asData?.value ?? ChatPrivacySettings.empty;

  return chatsAsync.whenData(
    (chats) => chats
        .where(
          (c) => !privacy.isChatOrPeerHidden(
            c.chatId,
            c.otherUserId(uid),
            currentUid: uid,
          ),
        )
        .toList(),
  );
});

/// Live summary for a single conversation (used for real-time pinned message banner).
final chatConversationProvider =
    StreamProvider.family<ChatConversation?, String>((ref, chatId) {
  if (chatId.isEmpty) return Stream.value(null);
  return ref.watch(chatRepositoryProvider).watchConversation(chatId);
});

/// Total unread message badge count across all visible (non-hidden, non-blocked) chats.
final totalUnreadChatsProvider = Provider<int>((ref) {
  final uid = ref.watch(authUidProvider).asData?.value;
  final chats = ref.watch(visibleConversationsProvider).asData?.value ?? const [];
  final privacy =
      ref.watch(chatPrivacySettingsProvider).asData?.value ?? ChatPrivacySettings.empty;
  if (uid == null) return 0;
  var total = 0;
  for (final chat in chats) {
    if (privacy.isBlocked(chat.otherUserId(uid))) continue;
    total += chat.unreadCountFor(uid);
  }
  return total;
});

typedef TypingKey = ({String chatId, String peerUid});

/// Real-time ephemeral typing status for the peer inside a chat.
final peerTypingProvider =
    StreamProvider.family<bool, TypingKey>((ref, key) {
  final ready = ref.watch(firebaseReadyProvider);
  if (!ready || key.chatId.isEmpty || key.peerUid.isEmpty) {
    return Stream.value(false);
  }
  return ref.watch(presenceRepositoryProvider).watchPeerTyping(
        chatId: key.chatId,
        peerUid: key.peerUid,
      );
});

/// Raw in-app notifications stream for the signed-in user.
final notificationsProvider = StreamProvider<List<AppNotification>>((ref) {
  final uid = ref.watch(authUidProvider).asData?.value;
  if (uid == null) return Stream.value(const []);
  return ref.watch(notificationRepositoryProvider).watchNotifications(uid);
});

/// In-app notifications excluding hidden or blocked users/chats.
final visibleNotificationsProvider = Provider<AsyncValue<List<AppNotification>>>((ref) {
  final uid = ref.watch(authUidProvider).asData?.value ?? '';
  final notifsAsync = ref.watch(notificationsProvider);
  final privacy =
      ref.watch(chatPrivacySettingsProvider).asData?.value ?? ChatPrivacySettings.empty;

  return notifsAsync.whenData(
    (items) => items.where((n) {
      if (privacy.isBlocked(n.senderId)) return false;
      if (privacy.isUserHidden(n.senderId, currentUid: uid)) return false;
      if (n.chatId != null && n.chatId!.isNotEmpty && privacy.isHidden(n.chatId!)) {
        return false;
      }
      return true;
    }).toList(),
  );
});

/// Unread notification badge count excluding hidden or blocked users/chats.
final unreadNotificationsCountProvider = Provider<int>((ref) {
  final items = ref.watch(visibleNotificationsProvider).asData?.value ?? const [];
  final groupedChatIds = <String>{};
  var count = 0;
  for (final n in items) {
    if (n.isRead) continue;
    if (n.type == AppNotificationType.message &&
        n.chatId != null &&
        n.chatId!.isNotEmpty) {
      if (groupedChatIds.add(n.chatId!)) {
        count += 1;
      }
    } else {
      count += 1;
    }
  }
  return count;
});
