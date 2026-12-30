import 'package:cloud_firestore/cloud_firestore.dart';

import '../../core/constants/app_constants.dart';
import '../../core/errors/app_exception.dart';
import '../../core/utils/pin_hash_helper.dart';
import '../../domain/entities/chat_privacy_settings.dart';
import '../../domain/repositories/chat_privacy_repository.dart';

/// Stores per-user locked chats, hidden profiles/chats, and blocked users privately
/// under `users/{uid}/private/chat_settings` with salted SHA-256 hashed passwords.
class FirestoreChatPrivacyRepository implements ChatPrivacyRepository {
  FirestoreChatPrivacyRepository({FirebaseFirestore? firestore})
      : _firestore = firestore ?? FirebaseFirestore.instance;

  final FirebaseFirestore _firestore;

  DocumentReference<Map<String, dynamic>> _settingsRef(String uid) => _firestore
      .collection(AppConstants.usersCollection)
      .doc(uid)
      .collection(AppConstants.privateSubcollection)
      .doc(AppConstants.privateChatSettingsDoc);

  DocumentReference<Map<String, dynamic>> _blockEdgeRef(
    String blockerUid,
    String blockedUid,
  ) =>
      _firestore
          .collection(AppConstants.blocksCollection)
          .doc(blockerUid)
          .collection(AppConstants.itemsSubcollection)
          .doc(blockedUid);

  @override
  Stream<ChatPrivacySettings> watchSettings(String uid) {
    return _settingsRef(uid).snapshots().map((snap) {
      if (!snap.exists || snap.data() == null) return ChatPrivacySettings.empty;
      return ChatPrivacySettings.fromMap(snap.data());
    });
  }

  @override
  Future<void> lockChat({
    required String uid,
    required String chatId,
    required String password,
  }) async {
    try {
      final hash = PinHashHelper.hashSecret(password);
      await _settingsRef(uid).set(
        {
          'lockedChats': {chatId: hash},
          'updatedAt': FieldValue.serverTimestamp(),
        },
        SetOptions(merge: true),
      );
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Future<void> unlockChat({
    required String uid,
    required String chatId,
  }) async {
    try {
      await _settingsRef(uid).update({
        'lockedChats.$chatId': FieldValue.delete(),
        'updatedAt': FieldValue.serverTimestamp(),
      });
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Future<void> hideChat({
    required String uid,
    required String chatId,
    String? peerUid,
    required String password,
  }) async {
    try {
      final hash = PinHashHelper.hashSecret(password);
      final resolvedPeerUid =
          (peerUid != null && peerUid.isNotEmpty)
              ? peerUid
              : ChatPrivacySettings.extractPeerUidFromChatId(chatId, uid);

      final data = <String, dynamic>{
        'hiddenChats': {chatId: hash},
        'updatedAt': FieldValue.serverTimestamp(),
      };
      if (resolvedPeerUid != null && resolvedPeerUid.isNotEmpty) {
        data['hiddenUsers'] = {resolvedPeerUid: hash};
      }

      await _settingsRef(uid).set(data, SetOptions(merge: true));
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Future<void> unhideChat({
    required String uid,
    required String chatId,
    String? peerUid,
  }) async {
    try {
      final resolvedPeerUid =
          (peerUid != null && peerUid.isNotEmpty)
              ? peerUid
              : ChatPrivacySettings.extractPeerUidFromChatId(chatId, uid);
      final updates = <String, dynamic>{
        'hiddenChats.$chatId': FieldValue.delete(),
        'updatedAt': FieldValue.serverTimestamp(),
      };
      if (resolvedPeerUid != null && resolvedPeerUid.isNotEmpty) {
        updates['hiddenUsers.$resolvedPeerUid'] = FieldValue.delete();
      }
      await _settingsRef(uid).update(updates);
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Future<void> blockUser({
    required String uid,
    required String targetUid,
  }) async {
    if (uid.isEmpty || targetUid.isEmpty || uid == targetUid) return;
    try {
      // Save privately first so block/unblock works immediately even before rules deploy.
      await _settingsRef(uid).set(
        {
          'blockedUsers': {targetUid: true},
          'updatedAt': FieldValue.serverTimestamp(),
        },
        SetOptions(merge: true),
      );

      // Best-effort sync to public block edge for two-way server enforcement.
      try {
        await _blockEdgeRef(uid, targetUid).set({
          'uid': targetUid,
          'createdAt': FieldValue.serverTimestamp(),
        });
      } catch (_) {
        // Non-fatal if updated Firestore rules are not deployed yet.
      }
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Future<void> unblockUser({
    required String uid,
    required String targetUid,
  }) async {
    if (uid.isEmpty || targetUid.isEmpty || uid == targetUid) return;
    try {
      await _settingsRef(uid).update({
        'blockedUsers.$targetUid': FieldValue.delete(),
        'updatedAt': FieldValue.serverTimestamp(),
      });

      try {
        await _blockEdgeRef(uid, targetUid).delete();
      } catch (_) {
        // Non-fatal if updated Firestore rules are not deployed yet.
      }
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Stream<bool> watchIsBlockedByPeer({
    required String currentUid,
    required String peerUid,
  }) {
    if (currentUid.isEmpty || peerUid.isEmpty || currentUid == peerUid) {
      return Stream.value(false);
    }
    return _blockEdgeRef(peerUid, currentUid)
        .snapshots()
        .map((snap) => snap.exists)
        .handleError((_) {});
  }
}
