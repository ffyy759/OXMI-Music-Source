import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/errors/app_exception.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/utils/date_formatter.dart';
import '../../../core/widgets/empty_state_view.dart';
import '../../../core/widgets/oxmi_avatar.dart';
import '../../../core/widgets/typing_indicator.dart';
import '../../../domain/entities/app_user.dart';
import '../../../domain/entities/chat_conversation.dart';
import '../../../domain/entities/chat_privacy_settings.dart';
import '../../providers/app_providers.dart';
import '../../providers/chat_providers.dart';
import '../../widgets/chat_security_dialogs.dart';
import '../profile/profile_screen.dart';
import '../search/search_users_screen.dart';
import 'chat_screen.dart';

class ChatsListScreen extends ConsumerStatefulWidget {
  const ChatsListScreen({super.key});

  @override
  ConsumerState<ChatsListScreen> createState() => _ChatsListScreenState();
}

class _ChatsListScreenState extends ConsumerState<ChatsListScreen> {
  final _searchController = TextEditingController();
  String _searchQuery = '';
  bool _openingHidden = false;

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _checkAndOpenHiddenProfile(String rawValue) async {
    if (_openingHidden) return;
    final trimmed = rawValue.trim();
    if (trimmed.length < 4) return;

    final currentUid = ref.read(authUidProvider).asData?.value ?? '';
    final privacy = ref.read(chatPrivacySettingsProvider).asData?.value ??
        ChatPrivacySettings.empty;
    final matchedUserIds = privacy.matchingHiddenUserIds(
      trimmed,
      currentUid: currentUid,
    );
    if (matchedUserIds.isEmpty) return;

    _openingHidden = true;
    final targetUid = matchedUserIds.first;
    _searchController.clear();
    if (mounted) {
      setState(() => _searchQuery = '');
      FocusScope.of(context).unfocus();
      await Navigator.of(context).push(
        MaterialPageRoute<void>(
          builder: (_) => ProfileScreen(
            uid: targetUid,
            openedViaHiddenPassword: true,
          ),
        ),
      );
    }
    _openingHidden = false;
  }

