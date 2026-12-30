import 'package:cloud_firestore/cloud_firestore.dart';

import '../../core/constants/app_constants.dart';
import '../../core/errors/app_exception.dart';
import '../../core/utils/chat_id_helper.dart';
import '../../domain/entities/app_user.dart';
import '../../domain/entities/chat_conversation.dart';
import '../../domain/entities/chat_message.dart';
import '../../domain/entities/disappearing_mode.dart';
import '../../domain/repositories/chat_repository.dart';

class FirestoreChatRepository implements ChatRepository {
  FirestoreChatRepository({FirebaseFirestore? firestore})
      : _firestore = firestore ?? FirebaseFirestore.instance;

  final FirebaseFirestore _firestore;

  CollectionReference<Map<String, dynamic>> get _chats =>
      _firestore.collection(AppConstants.chatsCollection);

  @override
  Stream<List<ChatConversation>> watchConversations(String currentUid) {
    return _chats
        .where('participants', arrayContains: currentUid)
        .orderBy('lastMessageAt', descending: true)
        .limit(50)
        .snapshots()
        .map(
          (snap) => snap.docs
              .map((doc) => ChatConversation.fromMap(doc.id, doc.data()))
              .toList(),
        );
  }

  @override
  Stream<ChatConversation?> watchConversation(String chatId) {
    return _chats.doc(chatId).snapshots().map((snap) {
      if (!snap.exists || snap.data() == null) return null;
      return ChatConversation.fromMap(snap.id, snap.data()!);
    });
  }

  @override
  Stream<List<ChatMessage>> watchLatestMessages(
    String chatId, {
    int limit = AppConstants.messagesPageSize,
  }) {
    return _chats
        .doc(chatId)
        .collection(AppConstants.messagesSubcollection)
        .orderBy('createdAt', descending: true)
        .limit(limit)
        .snapshots(includeMetadataChanges: true)
        .map(
          (snap) => snap.docs
              .map(
                (doc) => ChatMessage.fromMap(
                  doc.id,
                  doc.data(),
                  isPending: doc.metadata.hasPendingWrites,
                ),
              )
              .where((m) => m.isPending || !m.isExpired)
              .toList(),
        );
  }

