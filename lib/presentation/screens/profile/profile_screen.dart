import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/errors/app_exception.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/utils/chat_id_helper.dart';
import '../../../core/utils/date_formatter.dart';
import '../../../core/widgets/empty_state_view.dart';
import '../../../core/widgets/online_badge.dart';
import '../../../core/widgets/oxmi_avatar.dart';
import '../../../core/widgets/oxmi_button.dart';
import '../../../domain/entities/app_user.dart';
import '../../../domain/entities/chat_privacy_settings.dart';
import '../../providers/app_providers.dart';
import '../../providers/chat_providers.dart';
import '../../providers/social_providers.dart';
import '../../widgets/chat_security_dialogs.dart';
import '../chats/chat_screen.dart';
import 'blocked_users_screen.dart';
import 'connections_screen.dart';
import 'edit_profile_screen.dart';

/// Displays either the current user's profile or another user's public profile.
/// PRIVACY: Never displays phone, email, DOB, or address to other users.
/// Hidden profiles opened via search password never show an unhide option;
/// pressing Back hides them again automatically.
class ProfileScreen extends ConsumerStatefulWidget {
  const ProfileScreen({
    super.key,
    required this.uid,
    this.openedViaHiddenPassword = false,
  });

  final String uid;
  final bool openedViaHiddenPassword;