  Future<void> _openChat(
    ChatConversation chat,
    String currentUid,
    ChatPrivacySettings privacy,
  ) async {
    final peer = chat.otherUserMeta(currentUid);
    final isLocked = privacy.isLocked(chat.chatId);

    var unlocked = !isLocked;
    if (isLocked) {
      unlocked = await showVerifyChatPasswordDialog(
        context,
        title: 'Unlock ${peer.fullName}',
        subtitle: 'Enter your chat lock password to open this conversation.',
        verify: (pw) => privacy.verifyLockPassword(chat.chatId, pw),
        confirmLabel: 'Unlock',
        icon: Icons.lock_rounded,
      );
      if (!unlocked || !mounted) return;
    }

    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => ChatScreen(
          chatId: chat.chatId,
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
  }

  Future<void> _confirmToggleBlock(
    String currentUid,
    ChatParticipantMeta peer,
    bool currentlyBlocked,
  ) async {
    final privacyRepo = ref.read(chatPrivacyRepositoryProvider);
    if (currentlyBlocked) {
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
          SnackBar(
            content: Text(e.message),
            backgroundColor: AppColors.errorRed,
          ),
        );
      }
    }
  }

  void _showChatOptions(
    ChatConversation chat,
    String currentUid,
    ChatPrivacySettings privacy,
  ) {
    final peer = chat.otherUserMeta(currentUid);
    final isLocked = privacy.isLocked(chat.chatId);
    final isBlocked = privacy.isBlocked(peer.uid);
    final privacyRepo = ref.read(chatPrivacyRepositoryProvider);

    showModalBottomSheet<void>(
      context: context,
      backgroundColor: AppColors.darkSurface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Center(
                child: Container(
                  width: 38,
                  height: 4,
                  margin: const EdgeInsets.only(bottom: 12),
                  decoration: BoxDecoration(
                    color: AppColors.darkBorder,
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                child: Text(
                  peer.fullName,
                  style: const TextStyle(
                    color: AppColors.darkTextPrimary,
                    fontSize: 16,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              ListTile(
                leading: Icon(
                  isLocked ? Icons.lock_open_rounded : Icons.lock_outline_rounded,
                  color: AppColors.softBlue,
                ),
                title: Text(isLocked ? 'Unlock / Remove Lock' : 'Lock Chat'),
                onTap: () async {
                  Navigator.pop(ctx);
                  try {
                    if (isLocked) {
                      final ok = await showVerifyChatPasswordDialog(
                        context,
                        title: 'Remove Chat Lock',
                        subtitle:
                            'Enter your current lock password to unlock this chat.',
                        verify: (pw) => privacy.verifyLockPassword(chat.chatId, pw),
                        confirmLabel: 'Remove Lock',
                        icon: Icons.lock_open_rounded,
                      );
                      if (!ok) return;
                      await privacyRepo.unlockChat(
                        uid: currentUid,
                        chatId: chat.chatId,
                      );
                      if (mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(content: Text('Chat lock removed')),
                        );
                      }
                    } else {
                      final pw = await showSetChatPasswordDialog(
                        context,
                        title: 'Lock Chat',
                        subtitle:
                            'Set a password required to open this chat and hide message previews.',
                        confirmLabel: 'Lock Chat',
                        icon: Icons.lock_outline_rounded,
                      );
                      if (pw == null) return;
                      await privacyRepo.lockChat(
                        uid: currentUid,
                        chatId: chat.chatId,
                        password: pw,
                      );
                      if (mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(content: Text('Chat locked successfully')),
                        );
                      }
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
                  }
                },
              ),
              ListTile(
                leading: const Icon(
                  Icons.visibility_off_rounded,
                  color: AppColors.primaryPurple,
                ),
                title: const Text('Hide Profile'),
                onTap: () async {
                  Navigator.pop(ctx);
                  try {
                    final pw = await showSetChatPasswordDialog(
                      context,
                      title: 'Hide ${peer.fullName}',
                      subtitle:
                          'Set a secret password to hide this profile everywhere on your phone. Type it in Search to open the profile directly. Press back to hide it again.',
                      confirmLabel: 'Hide',
                      icon: Icons.visibility_off_rounded,
                    );
                    if (pw == null) return;
                    if (privacy
                        .matchingHiddenUserIds(pw, currentUid: currentUid)
                        .isNotEmpty) {
                      if (mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(
                            content: Text(
                              'This password is already used for another hidden profile. Choose a unique one.',
                            ),
                            backgroundColor: AppColors.errorRed,
                          ),
                        );
                      }
                      return;
                    }
                    await privacyRepo.hideChat(
                      uid: currentUid,
                      chatId: chat.chatId,
                      peerUid: peer.uid,
                      password: pw,
                    );
                    if (mounted) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text(
                            'Profile hidden everywhere on your phone.',
                          ),
                        ),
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
                  }
                },
              ),
              ListTile(
                leading: Icon(
                  isBlocked ? Icons.lock_open_rounded : Icons.block_rounded,
                  color: isBlocked ? AppColors.softBlue : AppColors.errorRed,
                ),
                title: Text(
                  isBlocked ? 'Unblock User' : 'Block User',
                  style: TextStyle(
                    color: isBlocked ? AppColors.softBlue : AppColors.errorRed,
                  ),
                ),
                onTap: () {
                  Navigator.pop(ctx);
                  _confirmToggleBlock(currentUid, peer, isBlocked);
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final currentUid = ref.watch(authUidProvider).asData?.value ?? '';
    final visibleChatsAsync = ref.watch(visibleConversationsProvider);
    final privacy = ref.watch(chatPrivacySettingsProvider).asData?.value ??
        ChatPrivacySettings.empty;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Chats'),
        actions: [
          IconButton(
            tooltip: 'New chat',
            onPressed: () {
              Navigator.of(context).push(
                MaterialPageRoute<void>(
                  builder: (_) => const SearchUsersScreen(),
                ),
              );
            },
            icon: const Icon(Icons.edit_square, size: 22),
          ),
          const SizedBox(width: 4),
        ],
      ),
      body: Column(
        children: [
          // Search bar (typing a hidden profile's password opens it directly)
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 6, 16, 10),
            child: TextField(
              controller: _searchController,
              onChanged: (val) {
                final trimmed = val.trim();
                if (trimmed.length >= 4 &&
                    privacy
                        .matchingHiddenUserIds(trimmed, currentUid: currentUid)
                        .isNotEmpty) {
                  _checkAndOpenHiddenProfile(trimmed);
                  return;
                }
                setState(() => _searchQuery = trimmed);
              },
              onSubmitted: _checkAndOpenHiddenProfile,
              style: const TextStyle(color: AppColors.darkTextPrimary, fontSize: 14.5),
              decoration: InputDecoration(
                hintText: 'Search chats...',
                prefixIcon: const Icon(Icons.search_rounded, size: 20),
                suffixIcon: _searchQuery.isNotEmpty
                    ? IconButton(
                        onPressed: () {
                          _searchController.clear();
                          setState(() => _searchQuery = '');
                        },
                        icon: const Icon(Icons.close_rounded, size: 18),
                      )
                    : null,
                contentPadding:
                    const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
              ),
            ),
          ),
          Expanded(
            child: visibleChatsAsync.when(
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (err, _) => EmptyStateView(
                icon: Icons.error_outline_rounded,
                title: 'Could not load chats',
                subtitle: err.toString(),
              ),
              data: (allVisibleChats) {
                final queryLower = _searchQuery.toLowerCase();
                final visibleChats = allVisibleChats.where((c) {
                  if (queryLower.isEmpty) return true;
                  final peer = c.otherUserMeta(currentUid);
                  return peer.fullName.toLowerCase().contains(queryLower) ||
                      peer.username.toLowerCase().contains(queryLower) ||
                      (!privacy.isLocked(c.chatId) &&
                          c.lastMessage.toLowerCase().contains(queryLower));
                }).toList();

                if (visibleChats.isEmpty) {
                  if (_searchQuery.isNotEmpty) {
                    return const EmptyStateView(
                      icon: Icons.search_off_rounded,
                      title: 'No matching chats',
                      subtitle: 'Try searching a friend’s name or @username.',
                    );
                  }
                  return EmptyStateView(
                    icon: Icons.chat_bubble_outline_rounded,
                    title: 'Start a conversation',
                    subtitle:
                        'Find a friend and send your first real-time message on OXMI CHAT.',
                    actionLabel: 'Search Users',
                    onAction: () {
                      Navigator.of(context).push(
                        MaterialPageRoute<void>(
                          builder: (_) => const SearchUsersScreen(),
                        ),
                      );
                    },
                  );
                }

                return ListView.separated(
                  padding: const EdgeInsets.symmetric(vertical: 4),
                  itemCount: visibleChats.length,
                  separatorBuilder: (_, _) => const Divider(
                    height: 1,
                    indent: 80,
                    color: AppColors.darkBorder,
                  ),
                  itemBuilder: (_, index) {
                    final chat = visibleChats[index];
                    final peerUid = chat.otherUserId(currentUid);
                    return _ChatListTile(
                      chat: chat,
                      currentUid: currentUid,
                      isLocked: privacy.isLocked(chat.chatId),
                      isBlocked: privacy.isBlocked(peerUid),
                      onTap: () => _openChat(chat, currentUid, privacy),
                      onLongPress: () =>
                          _showChatOptions(chat, currentUid, privacy),
                    );
                  },
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

class _ChatListTile extends ConsumerWidget {
  const _ChatListTile({
    required this.chat,
    required this.currentUid,
    required this.isLocked,
    required this.isBlocked,
    required this.onTap,
    required this.onLongPress,
  });

  final ChatConversation chat;
  final String currentUid;
  final bool isLocked;
  final bool isBlocked;
  final VoidCallback onTap;
  final VoidCallback onLongPress;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final peer = chat.otherUserMeta(currentUid);
    final presence = ref.watch(userPresenceProvider(peer.uid)).asData?.value;
    final typing = isBlocked
        ? false
        : (ref
                .watch(
                  peerTypingProvider(
                    (chatId: chat.chatId, peerUid: peer.uid),
                  ),
                )
                .asData
                ?.value ??
            false);
    final unread = isBlocked ? 0 : chat.unreadCountFor(currentUid);
    final isMine = chat.lastMessageSenderId == currentUid;

    return ListTile(
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 7),
      leading: OxmiAvatar(
        name: peer.fullName,
        imageUrl: peer.photoUrl,
        radius: 27,
        showStatus: !isBlocked,
        isOnline: presence?.isOnline ?? false,
      ),
      title: Row(
        children: [
          Expanded(
            child: Row(
              children: [
                Flexible(
                  child: Text(
                    peer.fullName,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      color: AppColors.darkTextPrimary,
                      fontSize: 15.5,
                      fontWeight: unread > 0 ? FontWeight.w700 : FontWeight.w600,
                    ),
                  ),
                ),
                if (isLocked) ...[
                  const SizedBox(width: 6),
                  const Icon(
                    Icons.lock_rounded,
                    size: 14,
                    color: AppColors.softBlue,
                  ),
                ],
                if (isBlocked) ...[
                  const SizedBox(width: 6),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 6,
                      vertical: 1.5,
                    ),
                    decoration: BoxDecoration(
                      color: AppColors.errorRed.withValues(alpha: 0.18),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: const Text(
                      'Blocked',
                      style: TextStyle(
                        color: AppColors.errorRed,
                        fontSize: 10,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(width: 8),
          Text(
            DateFormatter.formatChatListTime(chat.lastMessageAt),
            style: TextStyle(
              color: unread > 0 ? AppColors.softBlue : AppColors.darkTextMuted,
              fontSize: 11.5,
              fontWeight: unread > 0 ? FontWeight.w600 : FontWeight.w400,
            ),
          ),
        ],
      ),
      subtitle: Padding(
        padding: const EdgeInsets.only(top: 3),
        child: Row(
          children: [
            Expanded(
              child: isBlocked
                  ? const Text(
                      'Blocked • tap to manage',
                      style: TextStyle(
                        color: AppColors.errorRed,
                        fontSize: 13,
                        fontStyle: FontStyle.italic,
                      ),
                    )
                  : isLocked
                      ? const Row(
                          children: [
                            Icon(
                              Icons.lock_outline_rounded,
                              size: 13.5,
                              color: AppColors.softBlue,
                            ),
                            SizedBox(width: 5),
                            Text(
                              'Locked chat • tap to unlock',
                              style: TextStyle(
                                color: AppColors.softBlue,
                                fontSize: 13,
                                fontStyle: FontStyle.italic,
                              ),
                            ),
                          ],
                        )
                      : typing
                          ? const TypingIndicator(compact: true)
                          : Text(
                              chat.lastMessage.isEmpty
                                  ? 'New conversation'
                                  : (isMine
                                      ? 'You: ${chat.lastMessage}'
                                      : chat.lastMessage),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                color: unread > 0
                                    ? AppColors.darkTextPrimary
                                    : AppColors.darkTextSecondary,
                                fontWeight: unread > 0
                                    ? FontWeight.w600
                                    : FontWeight.w400,
                                fontSize: 13.5,
                              ),
                            ),
            ),
            if (unread > 0) ...[
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 7,
                  vertical: 2.5,
                ),
                decoration: const BoxDecoration(
                  gradient: AppColors.brandGradient,
                  borderRadius: BorderRadius.all(Radius.circular(12)),
                ),
                child: Text(
                  unread > 99 ? '99+' : '$unread',
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
      onTap: onTap,
      onLongPress: onLongPress,
    );
  }
}
