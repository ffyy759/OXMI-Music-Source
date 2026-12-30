import '../entities/user_presence.dart';

/// Real-time presence and ephemeral typing indicator repository contract.
abstract class PresenceRepository {
  void startTracking(String uid);
  Future<void> setOffline(String uid);
  Future<void> stopTracking();

  Stream<UserPresence> watchPresence(String uid);

  Future<void> setTyping({
    required String chatId,
    required String uid,
    required bool isTyping,
  });

  Stream<bool> watchPeerTyping({
    required String chatId,
    required String peerUid,
  });
}
