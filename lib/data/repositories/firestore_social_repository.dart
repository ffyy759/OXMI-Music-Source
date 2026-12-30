import 'package:cloud_firestore/cloud_firestore.dart';

import '../../core/constants/app_constants.dart';
import '../../core/errors/app_exception.dart';
import '../../domain/entities/app_user.dart';
import '../../domain/repositories/social_repository.dart';

class FirestoreSocialRepository implements SocialRepository {
  FirestoreSocialRepository({FirebaseFirestore? firestore})
      : _firestore = firestore ?? FirebaseFirestore.instance;

  final FirebaseFirestore _firestore;

  @override
  Stream<bool> watchIsFollowing(String currentUid, String targetUid) {
    if (currentUid == targetUid) return Stream.value(false);
    return _firestore
        .collection(AppConstants.followingCollection)
        .doc(currentUid)
        .collection(AppConstants.itemsSubcollection)
        .doc(targetUid)
        .snapshots()
        .map((snap) => snap.exists);
  }

  @override
  Future<void> followUser({
    required AppUser currentUser,
    required String targetUid,
  }) async {
    if (currentUser.uid == targetUid) return;

    try {
      var didFollow = false;
      await _firestore.runTransaction((tx) async {
        final followingRef = _firestore
            .collection(AppConstants.followingCollection)
            .doc(currentUser.uid)
            .collection(AppConstants.itemsSubcollection)
            .doc(targetUid);
        final followerRef = _firestore
            .collection(AppConstants.followersCollection)
            .doc(targetUid)
            .collection(AppConstants.itemsSubcollection)
            .doc(currentUser.uid);

        final existingFollowing = await tx.get(followingRef);
        final existingFollower = await tx.get(followerRef);

        // Prevent duplicate follows and double-counted follower totals.
        if (existingFollowing.exists && existingFollower.exists) return;

        final meRef = _firestore
            .collection(AppConstants.usersCollection)
            .doc(currentUser.uid);
        final targetRef =
            _firestore.collection(AppConstants.usersCollection).doc(targetUid);

        final now = FieldValue.serverTimestamp();
        if (!existingFollowing.exists) {
          tx.set(followingRef, {'uid': targetUid, 'createdAt': now});
          tx.update(meRef, {'followingCount': FieldValue.increment(1)});
        }
        if (!existingFollower.exists) {
          tx.set(followerRef, {'uid': currentUser.uid, 'createdAt': now});
          tx.update(targetRef, {'followersCount': FieldValue.increment(1)});
        }
        didFollow = true;
      });

      // Best-effort follow notification outside the transaction so re-following
      // after unfollowing NEVER fails even if `follow_{uid}` already exists under
      // older Firestore security rules that deny updating follow notifications.
      if (didFollow) {
        try {
          final notifRef = _firestore
              .collection(AppConstants.notificationsCollection)
              .doc(targetUid)
              .collection(AppConstants.itemsSubcollection)
              .doc('follow_${currentUser.uid}');
          await notifRef.set({
            'type': 'follow',
            'senderId': currentUser.uid,
            'senderName': currentUser.fullName,
            'senderUsername': currentUser.username,
            'senderPhotoUrl': currentUser.photoUrl,
            'chatId': null,
            'preview': 'started following you',
            'isRead': false,
            'createdAt': FieldValue.serverTimestamp(),
            'expiresAt': Timestamp.fromDate(AppConstants.nextExpiryDate()),
          });
        } catch (_) {
          // Non-fatal: follow relationship and counts are already committed.
        }
      }
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Future<void> unfollowUser({
    required String currentUid,
    required String targetUid,
  }) async {
    if (currentUid == targetUid) return;

    try {
      await _firestore.runTransaction((tx) async {
        final followingRef = _firestore
            .collection(AppConstants.followingCollection)
            .doc(currentUid)
            .collection(AppConstants.itemsSubcollection)
            .doc(targetUid);
        final followerRef = _firestore
            .collection(AppConstants.followersCollection)
            .doc(targetUid)
            .collection(AppConstants.itemsSubcollection)
            .doc(currentUid);

        final existingFollowing = await tx.get(followingRef);
        final existingFollower = await tx.get(followerRef);
        if (!existingFollowing.exists && !existingFollower.exists) return;

        final meRef = _firestore
            .collection(AppConstants.usersCollection)
            .doc(currentUid);
        final targetRef =
            _firestore.collection(AppConstants.usersCollection).doc(targetUid);

        final meSnap = await tx.get(meRef);
        final targetSnap = await tx.get(targetRef);

        final myFollowing =
            ((meSnap.data()?['followingCount'] as num?)?.toInt() ?? 0);
        final targetFollowers =
            ((targetSnap.data()?['followersCount'] as num?)?.toInt() ?? 0);

        if (existingFollowing.exists) {
          tx.delete(followingRef);
          if (myFollowing > 0) {
            tx.update(meRef, {'followingCount': FieldValue.increment(-1)});
          }
        }
        if (existingFollower.exists) {
          tx.delete(followerRef);
          if (targetFollowers > 0) {
            tx.update(targetRef, {'followersCount': FieldValue.increment(-1)});
          }
        }
      });
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Future<List<AppUser>> getFollowers(String uid) async {
    return _fetchUsersFromRelation(AppConstants.followersCollection, uid);
  }

  @override
  Future<List<AppUser>> getFollowing(String uid) async {
    return _fetchUsersFromRelation(AppConstants.followingCollection, uid);
  }

  Future<List<AppUser>> _fetchUsersFromRelation(
    String collection,
    String uid,
  ) async {
    try {
      final relSnap = await _firestore
          .collection(collection)
          .doc(uid)
          .collection(AppConstants.itemsSubcollection)
          .orderBy('createdAt', descending: true)
          .limit(100)
          .get();

      final ids = relSnap.docs.map((d) => d.id).toList();
      if (ids.isEmpty) return const [];

      final users = <AppUser>[];
      // Firestore `whereIn` supports up to 30 IDs per batch.
      for (var i = 0; i < ids.length; i += 30) {
        final chunk = ids.sublist(i, (i + 30 > ids.length) ? ids.length : i + 30);
        final userSnap = await _firestore
            .collection(AppConstants.usersCollection)
            .where(FieldPath.documentId, whereIn: chunk)
            .get();
        users.addAll(
          userSnap.docs.map((d) => AppUser.fromMap(d.data(), fallbackUid: d.id)),
        );
      }
      return users;
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }
}
