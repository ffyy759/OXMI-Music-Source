import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/empty_state_view.dart';
import '../../../core/widgets/oxmi_avatar.dart';
import '../../../domain/entities/app_user.dart';
import '../../../domain/entities/chat_privacy_settings.dart';
import '../../providers/app_providers.dart';
import '../../providers/chat_providers.dart';
import 'profile_screen.dart';

/// Displays a user's Followers and Following lists in tabs.
/// Hidden profiles are strictly filtered out on the current user's phone.
class ConnectionsScreen extends ConsumerStatefulWidget {
  const ConnectionsScreen({
    super.key,
    required this.uid,
    this.initialTab = 0,
  });

  final String uid;
  final int initialTab;

  @override
  ConsumerState<ConnectionsScreen> createState() => _ConnectionsScreenState();
}

class _ConnectionsScreenState extends ConsumerState<ConnectionsScreen>
    with SingleTickerProviderStateMixin {
  late final TabController _tabController;
  late Future<List<AppUser>> _followersFuture;
  late Future<List<AppUser>> _followingFuture;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(
      length: 2,
      vsync: this,
      initialIndex: widget.initialTab,
    );
    final social = ref.read(socialRepositoryProvider);
    _followersFuture = social.getFollowers(widget.uid);
    _followingFuture = social.getFollowing(widget.uid);
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Connections'),
        bottom: TabBar(
          controller: _tabController,
          indicatorColor: AppColors.softBlue,
          labelColor: AppColors.softBlue,
          unselectedLabelColor: AppColors.darkTextMuted,
          tabs: const [
            Tab(text: 'Followers'),
            Tab(text: 'Following'),
          ],
        ),
      ),
      body: TabBarView(
        controller: _tabController,
        children: [
          _UserRelationList(
            future: _followersFuture,
            emptyTitle: 'No followers yet',
            emptySubtitle: 'People who follow this account will appear here.',
          ),
          _UserRelationList(
            future: _followingFuture,
            emptyTitle: 'Not following anyone yet',
            emptySubtitle: 'Accounts followed by this user will appear here.',
          ),
        ],
      ),
    );
  }
}

class _UserRelationList extends ConsumerWidget {
  const _UserRelationList({
    required this.future,
    required this.emptyTitle,
    required this.emptySubtitle,
  });

  final Future<List<AppUser>> future;
  final String emptyTitle;
  final String emptySubtitle;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final currentUid = ref.watch(authUidProvider).asData?.value ?? '';
    final privacy = ref.watch(chatPrivacySettingsProvider).asData?.value ??
        ChatPrivacySettings.empty;

    return FutureBuilder<List<AppUser>>(
      future: future,
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return const Center(child: CircularProgressIndicator());
        }
        if (snapshot.hasError) {
          return EmptyStateView(
            icon: Icons.error_outline_rounded,
            title: 'Could not load list',
            subtitle: snapshot.error.toString(),
          );
        }
        final users = (snapshot.data ?? const [])
            .where((u) => !privacy.isUserHidden(u.uid, currentUid: currentUid))
            .toList();
        if (users.isEmpty) {
          return EmptyStateView(
            icon: Icons.group_outlined,
            title: emptyTitle,
            subtitle: emptySubtitle,
          );
        }

        return ListView.separated(
          padding: const EdgeInsets.symmetric(vertical: 10),
          itemCount: users.length,
          separatorBuilder: (_, _) => const Divider(
            height: 1,
            indent: 76,
            color: AppColors.darkBorder,
          ),
          itemBuilder: (_, index) {
            final user = users[index];
            final presence =
                ref.watch(userPresenceProvider(user.uid)).asData?.value;
            return ListTile(
              contentPadding:
                  const EdgeInsets.symmetric(horizontal: 18, vertical: 6),
              leading: OxmiAvatar(
                name: user.fullName,
                imageUrl: user.photoUrl,
                radius: 24,
                showStatus: true,
                isOnline: presence?.isOnline ?? false,
              ),
              title: Text(
                user.fullName,
                style: const TextStyle(
                  color: AppColors.darkTextPrimary,
                  fontWeight: FontWeight.w600,
                ),
              ),
              subtitle: Text(
                '@${user.username}',
                style: const TextStyle(color: AppColors.darkTextSecondary),
              ),
              trailing: const Icon(
                Icons.chevron_right_rounded,
                color: AppColors.darkTextMuted,
              ),
              onTap: () {
                Navigator.of(context).push(
                  MaterialPageRoute<void>(
                    builder: (_) => ProfileScreen(uid: user.uid),
                  ),
                );
              },
            );
          },
        );
      },
    );
  }
}
