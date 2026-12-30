import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/empty_state_view.dart';
import '../../../core/widgets/online_badge.dart';
import '../../../core/widgets/oxmi_avatar.dart';
import '../../../domain/entities/chat_privacy_settings.dart';
import '../../providers/app_providers.dart';
import '../../providers/chat_providers.dart';
import '../../providers/social_providers.dart';
import '../profile/profile_screen.dart';

/// Debounced real-time user search by username or full name.
/// Hidden profiles never appear in search results.
/// Typing a hidden profile's exact secret password opens that profile directly
/// (with no unhide option); clearing immediately so pressing Back hides it again.
class SearchUsersScreen extends ConsumerStatefulWidget {
  const SearchUsersScreen({super.key});

  @override
  ConsumerState<SearchUsersScreen> createState() => _SearchUsersScreenState();
}

class _SearchUsersScreenState extends ConsumerState<SearchUsersScreen> {
  final _searchController = TextEditingController();
  Timer? _debounce;
  String _query = '';
  bool _openingHidden = false;

  @override
  void dispose() {
    _debounce?.cancel();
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
    _debounce?.cancel();
    final targetUid = matchedUserIds.first;

    // Clear the search input immediately so the profile stays hidden as soon as
    // the user presses Back.
    _searchController.clear();
    if (mounted) {
      setState(() => _query = '');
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

  void _onChanged(String value) {
    final trimmed = value.trim();
    final currentUid = ref.read(authUidProvider).asData?.value ?? '';
    final privacy = ref.read(chatPrivacySettingsProvider).asData?.value ??
        ChatPrivacySettings.empty;

    if (trimmed.length >= 4 &&
        privacy
            .matchingHiddenUserIds(trimmed, currentUid: currentUid)
            .isNotEmpty) {
      _checkAndOpenHiddenProfile(trimmed);
      return;
    }

    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 280), () {
      if (mounted) setState(() => _query = trimmed);
    });
  }

  @override
  Widget build(BuildContext context) {
    final resultsAsync = ref.watch(searchUsersProvider(_query));

    return Scaffold(
      appBar: AppBar(
        titleSpacing: 0,
        title: Padding(
          padding: const EdgeInsets.only(right: 16),
          child: TextField(
            controller: _searchController,
            autofocus: true,
            onChanged: _onChanged,
            onSubmitted: _checkAndOpenHiddenProfile,
            textInputAction: TextInputAction.search,
            style: const TextStyle(color: AppColors.darkTextPrimary),
            decoration: InputDecoration(
              hintText: 'Search @username or name...',
              prefixIcon: const Icon(Icons.search_rounded, size: 20),
              suffixIcon: _searchController.text.isNotEmpty
                  ? IconButton(
                      onPressed: () {
                        _searchController.clear();
                        setState(() => _query = '');
                      },
                      icon: const Icon(Icons.close_rounded, size: 18),
                    )
                  : null,
              contentPadding:
                  const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            ),
          ),
        ),
      ),
      body: resultsAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => EmptyStateView(
          icon: Icons.error_outline_rounded,
          title: 'Search unavailable',
          subtitle: err.toString(),
        ),
        data: (users) {
          if (users.isEmpty) {
            return EmptyStateView(
              icon: Icons.person_search_rounded,
              title: _query.isEmpty ? 'No users yet' : 'No matching users',
              subtitle: _query.isEmpty
                  ? 'Invite your friends to create an OXMI CHAT account.'
                  : 'Try another name or username.',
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
              final online = presence?.isOnline ?? false;

              return ListTile(
                contentPadding: const EdgeInsets.symmetric(
                  horizontal: 18,
                  vertical: 6,
                ),
                leading: OxmiAvatar(
                  name: user.fullName,
                  imageUrl: user.photoUrl,
                  radius: 25,
                  showStatus: true,
                  isOnline: online,
                ),
                title: Text(
                  user.fullName,
                  style: const TextStyle(
                    color: AppColors.darkTextPrimary,
                    fontWeight: FontWeight.w600,
                    fontSize: 15.5,
                  ),
                ),
                subtitle: Padding(
                  padding: const EdgeInsets.only(top: 2),
                  child: Row(
                    children: [
                      Flexible(
                        child: Text(
                          '@${user.username}',
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            color: AppColors.darkTextSecondary,
                            fontSize: 13,
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      OnlineStatusPill(isOnline: online),
                    ],
                  ),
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
      ),
    );
  }
}
