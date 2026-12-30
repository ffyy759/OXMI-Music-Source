import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../domain/entities/app_user.dart';
import '../../../features/music/presentation/music_home_screen.dart';
import '../../../features/music/widgets/music_mini_player.dart';
import '../../providers/app_providers.dart';
import '../../providers/chat_providers.dart';
import '../chats/chat_screen.dart';
import '../chats/chats_list_screen.dart';
import '../home/home_screen.dart';
import '../profile/profile_screen.dart';

/// Main authenticated shell with 4-tab bottom navigation:
/// Home | Chats | Music | Profile
/// Notifications moved to the TOP-RIGHT of Home (bell with badge);
/// the Music icon takes the old Notifications slot in the bottom bar.
/// Also manages real-time presence lifecycle and FCM token/tap handling.
class MainShell extends ConsumerStatefulWidget {
  const MainShell({super.key, required this.uid});

  final String uid;

  @override
  ConsumerState<MainShell> createState() => _MainShellState();
}

class _MainShellState extends ConsumerState<MainShell>
    with WidgetsBindingObserver {
  int _selectedIndex = 0;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _initRealtimeServices();
  }

  Future<void> _initRealtimeServices() async {
    ref.read(presenceRepositoryProvider).startTracking(widget.uid);

    final notifRepo = ref.read(notificationRepositoryProvider);
    await notifRepo.initialize(
      onOpenChat: (chatId, peerUid) async {
        final peer =
            await ref.read(userRepositoryProvider).getUser(peerUid) ??
            AppUser(uid: peerUid, fullName: 'OXMI User', username: 'user');
        rootNavigatorKey.currentState?.push(
          MaterialPageRoute<void>(
            builder: (_) => ChatScreen(chatId: chatId, peerUser: peer),
          ),
        );
      },
    );
    await notifRepo.syncDeviceToken(widget.uid);
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    final presence = ref.read(presenceRepositoryProvider);
    final unread = ref.read(totalUnreadChatsProvider);
    ref.read(notificationRepositoryProvider).syncAppBadge(unread);
    if (state == AppLifecycleState.resumed) {
      presence.startTracking(widget.uid);
    } else if (state == AppLifecycleState.paused ||
        state == AppLifecycleState.detached) {
      presence.setOffline(widget.uid);
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  Widget _badgeIcon({required IconData icon, required int count}) {
    if (count <= 0) return Icon(icon);
    return Badge(
      backgroundColor: AppColors.primaryPurple,
      label: Text(
        count > 99 ? '99+' : '$count',
        style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700),
      ),
      child: Icon(icon),
    );
  }

  @override
  Widget build(BuildContext context) {
    final unreadChats = ref.watch(totalUnreadChatsProvider);

    // Keep launcher app icon badge count synced like Instagram without side-effects in build.
    ref.listen<int>(totalUnreadChatsProvider, (_, next) {
      ref.read(notificationRepositoryProvider).syncAppBadge(next);
    });

    // Suppress foreground notifications from hidden or blocked users/chats.
    ref.listen(chatPrivacySettingsProvider, (_, next) {
      final privacy = next.asData?.value;
      if (privacy == null) return;
      final suppressedUsers = <String>{
        ...privacy.allHiddenUserIds(widget.uid),
        ...privacy.blockedUserIds,
      };
      ref
          .read(notificationRepositoryProvider)
          .setSuppressedTargets(
            chatIds: privacy.hiddenChats.keys.toSet(),
            userIds: suppressedUsers,
          );
    });

    final pages = [
      HomeScreen(
        onNavigateToChats: () => setState(() => _selectedIndex = 1),
        onNavigateToMusic: () => setState(() => _selectedIndex = 2),
      ),
      const ChatsListScreen(),
      const MusicHomeScreen(),
      ProfileScreen(uid: widget.uid),
    ];

    return Scaffold(
      body: Column(
        children: [
          Expanded(
            child: IndexedStack(index: _selectedIndex, children: pages),
          ),
          // Meld-style mini player above the bottom bar.
          const MusicMiniPlayer(),
        ],
      ),
      bottomNavigationBar: Container(
        decoration: const BoxDecoration(
          border: Border(
            top: BorderSide(color: AppColors.darkBorder, width: 0.7),
          ),
        ),
        child: NavigationBar(
          selectedIndex: _selectedIndex,
          onDestinationSelected: (index) =>
              setState(() => _selectedIndex = index),
          destinations: [
            const NavigationDestination(
              icon: Icon(Icons.home_outlined),
              selectedIcon: Icon(Icons.home_rounded),
              label: 'Home',
            ),
            NavigationDestination(
              icon: _badgeIcon(
                icon: Icons.chat_bubble_outline_rounded,
                count: unreadChats,
              ),
              selectedIcon: _badgeIcon(
                icon: Icons.chat_bubble_rounded,
                count: unreadChats,
              ),
              label: 'Chats',
            ),
            const NavigationDestination(
              icon: Icon(Icons.music_note_outlined),
              selectedIcon: Icon(Icons.music_note_rounded),
              label: 'Music',
            ),
            const NavigationDestination(
              icon: Icon(Icons.person_outline_rounded),
              selectedIcon: Icon(Icons.person_rounded),
              label: 'Profile',
            ),
          ],
        ),
      ),
    );
  }
}
