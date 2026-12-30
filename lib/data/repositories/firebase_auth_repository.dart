import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';

import '../../core/constants/app_constants.dart';
import '../../core/errors/app_exception.dart';
import '../../core/utils/validators.dart';
import '../../domain/entities/app_user.dart';
import '../../domain/entities/private_user_data.dart';
import '../../domain/repositories/auth_repository.dart';

class FirebaseAuthRepository implements AuthRepository {
  FirebaseAuthRepository({
    FirebaseAuth? auth,
    FirebaseFirestore? firestore,
  })  : _auth = auth ?? FirebaseAuth.instance,
        _firestore = firestore ?? FirebaseFirestore.instance;

  final FirebaseAuth _auth;
  final FirebaseFirestore _firestore;

  @override
  Stream<String?> authStateChanges() =>
      _auth.authStateChanges().map((user) => user?.uid);

  @override
  String? get currentUid => _auth.currentUser?.uid;

  @override
  Future<bool> isUsernameAvailable(String username) async {
    final cleanUsername = Validators.normalizeUsername(username);
    if (!Validators.isValidUsernameFormat(username)) {
      return false;
    }
    try {
      final doc = await _firestore
          .collection(AppConstants.usernamesCollection)
          .doc(cleanUsername)
          .get();
      return !doc.exists;
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Future<AppUser> register({
    required String fullName,
    required String username,
    required DateTime dateOfBirth,
    required String phoneNumber,
    required String email,
    required String password,
    String address = '',
  }) async {
    final cleanName = fullName.trim();
    final rawUsername = username.trim();
    if (!Validators.isValidUsernameFormat(rawUsername)) {
      throw const AppException('Invalid username');
    }
    final cleanUsername = Validators.normalizeUsername(rawUsername);

    // Fast pre-flight check before creating Firebase Auth account.
    final usernameAvailable = await isUsernameAvailable(cleanUsername);
    if (!usernameAvailable) {
      throw const AppException('Username already taken');
    }

    UserCredential? credential;
    try {
      credential = await _auth.createUserWithEmailAndPassword(
        email: email.trim(),
        password: password,
      );

      final user = credential.user;
      if (user == null) {
        throw const AppException('Account creation failed. Please try again.');
      }

      final uid = user.uid;
      await user.updateDisplayName(cleanName);

      // Atomically reserve the chosen unique username and create user docs.
      await _firestore.runTransaction((tx) async {
        final usernameRef = _firestore
            .collection(AppConstants.usernamesCollection)
            .doc(cleanUsername);
        final existingUsername = await tx.get(usernameRef);
        if (existingUsername.exists) {
          throw const AppException('Username already taken');
        }

        final now = FieldValue.serverTimestamp();
        final publicRef =
            _firestore.collection(AppConstants.usersCollection).doc(uid);

        tx.set(publicRef, {
          'uid': uid,
          'fullName': cleanName,
          'fullNameLower': cleanName.toLowerCase(),
          'username': cleanUsername,
          'usernameLower': cleanUsername,
          'photoUrl': '',
          'bio': '',
          'followersCount': 0,
          'followingCount': 0,
          'searchPrefixes':
              Validators.buildSearchPrefixes(cleanName, cleanUsername),
          'createdAt': now,
          'updatedAt': now,
        });

        final privateRef = publicRef
            .collection(AppConstants.privateSubcollection)
            .doc(AppConstants.privateInfoDoc);
        tx.set(
          privateRef,
          PrivateUserData(
            email: email.trim(),
            phoneNumber: phoneNumber.trim(),
            dateOfBirth: dateOfBirth,
            address: address.trim(),
          ).toMap(),
        );

        tx.set(usernameRef, {
          'uid': uid,
          'createdAt': now,
        });
      });

      return AppUser(
        uid: uid,
        fullName: cleanName,
        username: cleanUsername,
        createdAt: DateTime.now(),
        updatedAt: DateTime.now(),
      );
    } catch (e) {
      // Roll back Auth user if Firestore provisioning failed so no orphan account remains.
      if (credential?.user != null && e is! FirebaseAuthException) {
        try {
          await credential!.user!.delete();
        } catch (_) {}
      }
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Future<AppUser> login({
    required String email,
    required String password,
  }) async {
    try {
      final credential = await _auth.signInWithEmailAndPassword(
        email: email.trim(),
        password: password,
      );
      final user = credential.user;
      if (user == null) {
        throw const AppException('Sign-in failed. Please try again.');
      }

      final doc = await _firestore
          .collection(AppConstants.usersCollection)
          .doc(user.uid)
          .get();
      if (!doc.exists || doc.data() == null) {
        throw const AppException('User profile record not found.');
      }
      return AppUser.fromMap(doc.data()!, fallbackUid: user.uid);
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Future<void> sendPasswordResetEmail(String email) async {
    try {
      await _auth.sendPasswordResetEmail(email: email.trim());
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }

  @override
  Future<void> logout() async {
    try {
      await _auth.signOut();
    } catch (e) {
      throw AppException.fromFirebase(e);
    }
  }
}