  @override
  Future<MessagesPage> fetchOlderMessages(
    String chatId, {
    required DocumentSnapshot<Map<String, dynamic>> startAfter,
    int limit = AppConstants.messagesPageSize,
  }) async {
    try {
      final cutoff = AppConstants.retentionCutoff();
      final snap = await _chats
          .doc(chatId)
          .collection(AppConstants.messagesSubcollection)
          .orderBy('createdAt', descending: true)
          .startAfterDocument(startAfter)
          .limit(limit)
          .get();

      final allParsed = snap.docs
          .map((doc) => ChatMessage.fromMap(doc.id, doc.data()))
          .toList();
      final messages = allParsed.where((m) => !m.isExpired).toList();

      final hitRetentionCutoff = allParsed.any(
        (m) => m.createdAt != null && !m.createdAt!.isAfter(cutoff),
      );

      return MessagesPage(
        messages: messages,
        lastDocument: snap.docs.isNotEmpty ? snap.docs.last : null,
        hasMore: snap.docs.length == limit && !hitRetentionCutoff,
      );
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Future<String> ensureConversation({
    required AppUser currentUser,
    required AppUser peerUser,
  }) async {
    final chatId = ChatIdHelper.create(currentUser.uid, peerUser.uid);
    final chatRef = _chats.doc(chatId);

    try {
      final existing = await chatRef.get();
      if (!existing.exists) {
        final participants = [currentUser.uid, peerUser.uid]..sort();
        await chatRef.set({
          'participants': participants,
          'participantMeta': {
            currentUser.uid: currentUser.toPublicMetaMap(),
            peerUser.uid: peerUser.toPublicMetaMap(),
          },
          'lastMessage': '',
          'lastMessageId': '',
          'lastMessageSenderId': '',
          'lastMessageAt': FieldValue.serverTimestamp(),
          'disappearingMode': DisappearingMode.days28.value,
          'unreadCounts': {
            currentUser.uid: 0,
            peerUser.uid: 0,
          },
          'createdAt': FieldValue.serverTimestamp(),
          'updatedAt': FieldValue.serverTimestamp(),
        });
      }
      return chatId;
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Future<void> sendMessage({
    required String chatId,
    required AppUser sender,
    required AppUser recipient,
    required String text,
    DisappearingMode disappearingMode = DisappearingMode.days28,
    ChatMessage? replyTo,
    String? replyToSenderName,
  }) async {
    final trimmed = text.trim();
    if (trimmed.isEmpty) return;

    try {
      final chatRef = _chats.doc(chatId);
      final msgRef = chatRef.collection(AppConstants.messagesSubcollection).doc();
      final now = FieldValue.serverTimestamp();
      final preview =
          trimmed.length > 100 ? '${trimmed.substring(0, 100)}…' : trimmed;
      final participants = [sender.uid, recipient.uid]..sort();

      final batch = _firestore.batch();

      final expiresAt = Timestamp.fromDate(
        disappearingMode.expiresAtFrom(DateTime.now()),
      );
      final notifExpiresAt = Timestamp.fromDate(AppConstants.nextExpiryDate());
      final msgData = <String, dynamic>{
        'chatId': chatId,
        'senderId': sender.uid,
        'recipientId': recipient.uid,
        'text': trimmed,
        'createdAt': now,
        'expiresAt': expiresAt,
        'disappearingMode': disappearingMode.value,
        'readBy': [sender.uid],
        'isEdited': false,
        'isUnsent': false,
        'deletedFor': <String>[],
        'reactions': <String, String>{},
      };

      if (replyTo != null && !replyTo.isUnsent) {
        final replySnippet = replyTo.text.length > 120
            ? '${replyTo.text.substring(0, 120)}…'
            : replyTo.text;
        msgData['replyToMessageId'] = replyTo.id;
        msgData['replyToText'] = replySnippet;
        msgData['replyToSenderId'] = replyTo.senderId;
        msgData['replyToSenderName'] = replyToSenderName ??
            (replyTo.senderId == sender.uid
                ? sender.fullName
                : recipient.fullName);
      }

      batch.set(msgRef, msgData);

      batch.set(
        chatRef,
        {
          'participants': participants,
          'participantMeta': {
            sender.uid: sender.toPublicMetaMap(),
            recipient.uid: recipient.toPublicMetaMap(),
          },
          'lastMessage': preview,
          'lastMessageId': msgRef.id,
          'lastMessageSenderId': sender.uid,
          'lastMessageAt': now,
          'updatedAt': now,
          'expiresAt': notifExpiresAt,
          'unreadCounts': {
            sender.uid: 0,
            recipient.uid: FieldValue.increment(1),
          },
        },
        SetOptions(merge: true),
      );

      // Grouped unread notification: all unseen messages from the same chat
      // update `msg_active_{chatId}` until the recipient marks it as seen/read.
      if (recipient.uid != sender.uid) {
        final notifRef = _firestore
            .collection(AppConstants.notificationsCollection)
            .doc(recipient.uid)
            .collection(AppConstants.itemsSubcollection)
            .doc(AppConstants.activeMessageNotifId(chatId));

        batch.set(
          notifRef,
          {
            'type': 'message',
            'senderId': sender.uid,
            'senderName': sender.fullName,
            'senderUsername': sender.username,
            'senderPhotoUrl': sender.photoUrl,
            'chatId': chatId,
            'preview': preview,
            'messageCount': FieldValue.increment(1),
            'isRead': false,
            'createdAt': now,
            'updatedAt': now,
            'expiresAt': notifExpiresAt,
          },
          SetOptions(merge: true),
        );
      }

      await batch.commit();
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Future<void> updateDisappearingMode({
    required String chatId,
    required DisappearingMode mode,
    required String updatedByUid,
  }) async {
    try {
      await _chats.doc(chatId).update({
        'disappearingMode': mode.value,
        'disappearingUpdatedBy': updatedByUid,
        'disappearingUpdatedAt': FieldValue.serverTimestamp(),
        'updatedAt': FieldValue.serverTimestamp(),
      });
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Future<void> markMessagesSeen({
    required String chatId,
    required String readerUid,
    required List<String> messageIds,
  }) async {
    if (messageIds.isEmpty) return;
    try {
      final col = _chats
          .doc(chatId)
          .collection(AppConstants.messagesSubcollection);
      final batch = _firestore.batch();
      final now = FieldValue.serverTimestamp();
      for (final id in messageIds) {
        batch.update(col.doc(id), {
          'readBy': FieldValue.arrayUnion([readerUid]),
          'seenAt': now,
        });
      }
      await batch.commit();
    } catch (_) {
      // Non-fatal if message was already deleted/expired.
    }
  }

  @override
  Future<void> deleteSeenAfterViewMessages({
    required String chatId,
    required List<String> messageIds,
  }) async {
    final uniqueIds = messageIds.toSet().toList();
    if (uniqueIds.isEmpty) return;

    try {
      final chatRef = _chats.doc(chatId);
      final msgCol = chatRef.collection(AppConstants.messagesSubcollection);
      final idSet = uniqueIds.toSet();

      // Chunk deletions safely within Firestore batch limits
      for (var i = 0; i < uniqueIds.length; i += 400) {
        final chunk = uniqueIds.sublist(
          i,
          i + 400 > uniqueIds.length ? uniqueIds.length : i + 400,
        );
        final batch = _firestore.batch();
        for (final id in chunk) {
          batch.delete(msgCol.doc(id));
        }
        await batch.commit();
      }

      // Clean up conversation summary if the latest or pinned message disappeared
      final chatSnap = await chatRef.get();
      if (chatSnap.exists && chatSnap.data() != null) {
        final data = chatSnap.data()!;
        final updates = <String, dynamic>{};
        final lastId = (data['lastMessageId'] as String?) ?? '';
        if (lastId.isNotEmpty && idSet.contains(lastId)) {
          updates['lastMessage'] = 'Disappearing message deleted';
          updates['updatedAt'] = FieldValue.serverTimestamp();
        }
        final pinned = data['pinnedMessage'];
        if (pinned is Map<String, dynamic> &&
            idSet.contains(pinned['messageId'])) {
          updates['pinnedMessage'] = FieldValue.delete();
        }
        if (updates.isNotEmpty) {
          await chatRef.update(updates);
        }
      }
    } catch (_) {
      // Non-fatal if already deleted by the other participant or scheduled cleanup.
    }
  }

  @override
  Future<void> purgeExpiredMessages({
    required String chatId,
    List<String> knownExpiredIds = const [],
  }) async {
    try {
      final chatRef = _chats.doc(chatId);
      final msgCol = chatRef.collection(AppConstants.messagesSubcollection);
      // Small safety buffer avoids Firestore rules clock-skew rejections.
      final now = Timestamp.fromDate(
        DateTime.now().subtract(const Duration(seconds: 30)),
      );
      final cutoff = Timestamp.fromDate(
        AppConstants.retentionCutoff().subtract(const Duration(seconds: 30)),
      );

      final deletedIds = <String>{};

      Future<void> deleteIdChunk(List<String> ids) async {
        for (var i = 0; i < ids.length; i += 400) {
          final chunk = ids.sublist(
            i,
            i + 400 > ids.length ? ids.length : i + 400,
          );
          final batch = _firestore.batch();
          for (final id in chunk) {
            batch.delete(msgCol.doc(id));
          }
          try {
            await batch.commit();
            deletedIds.addAll(chunk);
          } catch (_) {
            // Fall back silently if rules deny one doc (e.g. slight clock skew).
          }
        }
      }

      if (knownExpiredIds.isNotEmpty) {
        await deleteIdChunk(knownExpiredIds.toSet().toList());
      }

      // 1) Delete messages whose disappearing timer (`expiresAt`) has passed.
      while (true) {
        final snap = await msgCol
            .where('expiresAt', isLessThanOrEqualTo: now)
            .limit(400)
            .get();
        if (snap.docs.isEmpty) break;
        final ids = snap.docs.map((d) => d.id).toList();
        await deleteIdChunk(ids);
        if (snap.docs.length < 400 || !deletedIds.contains(ids.first)) break;
      }

      // 2) Fallback for legacy messages without `expiresAt` older than 28 days.
      while (true) {
        final snap = await msgCol
            .where('createdAt', isLessThanOrEqualTo: cutoff)
            .limit(400)
            .get();
        if (snap.docs.isEmpty) break;
        final ids = snap.docs.map((d) => d.id).toList();
        await deleteIdChunk(ids);
        if (snap.docs.length < 400 || !deletedIds.contains(ids.first)) break;
      }

      if (deletedIds.isEmpty) return;

      // 3) Clear stale `pinnedMessage` or `lastMessage` previews left on chat doc.
      final chatSnap = await chatRef.get();
      if (!chatSnap.exists || chatSnap.data() == null) return;
      final data = chatSnap.data()!;
      final updates = <String, dynamic>{};

      final pinned = data['pinnedMessage'];
      if (pinned is Map<String, dynamic> &&
          deletedIds.contains(pinned['messageId'])) {
        updates['pinnedMessage'] = FieldValue.delete();
      }

      final lastId = (data['lastMessageId'] as String?) ?? '';
      if (lastId.isNotEmpty && deletedIds.contains(lastId)) {
        final latestRemaining = await msgCol
            .orderBy('createdAt', descending: true)
            .limit(1)
            .get();
        if (latestRemaining.docs.isEmpty) {
          updates['lastMessage'] = '';
          updates['lastMessageId'] = '';
          updates['lastMessageSenderId'] = '';
          updates['pinnedMessage'] = FieldValue.delete();
        } else {
          final latest = latestRemaining.docs.first;
          final latestData = latest.data();
          final isUnsent = (latestData['isUnsent'] as bool?) ?? false;
          final rawText = (latestData['text'] as String?) ?? '';
          updates['lastMessage'] = isUnsent
              ? 'This message was unsent'
              : (rawText.length > 100
                  ? '${rawText.substring(0, 100)}…'
                  : rawText);
          updates['lastMessageId'] = latest.id;
          updates['lastMessageSenderId'] =
              (latestData['senderId'] as String?) ?? '';
        }
        updates['updatedAt'] = FieldValue.serverTimestamp();
      }

      if (updates.isNotEmpty) {
        await chatRef.update(updates);
      }
    } catch (_) {
      // Non-fatal: scheduled Cloud Function also enforces server-side deletion.
    }
  }

  @override
  Future<void> editMessage({
    required String chatId,
    required String messageId,
    required String newText,
  }) async {
    final trimmed = newText.trim();
    if (trimmed.isEmpty) {
      throw const AppException('Message cannot be empty.');
    }
    if (trimmed.length > AppConstants.maxMessageLength) {
      throw const AppException('Message is too long.');
    }

    try {
      final chatRef = _chats.doc(chatId);
      final msgRef =
          chatRef.collection(AppConstants.messagesSubcollection).doc(messageId);
      final preview =
          trimmed.length > 100 ? '${trimmed.substring(0, 100)}…' : trimmed;

      await _firestore.runTransaction((tx) async {
        final chatSnap = await tx.get(chatRef);
        tx.update(msgRef, {
          'text': trimmed,
          'isEdited': true,
          'editedAt': FieldValue.serverTimestamp(),
        });

        if (chatSnap.exists && chatSnap.data() != null) {
          final data = chatSnap.data()!;
          final chatUpdates = <String, dynamic>{};
          if (data['lastMessageId'] == messageId) {
            chatUpdates['lastMessage'] = preview;
            chatUpdates['updatedAt'] = FieldValue.serverTimestamp();
          }
          final pinned = data['pinnedMessage'];
          if (pinned is Map<String, dynamic> &&
              pinned['messageId'] == messageId) {
            chatUpdates['pinnedMessage.text'] =
                trimmed.length > 140 ? '${trimmed.substring(0, 140)}…' : trimmed;
          }
          if (chatUpdates.isNotEmpty) {
            tx.update(chatRef, chatUpdates);
          }
        }
      });
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Future<void> unsendMessage({
    required String chatId,
    required String messageId,
  }) async {
    try {
      final chatRef = _chats.doc(chatId);
      final msgRef =
          chatRef.collection(AppConstants.messagesSubcollection).doc(messageId);

      await _firestore.runTransaction((tx) async {
        final chatSnap = await tx.get(chatRef);
        tx.update(msgRef, {
          'text': '',
          'isUnsent': true,
          'isEdited': false,
          'reactions': <String, String>{},
          'unsentAt': FieldValue.serverTimestamp(),
        });

        if (chatSnap.exists && chatSnap.data() != null) {
          final data = chatSnap.data()!;
          final chatUpdates = <String, dynamic>{};
          if (data['lastMessageId'] == messageId) {
            chatUpdates['lastMessage'] = 'This message was unsent';
            chatUpdates['updatedAt'] = FieldValue.serverTimestamp();
          }
          final pinned = data['pinnedMessage'];
          if (pinned is Map<String, dynamic> &&
              pinned['messageId'] == messageId) {
            chatUpdates['pinnedMessage'] = FieldValue.delete();
          }
          if (chatUpdates.isNotEmpty) {
            tx.update(chatRef, chatUpdates);
          }
        }
      });
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Future<void> deleteMessageForMe({
    required String chatId,
    required String messageId,
    required String uid,
  }) async {
    try {
      await _chats
          .doc(chatId)
          .collection(AppConstants.messagesSubcollection)
          .doc(messageId)
          .update({
        'deletedFor': FieldValue.arrayUnion([uid]),
      });
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Future<void> toggleReaction({
    required String chatId,
    required String messageId,
    required String uid,
    required String emoji,
    required String? currentEmoji,
  }) async {
    try {
      final msgRef = _chats
          .doc(chatId)
          .collection(AppConstants.messagesSubcollection)
          .doc(messageId);

      if (currentEmoji == emoji) {
        await msgRef.update({
          'reactions.$uid': FieldValue.delete(),
        });
      } else {
        await msgRef.update({
          'reactions.$uid': emoji,
        });
      }
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Future<void> pinMessage({
    required String chatId,
    required ChatMessage message,
    required String senderName,
    required String pinnedByUid,
  }) async {
    if (message.isUnsent) return;
    try {
      final snippet = message.text.length > 140
          ? '${message.text.substring(0, 140)}…'
          : message.text;
      await _chats.doc(chatId).update({
        'pinnedMessage': PinnedMessageInfo(
          messageId: message.id,
          text: snippet,
          senderId: message.senderId,
          senderName: senderName,
          pinnedBy: pinnedByUid,
        ).toMap(),
        'updatedAt': FieldValue.serverTimestamp(),
      });
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Future<void> unpinMessage({
    required String chatId,
  }) async {
    try {
      await _chats.doc(chatId).update({
        'pinnedMessage': FieldValue.delete(),
        'updatedAt': FieldValue.serverTimestamp(),
      });
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Future<void> markChatRead({
    required String chatId,
    required String readerUid,
  }) async {
    try {
      await _chats.doc(chatId).update({
        'unreadCounts.$readerUid': 0,
      });
    } catch (_) {
      // Non-fatal if chat doc doesn't exist yet.
    }

    // Archive any active grouped notification for this chat so future messages
    // start a brand-new notification entry instead of merging into seen ones.
    try {
      final itemsCol = _firestore
          .collection(AppConstants.notificationsCollection)
          .doc(readerUid)
          .collection(AppConstants.itemsSubcollection);
      final activeRef = itemsCol.doc(AppConstants.activeMessageNotifId(chatId));
      final activeSnap = await activeRef.get();
      if (activeSnap.exists && activeSnap.data() != null) {
        final data = Map<String, dynamic>.from(activeSnap.data()!);
        data['isRead'] = true;
        final historyRef = itemsCol.doc(
          'msg_read_${chatId}_${DateTime.now().millisecondsSinceEpoch}',
        );
        final batch = _firestore.batch();
        batch.set(historyRef, data);
        batch.delete(activeRef);
        await batch.commit();
      }
    } catch (_) {
      // Non-fatal if notification doesn't exist.
    }
  }
}