  @override
  ConsumerState<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends ConsumerState<ProfileScreen> {
  bool _followBusy = false;
  bool _chatBusy = false;
  bool _blockBusy = false;

  Future<void> _toggleFollow(AppUser currentUser, bool currentlyFollowing) async {
    if (_followBusy) return;
    setState(() => _followBusy = true);
    try {
      final social = ref.read(socialRepositoryProvider);
      if (currentlyFollowing) {
        await social.unfollowUser(
          currentUid: currentUser.uid,
          targetUid: widget.uid,
        );
      } else {
        await social.followUser(
          currentUser: currentUser,
          targetUid: widget.uid,
        );
      }
    } on AppException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(e.message), backgroundColor: AppColors.errorRed),
        );
      }
    } finally {
      if (mounted) setState(() => _followBusy = false);
    }
  }

  Future<void> _openMessage(AppUser currentUser, AppUser peer) async {
    if (_chatBusy) return;
    setState(() => _chatBusy = true);
    try {
      final chatId = await ref.read(chatRepositoryProvider).ensureConversation(
            currentUser: currentUser,
            peerUser: peer,
          );
      if (!mounted) return;
      Navigator.of(context).push(
        MaterialPageRoute<void>(
          builder: (_) => ChatScreen(
            chatId: chatId,
            peerUser: peer,
          ),
        ),
      );
    } on AppException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(e.message), backgroundColor: AppColors.errorRed),
        );
      }
    } finally {
      if (mounted) setState(() => _chatBusy = false);
    }
  }

  Future<void> _handleHideProfile(
    String currentUid,
    AppUser peer,
    ChatPrivacySettings privacy,
  ) async {
    final password = await showSetChatPasswordDialog(
      context,
      title: 'Hide ${peer.fullName}',
      subtitle:
          'Set a secret password to hide this profile everywhere on your phone. Type it in Search to open the profile directly. Press back to hide it again.',
      confirmLabel: 'Hide',
      icon: Icons.visibility_off_rounded,
    );
    if (password == null || !mounted) return;

    if (privacy
        .matchingHiddenUserIds(password, currentUid: currentUid)
        .isNotEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'This password is already used for another hidden profile. Choose a unique one.',
          ),
          backgroundColor: AppColors.errorRed,
        ),
      );
      return;
    }

    try {
      final chatId = ChatIdHelper.create(currentUid, peer.uid);
      await ref.read(chatPrivacyRepositoryProvider).hideChat(
            uid: currentUid,
            chatId: chatId,
            peerUid: peer.uid,
            password: password,
          );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Profile hidden everywhere on your phone.'),
          ),
        );
        Navigator.of(context).pop();
      }
    } on AppException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(e.message), backgroundColor: AppColors.errorRed),
        );
      }
    }
  }

  Future<void> _handleToggleBlock(
    String currentUid,
    AppUser peer,
    bool currentlyBlocked,
  ) async {
    if (_blockBusy) return;
    final privacyRepo = ref.read(chatPrivacyRepositoryProvider);

    if (currentlyBlocked) {
      setState(() => _blockBusy = true);
      try {
        await privacyRepo.unblockUser(uid: currentUid, targetUid: peer.uid);
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('${peer.fullName} has been unblocked')),
          );
        }
      } on AppException catch (e) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text(e.message),
              backgroundColor: AppColors.errorRed,
            ),
          );
        }
      } finally {
        if (mounted) setState(() => _blockBusy = false);
      }
      return;
    }

    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.darkSurface,
        title: Text('Block ${peer.fullName}?'),
        content: const Text(
          'They will not be able to message or follow you until you unblock them.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text(
              'Block',
              style: TextStyle(color: AppColors.errorRed),
            ),
          ),
        ],
      ),
    );
    if (confirmed != true) return;

    setState(() => _blockBusy = true);
    try {
      await privacyRepo.blockUser(uid: currentUid, targetUid: peer.uid);
      try {
        await ref.read(socialRepositoryProvider).unfollowUser(
              currentUid: currentUid,
              targetUid: peer.uid,
            );
      } catch (_) {}
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${peer.fullName} has been blocked')),
        );
      }
    } on AppException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(e.message), backgroundColor: AppColors.errorRed),
        );
      }
    } finally {
      if (mounted) setState(() => _blockBusy = false);
    }
  }

  Future<void> _confirmLogout(String uid) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Log Out'),
        content: const Text('Are you sure you want to log out of OXMI CHAT?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text(
              'Log Out',
              style: TextStyle(color: AppColors.errorRed),
            ),
          ),
        ],
      ),
    );
    if (confirmed != true) return;

    await ref.read(presenceRepositoryProvider).setOffline(uid);
    await ref.read(presenceRepositoryProvider).stopTracking();
    await ref.read(notificationRepositoryProvider).removeDeviceToken(uid);
    await ref.read(authRepositoryProvider).logout();
    if (mounted) {
      Navigator.of(context).popUntil((route) => route.isFirst);
    }
  }

  @override
  Widget build(BuildContext context) {
    final currentUser = ref.watch(currentUserProvider).asData?.value;
    final currentUid = ref.watch(authUidProvider).asData?.value ?? '';
    final isOwnProfile = currentUid == widget.uid;
    final userAsync = ref.watch(userProfileProvider(widget.uid));
    final presence = ref.watch(userPresenceProvider(widget.uid)).asData?.value;
    final isFollowing =
        ref.watch(isFollowingProvider(widget.uid)).asData?.value ?? false;
    final privacy = ref.watch(chatPrivacySettingsProvider).asData?.value ??
        ChatPrivacySettings.empty;
    final isBlockedByMe = ref.watch(isBlockedByMeProvider(widget.uid));
    final isBlockedByPeer =
        ref.watch(isBlockedByPeerProvider(widget.uid)).asData?.value ?? false;
    final isHidden = privacy.isUserHidden(widget.uid, currentUid: currentUid);

    return Scaffold(
      appBar: AppBar(
        title: Text(isOwnProfile ? 'Profile' : 'User Profile'),
        actions: isOwnProfile && currentUid.isNotEmpty
            ? [
                IconButton(
                  tooltip: 'Blocked Users',
                  onPressed: () {
                    Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (_) => const BlockedUsersScreen(),
                      ),
                    );
                  },
                  icon: const Icon(Icons.block_rounded),
                ),
                IconButton(
                  tooltip: 'Edit Profile',
                  onPressed: () {
                    final u = userAsync.asData?.value;
                    if (u == null) return;
                    Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (_) => EditProfileScreen(user: u),
                      ),
                    );
                  },
                  icon: const Icon(Icons.edit_outlined),
                ),
                IconButton(
                  tooltip: 'Log Out',
                  onPressed: () => _confirmLogout(currentUid),
                  icon: const Icon(Icons.logout_rounded, color: AppColors.errorRed),
                ),
              ]
            : (currentUid.isNotEmpty && userAsync.asData?.value != null)
                ? [
                    PopupMenuButton<String>(
                      color: AppColors.darkSurface,
                      tooltip: 'Profile options',
                      onSelected: (value) {
                        final peer = userAsync.asData?.value;
                        if (peer == null) return;
                        switch (value) {
                          case 'hide':
                            _handleHideProfile(currentUid, peer, privacy);
                          case 'block_toggle':
                            _handleToggleBlock(currentUid, peer, isBlockedByMe);
                        }
                      },
                      itemBuilder: (ctx) => [
                        if (!isHidden && !widget.openedViaHiddenPassword)
                          const PopupMenuItem(
                            value: 'hide',
                            child: Row(
                              children: [
                                Icon(
                                  Icons.visibility_off_rounded,
                                  size: 19,
                                  color: AppColors.primaryPurple,
                                ),
                                SizedBox(width: 10),
                                Text('Hide Profile'),
                              ],
                            ),
                          ),
                        PopupMenuItem(
                          value: 'block_toggle',
                          child: Row(
                            children: [
                              Icon(
                                isBlockedByMe
                                    ? Icons.lock_open_rounded
                                    : Icons.block_rounded,
                                size: 19,
                                color: isBlockedByMe
                                    ? AppColors.softBlue
                                    : AppColors.errorRed,
                              ),
                              const SizedBox(width: 10),
                              Text(
                                isBlockedByMe ? 'Unblock User' : 'Block User',
                                style: TextStyle(
                                  color: isBlockedByMe
                                      ? AppColors.softBlue
                                      : AppColors.errorRed,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ]
                : null,
      ),
      body: userAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => EmptyStateView(
          icon: Icons.error_outline_rounded,
          title: 'Could not load profile',
          subtitle: err.toString(),
        ),
        data: (user) {
          if (user == null) {
            return const EmptyStateView(
              icon: Icons.person_off_outlined,
              title: 'User not found',
              subtitle: 'This profile is no longer available.',
            );
          }

          final online =
              !isBlockedByMe && !isBlockedByPeer && (presence?.isOnline ?? false);
          final statusText = isBlockedByMe
              ? 'Blocked'
              : isBlockedByPeer
                  ? 'Unavailable'
                  : (online
                      ? 'Online'
                      : DateFormatter.formatLastSeen(presence?.lastSeen));

          return SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
            child: Column(
              children: [
                // Premium profile header card
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.fromLTRB(20, 26, 20, 22),
                  decoration: BoxDecoration(
                    color: AppColors.darkCard,
                    borderRadius: BorderRadius.circular(24),
                    border: Border.all(color: AppColors.darkBorder),
                  ),
                  child: Column(
                    children: [
                      OxmiAvatar(
                        name: user.fullName,
                        imageUrl: user.photoUrl,
                        radius: 46,
                        showStatus: !isBlockedByMe && !isBlockedByPeer,
                        isOnline: online,
                        showGradientRing: online,
                      ),
                      const SizedBox(height: 16),
                      Text(
                        user.fullName,
                        textAlign: TextAlign.center,
                        style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                              fontSize: 22,
                            ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '@${user.username}',
                        style: const TextStyle(
                          color: AppColors.softBlue,
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      const SizedBox(height: 8),
                      OnlineStatusPill(isOnline: online, label: statusText),
                      if (user.bio.trim().isNotEmpty) ...[
                        const SizedBox(height: 14),
                        Text(
                          user.bio,
                          textAlign: TextAlign.center,
                          style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                                color: AppColors.darkTextSecondary,
                                fontSize: 14,
                              ),
                        ),
                      ],
                      const SizedBox(height: 20),
                      // Followers / Following counters
                      Row(
                        children: [
                          Expanded(
                            child: _StatTile(
                              count: user.followersCount,
                              label: 'Followers',
                              onTap: () {
                                Navigator.of(context).push(
                                  MaterialPageRoute<void>(
                                    builder: (_) => ConnectionsScreen(
                                      uid: user.uid,
                                      initialTab: 0,
                                    ),
                                  ),
                                );
                              },
                            ),
                          ),
                          Container(
                            width: 1,
                            height: 36,
                            color: AppColors.darkBorder,
                          ),
                          Expanded(
                            child: _StatTile(
                              count: user.followingCount,
                              label: 'Following',
                              onTap: () {
                                Navigator.of(context).push(
                                  MaterialPageRoute<void>(
                                    builder: (_) => ConnectionsScreen(
                                      uid: user.uid,
                                      initialTab: 1,
                                    ),
                                  ),
                                );
                              },
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 22),
                      if (isOwnProfile)
                        OxmiButton(
                          label: 'Edit Profile',
                          icon: Icons.edit_rounded,
                          outlined: true,
                          compact: true,
                          onPressed: () {
                            Navigator.of(context).push(
                              MaterialPageRoute<void>(
                                builder: (_) => EditProfileScreen(user: user),
                              ),
                            );
                          },
                        )
                      else if (isBlockedByMe)
                        OxmiButton(
                          label: 'Unblock User',
                          icon: Icons.lock_open_rounded,
                          outlined: true,
                          compact: true,
                          isLoading: _blockBusy,
                          onPressed: () =>
                              _handleToggleBlock(currentUid, user, true),
                        )
                      else if (isBlockedByPeer)
                        Container(
                          width: double.infinity,
                          padding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 12,
                          ),
                          decoration: BoxDecoration(
                            color: AppColors.darkSurface,
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(color: AppColors.darkBorder),
                          ),
                          child: const Text(
                            'You cannot follow or message this user.',
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              color: AppColors.darkTextMuted,
                              fontSize: 13.5,
                            ),
                          ),
                        )
                      else if (currentUser != null)
                        Row(
                          children: [
                            Expanded(
                              child: OxmiButton(
                                label: isFollowing ? 'Following' : 'Follow',
                                icon: isFollowing
                                    ? Icons.check_rounded
                                    : Icons.person_add_alt_1_rounded,
                                outlined: isFollowing,
                                compact: true,
                                isLoading: _followBusy,
                                onPressed: () =>
                                    _toggleFollow(currentUser, isFollowing),
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: OxmiButton(
                                label: 'Message',
                                icon: Icons.chat_bubble_outline_rounded,
                                outlined: !isFollowing,
                                compact: true,
                                isLoading: _chatBusy,
                                onPressed: () => _openMessage(currentUser, user),
                              ),
                            ),
                          ],
                        ),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
                if (isBlockedByMe && !isOwnProfile) ...[
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: AppColors.errorRed.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(
                        color: AppColors.errorRed.withValues(alpha: 0.35),
                      ),
                    ),
                    child: const Row(
                      children: [
                        Icon(
                          Icons.block_rounded,
                          color: AppColors.errorRed,
                          size: 19,
                        ),
                        SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            'You blocked this user. Unblock them to follow or send messages again.',
                            style: TextStyle(
                              color: AppColors.darkTextSecondary,
                              fontSize: 12.8,
                              height: 1.35,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
                if (isOwnProfile) ...[
                  Container(
                    width: double.infinity,
                    decoration: BoxDecoration(
                      color: AppColors.darkCard,
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(color: AppColors.darkBorder),
                    ),
                    child: ListTile(
                      leading: const Icon(
                        Icons.block_rounded,
                        color: AppColors.errorRed,
                        size: 20,
                      ),
                      title: const Text(
                        'Blocked Users',
                        style: TextStyle(
                          color: AppColors.darkTextPrimary,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      subtitle: const Text(
                        'Manage blocked accounts and unblock anytime',
                        style: TextStyle(
                          color: AppColors.darkTextSecondary,
                          fontSize: 12.5,
                        ),
                      ),
                      trailing: const Icon(
                        Icons.chevron_right_rounded,
                        color: AppColors.darkTextMuted,
                      ),
                      onTap: () {
                        Navigator.of(context).push(
                          MaterialPageRoute<void>(
                            builder: (_) => const BlockedUsersScreen(),
                          ),
                        );
                      },
                    ),
                  ),
                  const SizedBox(height: 12),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: AppColors.darkCard,
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(color: AppColors.darkBorder),
                    ),
                    child: const Row(
                      children: [
                        Icon(
                          Icons.shield_outlined,
                          color: AppColors.softBlue,
                          size: 20,
                        ),
                        SizedBox(width: 12),
                        Expanded(
                          child: Text(
                            'Your email, phone number, date of birth, and address are kept private and visible only to you in Edit Profile.',
                            style: TextStyle(
                              color: AppColors.darkTextSecondary,
                              fontSize: 12.5,
                              height: 1.4,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ],
            ),
          );
        },
      ),
    );
  }
}

class _StatTile extends StatelessWidget {
  const _StatTile({
    required this.count,
    required this.label,
    required this.onTap,
  });

  final int count;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      borderRadius: BorderRadius.circular(12),
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 6),
        child: Column(
          children: [
            Text(
              count.toString(),
              style: const TextStyle(
                color: AppColors.darkTextPrimary,
                fontSize: 21,
                fontWeight: FontWeight.w800,
              ),
            ),
            const SizedBox(height: 2),
            Text(
              label,
              style: const TextStyle(
                color: AppColors.darkTextSecondary,
                fontSize: 12.5,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
