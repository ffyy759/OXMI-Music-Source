import 'dart:io';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_storage/firebase_storage.dart';

import '../../core/constants/app_constants.dart';
import '../../core/errors/app_exception.dart';
import '../../core/utils/validators.dart';
import '../../domain/entities/app_user.dart';
import '../../domain/entities/private_user_data.dart';
import '../../domain/repositories/user_repository.dart';

class FirestoreUserRepository implements UserRepository {
  FirestoreUserRepository({
    FirebaseFirestore? firestore,
    FirebaseStorage? storage,
  })  : _firestore = firestore ?? FirebaseFirestore.instance,
        _storage = storage ?? FirebaseStorage.instance;

  final FirebaseFirestore _firestore;
  final FirebaseStorage _storage;

  CollectionReference<Map<String, dynamic>> get _users =>
      _firestore.collection(AppConstants.usersCollection);

  @override
  Stream<AppUser?> watchUser(String uid) {
    return _users.doc(uid).snapshots().map((snap) {
      if (!snap.exists || snap.data() == null) return null;
      return AppUser.fromMap(snap.data()!, fallbackUid: snap.id);
    });
  }

  @override
  Future<AppUser?> getUser(String uid) async {
    try {
      final snap = await _users.doc(uid).get();
      if (!snap.exists || snap.data() == null) return null;
      return AppUser.fromMap(snap.data()!, fallbackUid: snap.id);
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Future<PrivateUserData?> getPrivateInfo(String uid) async {
    try {
      final snap = await _users
          .doc(uid)
          .collection(AppConstants.privateSubcollection)
          .doc(AppConstants.privateInfoDoc)
          .get();
      if (!snap.exists || snap.data() == null) return null;
      return PrivateUserData.fromMap(snap.data()!);
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Future<bool> isUsernameAvailable(
    String username, {
    String? excludeUid,
  }) async {
    if (!Validators.isValidUsernameFormat(username)) {
      return false;
    }
    final cleanUsername = Validators.normalizeUsername(username);
    try {
      final snap = await _firestore
          .collection(AppConstants.usernamesCollection)
          .doc(cleanUsername)
          .get();
      if (!snap.exists) return true;
      final ownerUid = snap.data()?['uid'] as String?;
      return excludeUid != null && ownerUid == excludeUid;
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Future<List<AppUser>> getSuggestedUsers(
    String currentUid, {
    int limit = AppConstants.suggestedUsersLimit,
  }) async {
    try {
      final snap = await _users
          .orderBy('createdAt', descending: true)
          .limit(limit + 1)
          .get();

      return snap.docs
          .where((doc) => doc.id != currentUid)
          .take(limit)
          .map((doc) => AppUser.fromMap(doc.data(), fallbackUid: doc.id))
          .toList();
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Future<List<AppUser>> searchUsers(
    String query,
    String currentUid, {
    int limit = AppConstants.searchResultsLimit,
  }) async {
    final cleaned = query.trim().toLowerCase().replaceFirst(RegExp(r'^@+'), '');
    if (cleaned.isEmpty) {
      return getSuggestedUsers(currentUid, limit: limit);
    }

    try {
      final prefix = cleaned.length > 15 ? cleaned.substring(0, 15) : cleaned;
      final firstToken = prefix.split(RegExp(r'\s+')).first;

      final snap = await _users
          .where('searchPrefixes', arrayContains: firstToken)
          .limit(limit + 5)
          .get();

      final results = snap.docs
          .where((doc) => doc.id != currentUid)
          .map((doc) => AppUser.fromMap(doc.data(), fallbackUid: doc.id))
          .where((user) {
            return user.username.toLowerCase().contains(cleaned) ||
                user.fullName.toLowerCase().contains(cleaned);
          })
          .take(limit)
          .toList();

      return results;
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Future<void> updateProfile({
    required String uid,
    required String fullName,
    required String username,
    required String bio,
    String? photoUrl,
  }) async {
    final cleanName = fullName.trim();
    if (!Validators.isValidUsernameFormat(username)) {
      throw const AppException('Invalid username');
    }
    final cleanUsername = Validators.normalizeUsername(username);
    final cleanBio = bio.trim();

    try {
      String? resolvedPhotoUrl = photoUrl;
      await _firestore.runTransaction((tx) async {
        final userRef = _users.doc(uid);
        final userSnap = await tx.get(userRef);
        if (!userSnap.exists || userSnap.data() == null) {
          throw const AppException('User profile not found.');
        }

        final currentData = userSnap.data()!;
        resolvedPhotoUrl ??= (currentData['photoUrl'] as String?) ?? '';
        final oldUsernameLower =
            ((currentData['usernameLower'] as String?) ??
                    (currentData['username'] as String? ?? ''))
                .toLowerCase();

        if (cleanUsername != oldUsernameLower) {
          final newUsernameRef = _firestore
              .collection(AppConstants.usernamesCollection)
              .doc(cleanUsername);
          final newUsernameSnap = await tx.get(newUsernameRef);
          if (newUsernameSnap.exists) {
            final ownerUid = newUsernameSnap.data()?['uid'] as String?;
            if (ownerUid != uid) {
              throw const AppException('Username already taken');
            }
          } else {
            tx.set(newUsernameRef, {
              'uid': uid,
              'createdAt': FieldValue.serverTimestamp(),
            });
          }

          if (oldUsernameLower.isNotEmpty) {
            final oldUsernameRef = _firestore
                .collection(AppConstants.usernamesCollection)
                .doc(oldUsernameLower);
            tx.delete(oldUsernameRef);
          }
        }

        final updates = <String, dynamic>{
          'fullName': cleanName,
          'fullNameLower': cleanName.toLowerCase(),
          'username': cleanUsername,
          'usernameLower': cleanUsername,
          'bio': cleanBio,
          'searchPrefixes':
              Validators.buildSearchPrefixes(cleanName, cleanUsername),
          'updatedAt': FieldValue.serverTimestamp(),
        };

        if (photoUrl != null) {
          updates['photoUrl'] = photoUrl;
        }

        tx.update(userRef, updates);
      });

      // Best-effort sync of cached participant metadata across recent chats
      // so updated name/username/photo appears immediately in chat lists.
      _syncParticipantMetaInChats(
        uid: uid,
        fullName: cleanName,
        username: cleanUsername,
        photoUrl: resolvedPhotoUrl ?? '',
      );
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  Future<void> _syncParticipantMetaInChats({
    required String uid,
    required String fullName,
    required String username,
    required String photoUrl,
  }) async {
    try {
      final chatsSnap = await _firestore
          .collection(AppConstants.chatsCollection)
          .where('participants', arrayContains: uid)
          .limit(30)
          .get();
      if (chatsSnap.docs.isEmpty) return;

      final batch = _firestore.batch();
      for (final doc in chatsSnap.docs) {
        batch.update(doc.reference, {
          'participantMeta.$uid': {
            'fullName': fullName,
            'username': username,
            'photoUrl': photoUrl,
          },
        });
      }
      await batch.commit();
    } catch (_) {
      // Non-fatal background sync.
    }
  }

  @override
  Future<void> updatePrivateInfo({
    required String uid,
    required String phoneNumber,
    required DateTime dateOfBirth,
    required String address,
  }) async {
    try {
      final ref = _users
          .doc(uid)
          .collection(AppConstants.privateSubcollection)
          .doc(AppConstants.privateInfoDoc);

      await ref.set(
        {
          'phoneNumber': phoneNumber.trim(),
          'dateOfBirth': Timestamp.fromDate(dateOfBirth),
          'address': address.trim(),
        },
        SetOptions(merge: true),
      );
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Future<String> uploadProfilePicture(String uid, File imageFile) async {
    try {
      final storageRef = _storage
          .ref()
          .child(AppConstants.profileImagesPath)
          .child('$uid.jpg');

      final metadata = SettableMetadata(
        contentType: 'image/jpeg',
        cacheControl: 'public,max-age=604800',
      );

      final uploadTask = await storageRef.putFile(imageFile, metadata);
      final url = await uploadTask.ref.getDownloadURL();
      // Update public user doc immediately so avatar refreshes across streams.
      await _users.doc(uid).update({
        'photoUrl': url,
        'updatedAt': FieldValue.serverTimestamp(),
      });
      return url;
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }
}
