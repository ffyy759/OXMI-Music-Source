import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../domain/entities/app_user.dart';
import '../../domain/entities/chat_privacy_settings.dart';
import 'app_providers.dart';
import 'chat_providers.dart';

/// Live public profile stream for any user profile screen.
final userProfileProvider = StreamProvider.family<AppUser?, String>((ref, uid) {
  final ready = ref.watch(firebaseReadyProvider);
  if (!ready || uid.isEmpty) return Stream.value(null);
  return ref.watch(userRepositoryProvider).watchUser(uid);
});

/// Suggested friends / recent accounts shown on Home (excludes hidden & blocked).
final suggestedUsersProvider = FutureProvider<List<AppUser>>((ref) async {
  final uid = ref.watch(authUidProvider).asData?.value;
  if (uid == null) return const [];
  final users = await ref.watch(userRepositoryProvider).getSuggestedUsers(uid);
  final privacy =
      ref.watch(chatPrivacySettingsProvider).asData?.value ?? ChatPrivacySettings.empty;
  return users
      .where(
        (u) =>
            !privacy.isUserHidden(u.uid, currentUid: uid) &&
            !privacy.isBlocked(u.uid),
      )
      .toList();
});

/// Whether current user follows [targetUid].
final isFollowingProvider = StreamProvider.family<bool, String>((ref, targetUid) {
  final currentUid = ref.watch(authUidProvider).asData?.value;
  if (currentUid == null || targetUid.isEmpty || currentUid == targetUid) {
    return Stream.value(false);
  }
  return ref.watch(socialRepositoryProvider).watchIsFollowing(currentUid, targetUid);
});

/// Whether current user has blocked [targetUid].
final isBlockedByMeProvider = Provider.family<bool, String>((ref, targetUid) {
  final privacy =
      ref.watch(chatPrivacySettingsProvider).asData?.value ?? ChatPrivacySettings.empty;
  return privacy.isBlocked(targetUid);
});

/// Whether [peerUid] has blocked the current user (active when updated Firestore rules are deployed).
final isBlockedByPeerProvider = StreamProvider.family<bool, String>((ref, peerUid) {
  final currentUid = ref.watch(authUidProvider).asData?.value;
  if (currentUid == null || peerUid.isEmpty || currentUid == peerUid) {
    return Stream.value(false);
  }
  return ref.watch(chatPrivacyRepositoryProvider).watchIsBlockedByPeer(
        currentUid: currentUid,
        peerUid: peerUid,
      );
});

/// Parameterized user search query provider (strictly excludes hidden profiles).
final searchUsersProvider =
    FutureProvider.family<List<AppUser>, String>((ref, query) async {
  final uid = ref.watch(authUidProvider).asData?.value;
  if (uid == null) return const [];
  final users = await ref.watch(userRepositoryProvider).searchUsers(query, uid);
  final privacy =
      ref.watch(chatPrivacySettingsProvider).asData?.value ?? ChatPrivacySettings.empty;
  return users
      .where((u) => !privacy.isUserHidden(u.uid, currentUid: uid))
      .toList();
});
