import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/utils/date_formatter.dart';
import '../../../core/widgets/empty_state_view.dart';
import '../../../core/widgets/oxmi_avatar.dart';
import '../../../core/widgets/oxmi_brand_logo.dart';
import '../../../core/widgets/typing_indicator.dart';
import '../../../domain/entities/app_user.dart';
import '../../../domain/entities/chat_conversation.dart';
import '../../../domain/entities/chat_privacy_settings.dart';
import '../../../features/music/presentation/music_home_screen.dart';
import '../../providers/app_providers.dart';
import '../../providers/chat_providers.dart';
import '../../providers/social_providers.dart';
import '../../widgets/chat_security_dialogs.dart';
import '../chats/chat_screen.dart';
import '../notifications/notifications_screen.dart';
import '../profile/profile_screen.dart';
import '../search/search_users_screen.dart';

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key, this.onNavigateToChats, this.onNavigateToMusic});

  final VoidCallback? onNavigateToChats;
  final VoidCallback? onNavigateToMusic;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final currentUid = ref.watch(authUidProvider).asData?.value ?? '';
    final suggestedAsync = ref.watch(suggestedUsersProvider);
    final conversationsAsync = ref.watch(visibleConversationsProvider);
    final privacy =
        ref.watch(chatPrivacySettingsProvider).asData?.value ??
        ChatPrivacySettings.empty;
    final unreadNotifs = ref.watch(unreadNotificationsCountProvider);

    return Scaffold(
      appBar: AppBar(
        title: const OxmiBrandLogo(
          size: 30,
          showWordmark: true,
          wordmarkSize: 19,
          axis: Axis.horizontal,
        ),
        actions: [
          // OXMI Music — notification wale icon ki jagah (top-right area).
          IconButton(
            tooltip: 'OXMI Music',
            onPressed: () {
              if (onNavigateToMusic != null) {
                onNavigateToMusic!();
              } else {
                Navigator.of(context).push(
                  MaterialPageRoute<void>(
                    builder: (_) => const MusicHomeScreen(),
                  ),
                );
              }
            },
            icon: const Icon(Icons.music_note_rounded, size: 25),
          ),
          // Notifications — top-right par shift (badge ke saath).
          IconButton(
            tooltip: 'Notifications',
            onPressed: () {
              Navigator.of(context).push(
                MaterialPageRoute<void>(
                  builder: (_) => const NotificationsScreen(),
                ),
              );
            },
            icon: unreadNotifs > 0
                ? Badge(
                    backgroundColor: AppColors.primaryPurple,
                    label: Text(
                      unreadNotifs > 99 ? '99+' : '$unreadNotifs',
                      style: const TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    child: const Icon(
                      Icons.notifications_none_rounded,
                      size: 25,
                    ),
                  )
                : const Icon(Icons.notifications_none_rounded, size: 25),
          ),
          IconButton(
            tooltip: 'Search users',
            onPressed: () {
              Navigator.of(context).push(
                MaterialPageRoute<void>(
                  builder: (_) => const SearchUsersScreen(),
                ),
              );
            },
            icon: const Icon(Icons.search_rounded, size: 25),
          ),
          const SizedBox(width: 4),
        ],
      ),
      body: RefreshIndicator(
        color: AppColors.softBlue,
        backgroundColor: AppColors.darkCard,
        onRefresh: () async {
          ref.invalidate(suggestedUsersProvider);
        },
        child: ListView(
          padding: const EdgeInsets.only(bottom: 24),
          children: [
            // Search shortcut bar
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 18),
              child: InkWell(
                borderRadius: BorderRadius.circular(16),
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder: (_) => const SearchUsersScreen(),
                    ),
                  );
                },
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 13,
                  ),
                  decoration: BoxDecoration(
                    color: AppColors.darkCard,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: AppColors.darkBorder),
                  ),
                  child: const Row(
                    children: [
                      Icon(
                        Icons.search_rounded,
                        color: AppColors.darkTextMuted,
                        size: 20,
                      ),
                      SizedBox(width: 10),
                      Text(
                        'Search @username or name...',
                        style: TextStyle(
                          color: AppColors.darkTextMuted,
                          fontSize: 14,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),

            // Suggested friends horizontal strip
            const Padding(
              padding: EdgeInsets.symmetric(horizontal: 18),
              child: Text(
                'Suggested Friends',
                style: TextStyle(
                  color: AppColors.darkTextPrimary,
                  fontSize: 16.5,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
            const SizedBox(height: 12),
            SizedBox(
              height: 142,
              child: suggestedAsync.when(
                loading: () => const Center(child: CircularProgressIndicator()),
                error: (_, _) => const Center(
                  child: Text(
                    'Unable to load suggestions right now.',
                    style: TextStyle(color: AppColors.darkTextMuted),
                  ),
                ),
                data: (users) {
                  if (users.isEmpty) {
                    return Container(
                      margin: const EdgeInsets.symmetric(horizontal: 16),
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: AppColors.darkCard,
                        borderRadius: BorderRadius.circular(18),
                        border: Border.all(color: AppColors.darkBorder),
                      ),
                      child: const Center(
                        child: Text(
                          'Invite friends to OXMI CHAT to see them here.',
                          style: TextStyle(color: AppColors.darkTextSecondary),
                          textAlign: TextAlign.center,
                        ),
                      ),
                    );
                  }

                  return ListView.separated(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    scrollDirection: Axis.horizontal,
                    itemCount: users.length,
                    separatorBuilder: (_, _) => const SizedBox(width: 12),
                    itemBuilder: (context, index) {
                      return _SuggestedFriendCard(user: users[index]);
                    },
                  );
                },
              ),
            ),

            const SizedBox(height: 24),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 18),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text(
                    'Recent Conversations',
                    style: TextStyle(
                      color: AppColors.darkTextPrimary,
                      fontSize: 16.5,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  if (onNavigateToChats != null)
                    TextButton(
                      onPressed: onNavigateToChats,
                      child: const Text(
                        'See all',
                        style: TextStyle(
                          color: AppColors.softBlue,
                          fontSize: 13,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                ],
              ),
            ),
            const SizedBox(height: 6),

            conversationsAsync.when(
              loading: () => const Padding(
                padding: EdgeInsets.all(32),
                child: Center(child: CircularProgressIndicator()),
              ),
              error: (err, _) => EmptyStateView(
                icon: Icons.cloud_off_rounded,
                title: 'Could not load conversations',
                subtitle: err.toString(),
              ),
              data: (chats) {
                if (chats.isEmpty) {
                  return EmptyStateView(
                    icon: Icons.forum_outlined,
                    title: 'No conversations yet',
                    subtitle: 'Search for a friend and tap Message to start chatting instantly.',
                    actionLabel: 'Find Friends',
                    onAction: () {
                      Navigator.of(context).push(
                        MaterialPageRoute<void>(
                          builder: (_) => const SearchUsersScreen(),
                        ),
                      );
                    },
                  );
                }

                final recent = chats.take(6).toList();
                return Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 14),
                  child: Container(
                    decoration: BoxDecoration(
                      color: AppColors.darkCard,
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: AppColors.darkBorder),
                    ),
                    child: Column(
                      children: [
                        for (var i = 0; i < recent.length; i++) ...[
                          _RecentChatTile(
                            conversation: recent[i],
                            currentUid: currentUid,
                            privacy: privacy,
                          ),
                          if (i < recent.length - 1)
                            const Divider(
                              height: 1,
                              indent: 72,
                              endIndent: 16,
                              color: AppColors.darkBorder,
                            ),
                        ],
                      ],
                    ),
                  ),
                );
              },
            ),
          ],
        ),
      ),
    );
  }
}

