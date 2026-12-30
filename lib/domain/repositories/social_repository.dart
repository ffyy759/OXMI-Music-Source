import '../entities/app_user.dart';

/// Follow / Unfollow and followers/following lists contract.
abstract class SocialRepository {
  Stream<bool> watchIsFollowing(String currentUid, String targetUid);
  Future<void> followUser({
    required AppUser currentUser,
    required String targetUid,
  });
  Future<void> unfollowUser({
    required String currentUid,
    required String targetUid,
  });
  Future<List<AppUser>> getFollowers(String uid);
  Future<List<AppUser>> getFollowing(String uid);
}
