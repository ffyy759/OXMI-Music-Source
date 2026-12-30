import 'package:cloud_firestore/cloud_firestore.dart';

import '../entities/app_user.dart';
import '../entities/chat_conversation.dart';
import '../entities/chat_message.dart';
import '../entities/disappearing_mode.dart';

class MessagesPage {
  const MessagesPage({
    required this.messages,
    this.lastDocument,
    this.hasMore = false,
  });

  final List<ChatMessage> messages;
  final DocumentSnapshot<Map<String, dynamic>>? lastDocument;
  final bool hasMore;
}

/// One-to-one real-time messaging repository contract with pagination support.
abstract class ChatRepository {
  Stream<List<ChatConversation>> watchConversations(String currentUid);
  Stream<ChatConversation?> watchConversation(String chatId);
  Stream<List<ChatMessage>> watchLatestMessages(String chatId, {int limit});
  Future<MessagesPage> fetchOlderMessages(
    String chatId, {
    required DocumentSnapshot<Map<String, dynamic>> startAfter,
    int limit,
  });
  Future<String> ensureConversation({
    required AppUser currentUser,
    required AppUser peerUser,
  });
  Future<void> sendMessage({
    required String chatId,
    required AppUser sender,
    required AppUser recipient,
    required String text,
    DisappearingMode disappearingMode = DisappearingMode.days28,
    ChatMessage? replyTo,
    String? replyToSenderName,
  });
  Future<void> updateDisappearingMode({
    required String chatId,
    required DisappearingMode mode,
    required String updatedByUid,
  });
  Future<void> markMessagesSeen({
    required String chatId,
    required String readerUid,
    required List<String> messageIds,
  });
  Future<void> deleteSeenAfterViewMessages({
    required String chatId,
    required List<String> messageIds,
  });
  Future<void> purgeExpiredMessages({
    required String chatId,
    List<String> knownExpiredIds = const [],
  });
  Future<void> editMessage({
    required String chatId,
    required String messageId,
    required String newText,
  });
  Future<void> unsendMessage({
    required String chatId,
    required String messageId,
  });
  Future<void> deleteMessageForMe({
    required String chatId,
    required String messageId,
    required String uid,
  });
  Future<void> toggleReaction({
    required String chatId,
    required String messageId,
    required String uid,
    required String emoji,
    required String? currentEmoji,
  });
  Future<void> pinMessage({
    required String chatId,
    required ChatMessage message,
    required String senderName,
    required String pinnedByUid,
  });
  Future<void> unpinMessage({
    required String chatId,
  });
  Future<void> markChatRead({
    required String chatId,
    required String readerUid,
  });
}
