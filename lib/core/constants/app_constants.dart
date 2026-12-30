/// Centralized constants for Firestore paths, RTDB paths, pagination, and notifications.
class AppConstants {
  AppConstants._();

  static const String appName = 'OXMI CHAT';
  static const String appTagline = 'Private social circle. Instant messaging.';
  static const String logoAsset = 'assets/images/oxmi_logo.png';

  // Firestore collections
  static const String usersCollection = 'users';
  static const String privateSubcollection = 'private';
  static const String privateInfoDoc = 'info';
  static const String privateChatSettingsDoc = 'chat_settings';
  static const String usernamesCollection = 'usernames';
  static const String followersCollection = 'followers';
  static const String followingCollection = 'following';
  static const String itemsSubcollection = 'items';
  static const String chatsCollection = 'chats';
  static const String messagesSubcollection = 'messages';
  static const String notificationsCollection = 'notifications';
  static const String blocksCollection = 'blocks';

  // Quick message reaction emojis
  static const List<String> quickReactions = [
    '❤️',
    '😂',
    '😮',
    '😢',
    '🙏',
    '👍',
    '🔥',
  ];

  // Realtime Database paths
  static const String rtdbPresencePath = 'presence';
  static const String rtdbTypingPath = 'typing';

  // Firebase Storage paths
  static const String profileImagesPath = 'profile_images';

  // Notification channel (Android)
  static const String messageChannelId = 'oxmi_chat_messages';
  static const String messageChannelName = 'Messages';
  static const String messageChannelDesc =
      'Instant notifications for incoming OXMI CHAT messages.';

  // Pagination & performance limits
  static const int messagesPageSize = 30;
  static const int searchResultsLimit = 20;
  static const int suggestedUsersLimit = 12;
  static const int notificationsLimit = 40;
  static const int maxBioLength = 160;
  static const int maxMessageLength = 2000;
  static const int typingStopDelayMs = 2000;
  static const int profileImageMaxDim = 512;
  static const int profileImageQuality = 78;

  // Automatic retention & cleanup (28 days)
  static const int messageRetentionDays = 28;
  static String activeMessageNotifId(String chatId) => 'msg_active_$chatId';
  static DateTime retentionCutoff() =>
      DateTime.now().subtract(const Duration(days: messageRetentionDays));
  static DateTime nextExpiryDate() =>
      DateTime.now().add(const Duration(days: messageRetentionDays));
}
