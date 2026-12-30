import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:equatable/equatable.dart';

enum AppNotificationType { message, follow }

/// In-app notification item stored at `notifications/{recipientUid}/items/{id}`.
///
/// Unread message notifications from the same chat are grouped inside a single
/// active document (`msg_active_{chatId}`) with [messageCount] incremented until
/// the user marks it as seen/read. Once seen, it is archived as read and the
/// next incoming message starts a fresh notification item.
class AppNotification extends Equatable {
  const AppNotification({
    required this.id,
    required this.type,
    required this.senderId,
    required this.senderName,
    required this.senderUsername,
    this.senderPhotoUrl = '',
    this.chatId,
    this.preview = '',
    this.messageCount = 1,
    this.isRead = false,
    this.createdAt,
    this.expiresAt,
  });

  final String id;
  final AppNotificationType type;
  final String senderId;
  final String senderName;
  final String senderUsername;
  final String senderPhotoUrl;
  final String? chatId;
  final String preview;
  final int messageCount;
  final bool isRead;
  final DateTime? createdAt;
  final DateTime? expiresAt;

  AppNotification copyWith({
    int? messageCount,
    String? preview,
    DateTime? createdAt,
    bool? isRead,
  }) {
    return AppNotification(
      id: id,
      type: type,
      senderId: senderId,
      senderName: senderName,
      senderUsername: senderUsername,
      senderPhotoUrl: senderPhotoUrl,
      chatId: chatId,
      preview: preview ?? this.preview,
      messageCount: messageCount ?? this.messageCount,
      isRead: isRead ?? this.isRead,
      createdAt: createdAt ?? this.createdAt,
      expiresAt: expiresAt,
    );
  }

  factory AppNotification.fromMap(String id, Map<String, dynamic> map) {
    final typeRaw = (map['type'] as String?) ?? 'message';
    final rawCount = (map['messageCount'] as num?)?.toInt() ?? 1;

    return AppNotification(
      id: id,
      type: typeRaw == 'follow'
          ? AppNotificationType.follow
          : AppNotificationType.message,
      senderId: (map['senderId'] as String?) ?? '',
      senderName: (map['senderName'] as String?) ?? 'Someone',
      senderUsername: (map['senderUsername'] as String?) ?? '',
      senderPhotoUrl: (map['senderPhotoUrl'] as String?) ?? '',
      chatId: map['chatId'] as String?,
      preview: (map['preview'] as String?) ?? '',
      messageCount: rawCount < 1 ? 1 : rawCount,
      isRead: map['isRead'] == true,
      createdAt: _parseTs(map['createdAt']),
      expiresAt: _parseTs(map['expiresAt']),
    );
  }

  static DateTime? _parseTs(dynamic ts) {
    if (ts is Timestamp) return ts.toDate();
    if (ts is DateTime) return ts;
    return null;
  }

  @override
  List<Object?> get props => [
        id,
        type,
        senderId,
        senderName,
        senderUsername,
        senderPhotoUrl,
        chatId,
        preview,
        messageCount,
        isRead,
        createdAt,
        expiresAt,
      ];
}
