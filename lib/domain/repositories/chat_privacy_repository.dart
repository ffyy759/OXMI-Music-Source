import '../entities/chat_privacy_settings.dart';

/// Private per-user chat lock, hidden profile/chat, and block/unblock settings contract.
abstract class ChatPrivacyRepository {
  Stream<ChatPrivacySettings> watchSettings(String uid);
  Future<void> lockChat({
    required String uid,
    required String chatId,
    required String password,
  });
  Future<void> unlockChat({
    required String uid,
    required String chatId,
  });
  Future<void> hideChat({
    required String uid,
    required String chatId,
    String? peerUid,
    required String password,
  });
  Future<void> unhideChat({
    required String uid,
    required String chatId,
    String? peerUid,
  });
  Future<void> blockUser({
    required String uid,
    required String targetUid,
  });
  Future<void> unblockUser({
    required String uid,
    required String targetUid,
  });
  Stream<bool> watchIsBlockedByPeer({
    required String currentUid,
    required String peerUid,
  });
}
