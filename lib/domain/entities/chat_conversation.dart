import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:equatable/equatable.dart';

import 'disappearing_mode.dart';

/// Lightweight metadata cached on each chat doc to avoid N+1 user reads.
class ChatParticipantMeta extends Equatable {
  const ChatParticipantMeta({
    required this.uid,
    required this.fullName,
    required this.username,
    this.photoUrl = '',
  });

  final String uid;
  final String fullName;
  final String username;
  final String photoUrl;

  factory ChatParticipantMeta.fromMap(String uid, Map<String, dynamic>? map) {
    if (map == null) {
      return ChatParticipantMeta(
        uid: uid,
        fullName: 'OXMI User',
        username: 'user',
      );
    }
    return ChatParticipantMeta(
      uid: uid,
      fullName: (map['fullName'] as String?) ?? 'OXMI User',
      username: (map['username'] as String?) ?? 'user',
      photoUrl: (map['photoUrl'] as String?) ?? '',
    );
  }

  Map<String, dynamic> toMap() => {
        'fullName': fullName,
        'username': username,
        'photoUrl': photoUrl,
      };

  @override
  List<Object?> get props => [uid, fullName, username, photoUrl];
}

/// Pinned message summary embedded on `chats/{chatId}` for instant banner display.
class PinnedMessageInfo extends Equatable {
  const PinnedMessageInfo({
    required this.messageId,
    required this.text,
    required this.senderId,
    required this.senderName,
    this.pinnedBy = '',
    this.pinnedAt,
  });

  final String messageId;
  final String text;
  final String senderId;
  final String senderName;
  final String pinnedBy;
  final DateTime? pinnedAt;

  static PinnedMessageInfo? fromMap(dynamic raw) {
    if (raw is! Map<String, dynamic>) return null;
    final id = (raw['messageId'] as String?) ?? '';
    if (id.isEmpty) return null;
    final ts = raw['pinnedAt'];
    DateTime? pinnedAt;
    if (ts is Timestamp) pinnedAt = ts.toDate();
    return PinnedMessageInfo(
      messageId: id,
      text: (raw['text'] as String?) ?? '',
      senderId: (raw['senderId'] as String?) ?? '',
      senderName: (raw['senderName'] as String?) ?? 'User',
      pinnedBy: (raw['pinnedBy'] as String?) ?? '',
      pinnedAt: pinnedAt,
    );
  }

  Map<String, dynamic> toMap({Object? serverTime}) => {
        'messageId': messageId,
        'text': text,
        'senderId': senderId,
        'senderName': senderName,
        'pinnedBy': pinnedBy,
        'pinnedAt': serverTime ?? FieldValue.serverTimestamp(),
      };

  @override
  List<Object?> get props =>
      [messageId, text, senderId, senderName, pinnedBy, pinnedAt];
}

/// One-to-one conversation summary stored at `chats/{chatId}`.
class ChatConversation extends Equatable {
  const ChatConversation({
    required this.chatId,
    required this.participants,
    required this.participantMeta,
    this.lastMessage = '',
    this.lastMessageId = '',
    this.lastMessageSenderId = '',
    this.lastMessageAt,
    this.unreadCounts = const {},
    this.pinnedMessage,
    this.disappearingMode = DisappearingMode.days28,
    this.disappearingUpdatedBy = '',
    this.disappearingUpdatedAt,
  });

  final String chatId;
  final List<String> participants;
  final Map<String, ChatParticipantMeta> participantMeta;
  final String lastMessage;
  final String lastMessageId;
  final String lastMessageSenderId;
  final DateTime? lastMessageAt;
  final Map<String, int> unreadCounts;
  final PinnedMessageInfo? pinnedMessage;
  final DisappearingMode disappearingMode;
  final String disappearingUpdatedBy;
  final DateTime? disappearingUpdatedAt;

  bool get hasPinnedMessage => pinnedMessage != null;

  String otherUserId(String myUid) =>
      participants.firstWhere((id) => id != myUid, orElse: () => myUid);

  ChatParticipantMeta otherUserMeta(String myUid) {
    final otherId = otherUserId(myUid);
    return participantMeta[otherId] ??
        ChatParticipantMeta(
          uid: otherId,
          fullName: 'OXMI User',
          username: 'user',
        );
  }

  int unreadCountFor(String uid) => unreadCounts[uid] ?? 0;

  factory ChatConversation.fromMap(String id, Map<String, dynamic> map) {
    final participants = (map['participants'] as List<dynamic>?)
            ?.map((e) => e.toString())
            .toList() ??
        const <String>[];

    final rawMeta = map['participantMeta'] as Map<String, dynamic>? ?? const {};
    final parsedMeta = <String, ChatParticipantMeta>{};
    for (final uid in participants) {
      final entry = rawMeta[uid];
      parsedMeta[uid] = ChatParticipantMeta.fromMap(
        uid,
        entry is Map<String, dynamic> ? entry : null,
      );
    }

    final rawUnread = map['unreadCounts'] as Map<String, dynamic>? ?? const {};
    final parsedUnread = <String, int>{};
    rawUnread.forEach((key, value) {
      parsedUnread[key] = (value as num?)?.toInt() ?? 0;
    });

    final ts = map['lastMessageAt'];
    DateTime? lastAt;
    if (ts is Timestamp) lastAt = ts.toDate();

    final dts = map['disappearingUpdatedAt'];
    DateTime? disappearingAt;
    if (dts is Timestamp) disappearingAt = dts.toDate();

    return ChatConversation(
      chatId: id,
      participants: participants,
      participantMeta: parsedMeta,
      lastMessage: (map['lastMessage'] as String?) ?? '',
      lastMessageId: (map['lastMessageId'] as String?) ?? '',
      lastMessageSenderId: (map['lastMessageSenderId'] as String?) ?? '',
      lastMessageAt: lastAt,
      unreadCounts: parsedUnread,
      pinnedMessage: PinnedMessageInfo.fromMap(map['pinnedMessage']),
      disappearingMode: DisappearingMode.fromValue(
        map['disappearingMode'] as String?,
      ),
      disappearingUpdatedBy: (map['disappearingUpdatedBy'] as String?) ?? '',
      disappearingUpdatedAt: disappearingAt,
    );
  }

  @override
  List<Object?> get props => [
        chatId,
        participants,
        participantMeta,
        lastMessage,
        lastMessageId,
        lastMessageSenderId,
        lastMessageAt,
        unreadCounts,
        pinnedMessage,
        disappearingMode,
        disappearingUpdatedBy,
        disappearingUpdatedAt,
      ];
}
