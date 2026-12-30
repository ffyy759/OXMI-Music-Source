import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/errors/app_exception.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/empty_state_view.dart';
import '../../../core/widgets/oxmi_avatar.dart';
import '../../../domain/entities/app_user.dart';
import '../../../domain/entities/chat_privacy_settings.dart';
import '../../providers/app_providers.dart';
import '../../providers/chat_providers.dart';
import 'profile_screen.dart';

/// Displays users blocked by the current user (excluding hidden profiles so
/// hidden accounts stay completely invisible everywhere except via their secret password).
class BlockedUsersScreen extends ConsumerStatefulWidget {
  const BlockedUsersScreen({super.key});

  @override
  ConsumerState<BlockedUsersScreen> createState() => _BlockedUsersScreenState();
}

class _BlockedUsersScreenState extends ConsumerState<BlockedUsersScreen> {
  final Set<String> _unblockingIds = {};

  Future<void> _unblock(String currentUid, AppUser user) async {
    if (_unblockingIds.contains(user.uid)) return;
    setState(() => _unblockingIds.add(user.uid));
    try {
      await ref.read(chatPrivacyRepositoryProvider).unblockUser(
            uid: currentUid,
            targetUid: user.uid,
          );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${user.fullName} has been unblocked')),
        );
      }
    } on AppException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(e.message), backgroundColor: AppColors.errorRed),
        );
      }
    } finally {
      if (mounted) setState(() => _unblockingIds.remove(user.uid));
    }
  }

  @override
  Widget build(BuildContext context) {
    final currentUid = ref.watch(authUidProvider).asData?.value ?? '';
    final privacy = ref.watch(chatPrivacySettingsProvider).asData?.value ??
        ChatPrivacySettings.empty;

    final visibleBlockedIds = privacy.blockedUserIds
        .where((id) => !privacy.isUserHidden(id, currentUid: currentUid))
        .toList()
      ..sort();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Blocked Users'),
      ),
      body: visibleBlockedIds.isEmpty
          ? const EmptyStateView(
              icon: Icons.block_rounded,
              title: 'No blocked users',
              subtitle:
                  'Users you block will appear here so you can unblock them anytime.',
            )
          : ListView.separated(
              padding: const EdgeInsets.symmetric(vertical: 10),
              itemCount: visibleBlockedIds.length,
              separatorBuilder: (_, _) => const Divider(
                height: 1,
                indent: 76,
                color: AppColors.darkBorder,
              ),
              itemBuilder: (_, index) {
                final uid = visibleBlockedIds[index];
                final userFuture =
                    ref.watch(userRepositoryProvider).getUser(uid);
                final isBusy = _unblockingIds.contains(uid);

                return FutureBuilder<AppUser?>(
                  future: userFuture,
                  builder: (context, snapshot) {
                    final user = snapshot.data ??
                        AppUser(
                          uid: uid,
                          fullName: 'OXMI User',
                          username: 'user',
                        );

                    return ListTile(
                      contentPadding: const EdgeInsets.symmetric(
                        horizontal: 18,
                        vertical: 6,
                      ),
                      leading: OxmiAvatar(
                        name: user.fullName,
                        imageUrl: user.photoUrl,
                        radius: 24,
                      ),
                      title: Text(
                        user.fullName,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          color: AppColors.darkTextPrimary,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      subtitle: Text(
                        '@${user.username}',
                        style: const TextStyle(
                          color: AppColors.darkTextSecondary,
                          fontSize: 13,
                        ),
                      ),
                      trailing: OutlinedButton(
                        onPressed:
                            isBusy ? null : () => _unblock(currentUid, user),
                        style: OutlinedButton.styleFrom(
                          foregroundColor: AppColors.softBlue,
                          side: const BorderSide(color: AppColors.darkBorder),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                          padding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 8,
                          ),
                        ),
                        child: isBusy
                            ? const SizedBox(
                                width: 14,
                                height: 14,
                                child: CircularProgressIndicator(strokeWidth: 2),
                              )
                            : const Text(
                                'Unblock',
                                style: TextStyle(fontWeight: FontWeight.w600),
                              ),
                      ),
                      onTap: () {
                        Navigator.of(context).push(
                          MaterialPageRoute<void>(
                            builder: (_) => ProfileScreen(uid: uid),
                          ),
                        );
                      },
                    );
                  },
                );
              },
            ),
    );
  }
}
