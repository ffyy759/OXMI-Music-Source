import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:equatable/equatable.dart';

import 'disappearing_mode.dart';

/// Text message stored at `chats/{chatId}/messages/{messageId}`.
///
/// Supports:
/// - Quoted replies (`replyTo*`)
/// - Editing (`isEdited`, `editedAt`)
/// - Unsend for everyone (`isUnsent`, `unsentAt`)
/// - Delete for me (`deletedFor`)
/// - Per-user emoji reactions (`reactions` map of `uid -> emoji`)
/// - Snapchat-style disappearing modes (`disappearingMode`, `expiresAt`, `seenAt`)
class ChatMessage extends Equatable {
  const ChatMessage({
    required this.id,
    required this.chatId,
    required this.senderId,
    required this.recipientId,
    required this.text,
    this.createdAt,
    this.expiresAt,
    this.seenAt,
    this.disappearingMode = DisappearingMode.days28,
    this.readBy = const [],
    this.isPending = false,
    this.replyToMessageId,
    this.replyToText,
    this.replyToSenderId,
    this.replyToSenderName,
    this.isEdited = false,
    this.editedAt,
    this.isUnsent = false,
    this.unsentAt,
    this.deletedFor = const [],
    this.reactions = const {},
  });

  final String id;
  final String chatId;
  final String senderId;
  final String recipientId;
  final String text;
  final DateTime? createdAt;
  final DateTime? expiresAt;
  final DateTime? seenAt;
  final DisappearingMode disappearingMode;
  final List<String> readBy;
  final bool isPending;

  // Quoted reply metadata
  final String? replyToMessageId;
  final String? replyToText;
  final String? replyToSenderId;
  final String? replyToSenderName;

  // Edit / unsend / delete-for-me metadata
  final bool isEdited;
  final DateTime? editedAt;
  final bool isUnsent;
  final DateTime? unsentAt;
  final List<String> deletedFor;

  // Map of reacting user's UID -> emoji string
  final Map<String, String> reactions;

  bool isReadBy(String uid) => readBy.contains(uid);
  bool isDeletedFor(String uid) => deletedFor.contains(uid);
  bool get hasReply =>
      replyToMessageId != null && replyToMessageId!.isNotEmpty;

  bool get isAfterView => disappearingMode == DisappearingMode.afterView;

  bool get isExpired {
    final now = DateTime.now();
    if (expiresAt != null && !now.isBefore(expiresAt!)) {
      return true;
    }
    if (createdAt != null &&
        now.difference(createdAt!) >= const Duration(days: 28)) {
      return true;
    }
    return false;
  }

  String? reactionBy(String uid) => reactions[uid];

  /// Groups reactions into `{emoji: [uid1, uid2, ...]}` preserving insertion order.
  Map<String, List<String>> get groupedReactions {
    final grouped = <String, List<String>>{};
    reactions.forEach((uid, emoji) {
      if (emoji.isEmpty) return;
      grouped.putIfAbsent(emoji, () => []).add(uid);
    });
    return grouped;
  }

  factory ChatMessage.fromMap(
    String id,
    Map<String, dynamic> map, {
    bool isPending = false,
  }) {
    final rawReactions = map['reactions'];
    final parsedReactions = <String, String>{};
    if (rawReactions is Map) {
      rawReactions.forEach((key, value) {
        final emoji = value?.toString() ?? '';
        if (emoji.isNotEmpty) {
          parsedReactions[key.toString()] = emoji;
        }
      });
    }

    return ChatMessage(
      id: id,
      chatId: (map['chatId'] as String?) ?? '',
      senderId: (map['senderId'] as String?) ?? '',
      recipientId: (map['recipientId'] as String?) ?? '',
      text: (map['text'] as String?) ?? '',
      createdAt: _parseTs(map['createdAt']),
      expiresAt: _parseTs(map['expiresAt']),
      seenAt: _parseTs(map['seenAt']),
      disappearingMode: DisappearingMode.fromValue(
        map['disappearingMode'] as String?,
      ),
      readBy: (map['readBy'] as List<dynamic>?)
              ?.map((e) => e.toString())
              .toList() ??
          const <String>[],
      isPending: isPending,
      replyToMessageId: map['replyToMessageId'] as String?,
      replyToText: map['replyToText'] as String?,
      replyToSenderId: map['replyToSenderId'] as String?,
      replyToSenderName: map['replyToSenderName'] as String?,
      isEdited: (map['isEdited'] as bool?) ?? false,
      editedAt: _parseTs(map['editedAt']),
      isUnsent: (map['isUnsent'] as bool?) ?? false,
      unsentAt: _parseTs(map['unsentAt']),
      deletedFor: (map['deletedFor'] as List<dynamic>?)
              ?.map((e) => e.toString())
              .toList() ??
          const <String>[],
      reactions: parsedReactions,
    );
  }

  static DateTime? _parseTs(dynamic value) {
    if (value is Timestamp) return value.toDate();
    if (value is DateTime) return value;
    return null;
  }

  @override
  List<Object?> get props => [
        id,
        chatId,
        senderId,
        recipientId,
        text,
        createdAt,
        expiresAt,
        seenAt,
        disappearingMode,
        readBy,
        isPending,
        replyToMessageId,
        replyToText,
        replyToSenderId,
        replyToSenderName,
        isEdited,
        editedAt,
        isUnsent,
        unsentAt,
        deletedFor,
        reactions,
      ];
}
