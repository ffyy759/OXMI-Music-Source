import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../data/repositories/fcm_notification_service.dart';
import '../../data/repositories/firebase_auth_repository.dart';
import '../../data/repositories/firestore_chat_privacy_repository.dart';
import '../../data/repositories/firestore_chat_repository.dart';
import '../../data/repositories/firestore_social_repository.dart';
import '../../data/repositories/firestore_user_repository.dart';
import '../../data/repositories/rtdb_presence_repository.dart';
import '../../domain/entities/app_user.dart';
import '../../domain/entities/user_presence.dart';
import '../../domain/repositories/auth_repository.dart';
import '../../domain/repositories/chat_privacy_repository.dart';
import '../../domain/repositories/chat_repository.dart';
import '../../domain/repositories/notification_repository.dart';
import '../../domain/repositories/presence_repository.dart';
import '../../domain/repositories/social_repository.dart';
import '../../domain/repositories/user_repository.dart';

/// Tracks whether Firebase was successfully initialized at startup.
final firebaseReadyProvider = NotifierProvider<FirebaseReadyNotifier, bool>(
  FirebaseReadyNotifier.new,
);

class FirebaseReadyNotifier extends Notifier<bool> {
  @override
  bool build() => false;

  void setReady(bool ready) => state = ready;
}

/// Optional theme mode architecture (dark is default per OXMI CHAT spec).
final themeModeProvider = NotifierProvider<ThemeModeNotifier, ThemeMode>(
  ThemeModeNotifier.new,
);

class ThemeModeNotifier extends Notifier<ThemeMode> {
  @override
  ThemeMode build() => ThemeMode.dark;

  void setMode(ThemeMode mode) => state = mode;
}

// Repository DI providers
final authRepositoryProvider = Provider<AuthRepository>(
  (ref) => FirebaseAuthRepository(),
);

final userRepositoryProvider = Provider<UserRepository>(
  (ref) => FirestoreUserRepository(),
);

final socialRepositoryProvider = Provider<SocialRepository>(
  (ref) => FirestoreSocialRepository(),
);

final chatRepositoryProvider = Provider<ChatRepository>(
  (ref) => FirestoreChatRepository(),
);

final chatPrivacyRepositoryProvider = Provider<ChatPrivacyRepository>(
  (ref) => FirestoreChatPrivacyRepository(),
);

final presenceRepositoryProvider = Provider<PresenceRepository>(
  (ref) => RtdbPresenceRepository(),
);

final notificationRepositoryProvider = Provider<NotificationRepository>((ref) {
  final service = FcmNotificationService();
  ref.onDispose(service.dispose);
  return service;
});

/// Global navigator key used for opening a conversation from FCM notification tap.
final rootNavigatorKey = GlobalKey<NavigatorState>();

/// Stream of authenticated user UID (null when signed out or Firebase unconfigured).
final authUidProvider = StreamProvider<String?>((ref) {
  final ready = ref.watch(firebaseReadyProvider);
  if (!ready) return Stream.value(null);
  return ref.watch(authRepositoryProvider).authStateChanges();
});

/// Live public profile of the currently authenticated user.
final currentUserProvider = StreamProvider<AppUser?>((ref) {
  final uid = ref.watch(authUidProvider).asData?.value;
  if (uid == null) return Stream.value(null);
  return ref.watch(userRepositoryProvider).watchUser(uid);
});

/// Live real-time presence (online/offline/lastSeen) for any user UID.
final userPresenceProvider = StreamProvider.family<UserPresence, String>((ref, uid) {
  final ready = ref.watch(firebaseReadyProvider);
  if (!ready || uid.isEmpty) return Stream.value(UserPresence.offline);
  return ref.watch(presenceRepositoryProvider).watchPresence(uid);
});
