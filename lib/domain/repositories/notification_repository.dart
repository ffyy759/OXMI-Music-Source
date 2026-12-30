import '../entities/app_notification.dart';

/// Push notifications (FCM), app launcher icon badge, and in-app notification feed contract.
abstract class NotificationRepository {
  Future<void> initialize({
    required void Function(String chatId, String peerUid) onOpenChat,
  });
  Future<void> syncDeviceToken(String uid);
  Future<void> removeDeviceToken(String uid);
  void setActiveChatId(String? chatId);

  /// Suppresses foreground local notifications for hidden or blocked chats/users.
  void setSuppressedTargets({
    required Set<String> chatIds,
    required Set<String> userIds,
  });

  /// Updates the OS app launcher icon unread count badge (Android & iOS).
  Future<void> syncAppBadge(int count);

  /// Clears system tray notifications belonging to a specific chat.
  Future<void> clearChatTrayNotification(String chatId);

  Stream<List<AppNotification>> watchNotifications(String uid);
  Stream<int> watchUnreadCount(String uid);
  Future<void> markAsRead(String uid, String notificationId);
  Future<void> markChatNotificationRead(String uid, String chatId);
  Future<void> markAllAsRead(String uid);
}
