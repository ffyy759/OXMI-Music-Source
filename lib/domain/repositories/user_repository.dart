import 'dart:io';

import '../entities/app_user.dart';
import '../entities/private_user_data.dart';

/// User profile, private info, avatar upload, and search repository contract.
abstract class UserRepository {
  Stream<AppUser?> watchUser(String uid);
  Future<AppUser?> getUser(String uid);
  Future<PrivateUserData?> getPrivateInfo(String uid);
  Future<bool> isUsernameAvailable(String username, {String? excludeUid});
  Future<List<AppUser>> getSuggestedUsers(String currentUid, {int limit});
  Future<List<AppUser>> searchUsers(String query, String currentUid, {int limit});

  Future<void> updateProfile({
    required String uid,
    required String fullName,
    required String username,
    required String bio,
    String? photoUrl,
  });

  Future<void> updatePrivateInfo({
    required String uid,
    required String phoneNumber,
    required DateTime dateOfBirth,
    required String address,
  });

  Future<String> uploadProfilePicture(String uid, File imageFile);
}