class _SuggestedFriendCard extends ConsumerWidget {
  const _SuggestedFriendCard({required this.user});

  final AppUser user;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final presence = ref.watch(userPresenceProvider(user.uid)).asData?.value;
    final online = presence?.isOnline ?? false;

    return GestureDetector(
      onTap: () {
        Navigator.of(context).push(
          MaterialPageRoute<void>(builder: (_) => ProfileScreen(uid: user.uid)),
        );
      },
      child: Container(
        width: 112,
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 14),
        decoration: BoxDecoration(
          color: AppColors.darkCard,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: AppColors.darkBorder),
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            OxmiAvatar(
              name: user.fullName,
              imageUrl: user.photoUrl,
              radius: 27,
              showStatus: true,
              isOnline: online,
              showGradientRing: online,
            ),
            const SizedBox(height: 10),
            Text(
              user.fullName,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                color: AppColors.darkTextPrimary,
                fontSize: 13,
                fontWeight: FontWeight.w600,
              ),
            ),
            const SizedBox(height: 2),
            Text(
              '@${user.username}',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                color: AppColors.darkTextMuted,
                fontSize: 11,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _RecentChatTile extends ConsumerWidget {
  const _RecentChatTile({
    required this.conversation,
    required this.currentUid,
    required this.privacy,
  });

  final ChatConversation conversation;
  final String currentUid;
  final ChatPrivacySettings privacy;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final peer = conversation.otherUserMeta(currentUid);
    final presence = ref.watch(userPresenceProvider(peer.uid)).asData?.value;
    final isLocked = privacy.isLocked(conversation.chatId);
    final typing = isLocked
        ? false
        : (ref
                  .watch(
                    peerTypingProvider((
                      chatId: conversation.chatId,
                      peerUid: peer.uid,
                    )),
                  )
                  .asData
                  ?.value ??
              false);
    final unread = conversation.unreadCountFor(currentUid);

    return ListTile(
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
      leading: OxmiAvatar(
        name: peer.fullName,
        imageUrl: peer.photoUrl,
        radius: 24,
        showStatus: true,
        isOnline: presence?.isOnline ?? false,
      ),
      title: Row(
        children: [
          Flexible(
            child: Text(
              peer.fullName,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                color: AppColors.darkTextPrimary,
                fontWeight: FontWeight.w600,
                fontSize: 15,
              ),
            ),
          ),
          if (isLocked) ...[
            const SizedBox(width: 6),
            const Icon(
              Icons.lock_rounded,
              size: 13.5,
              color: AppColors.softBlue,
            ),
          ],
        ],
      ),
      subtitle: isLocked
          ? const Text(
              'Locked chat • tap to unlock',
              style: TextStyle(
                color: AppColors.softBlue,
                fontSize: 12.8,
                fontStyle: FontStyle.italic,
              ),
            )
          : typing
          ? const Padding(
              padding: EdgeInsets.only(top: 2),
              child: TypingIndicator(compact: true),
            )
          : Text(
              conversation.lastMessage.isEmpty
                  ? 'Tap to say hello'
                  : conversation.lastMessage,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                color: unread > 0
                    ? AppColors.darkTextPrimary
                    : AppColors.darkTextSecondary,
                fontWeight: unread > 0 ? FontWeight.w600 : FontWeight.w400,
                fontSize: 13,
              ),
            ),
      trailing: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          Text(
            DateFormatter.formatChatListTime(conversation.lastMessageAt),
            style: TextStyle(
              color: unread > 0 ? AppColors.softBlue : AppColors.darkTextMuted,
              fontSize: 11.5,
            ),
          ),
          if (unread > 0) ...[
            const SizedBox(height: 5),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 6.5, vertical: 2),
              decoration: const BoxDecoration(
                gradient: AppColors.brandGradient,
                borderRadius: BorderRadius.all(Radius.circular(10)),
              ),
              child: Text(
                unread > 99 ? '99+' : '$unread',
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 10.5,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ],
        ],
      ),
      onTap: () async {
        var unlocked = !isLocked;
        if (isLocked) {
          unlocked = await showVerifyChatPasswordDialog(
            context,
            title: 'Unlock ${peer.fullName}',
            subtitle:
                'Enter your chat lock password to open this conversation.',
            verify: (pw) => privacy.verifyLockPassword(conversation.chatId, pw),
            confirmLabel: 'Unlock',
            icon: Icons.lock_rounded,
          );
          if (!unlocked || !context.mounted) return;
        }
        Navigator.of(context).push(
          MaterialPageRoute<void>(
            builder: (_) => ChatScreen(
              chatId: conversation.chatId,
              initiallyUnlocked: unlocked,
              peerUser: AppUser(
                uid: peer.uid,
                fullName: peer.fullName,
                username: peer.username,
                photoUrl: peer.photoUrl,
              ),
            ),
          ),
        );
      },
    );
  }
}
