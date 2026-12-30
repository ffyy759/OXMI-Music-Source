import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/utils/date_formatter.dart';
import '../../../core/widgets/empty_state_view.dart';
import '../../../core/widgets/oxmi_avatar.dart';
import '../../../domain/entities/app_notification.dart';
import '../../../domain/entities/app_user.dart';
import '../../providers/app_providers.dart';
import '../../providers/chat_providers.dart';
import '../chats/chat_screen.dart';
import '../profile/profile_screen.dart';

/// Groups any legacy unread message notifications from the same chat into a
/// single display item (new messages already group atomically in Firestore
/// under `msg_active_{chatId}`). Seen notifications stay separate in history.
List<AppNotification> groupUnreadMessageNotifications(
  List<AppNotification> rawItems,
) {
  final result = <AppNotification>[];
  final unreadIndexByChat = <String, int>{};

  for (final item in rawItems) {
    final isUnreadMessage = item.type == AppNotificationType.message &&
        !item.isRead &&
        item.chatId != null &&
        item.chatId!.isNotEmpty;

    if (!isUnreadMessage) {
      result.add(item);
      continue;
    }

    final existingIdx = unreadIndexByChat[item.chatId!];
    if (existingIdx == null) {
      unreadIndexByChat[item.chatId!] = result.length;
      result.add(item);
    } else {
      final existing = result[existingIdx];
      result[existingIdx] = existing.copyWith(
        messageCount: existing.messageCount + item.messageCount,
      );
    }
  }

  return result;
}

class NotificationsScreen extends ConsumerWidget {
  const NotificationsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final currentUid = ref.watch(authUidProvider).asData?.value;
    final notifsAsync = ref.watch(visibleNotificationsProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Notifications'),
        actions: [
          if (currentUid != null)
            TextButton(
              onPressed: () {
                ref
                    .read(notificationRepositoryProvider)
                    .markAllAsRead(currentUid);
              },
              child: const Text(
                'Mark all read',
                style: TextStyle(color: AppColors.softBlue, fontSize: 13),
              ),
            ),
        ],
      ),
      body: notifsAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => EmptyStateView(
          icon: Icons.notifications_off_outlined,
          title: 'Could not load notifications',
          subtitle: err.toString(),
        ),
        data: (rawItems) {
          final items = groupUnreadMessageNotifications(rawItems);
          if (items.isEmpty) {
            return const EmptyStateView(
              icon: Icons.notifications_none_rounded,
              title: 'All caught up',
              subtitle: 'New messages and followers will appear here.',
            );
          }

          return ListView.separated(
            padding: const EdgeInsets.symmetric(vertical: 8),
            itemCount: items.length,
            separatorBuilder: (_, _) => const Divider(
              height: 1,
              indent: 76,
              color: AppColors.darkBorder,
            ),
            itemBuilder: (context, index) {
              final notif = items[index];
              final isMessage = notif.type == AppNotificationType.message;
              final count = notif.messageCount;
              return Container(
                color: notif.isRead
                    ? Colors.transparent
                    : AppColors.primaryPurple.withValues(alpha: 0.08),
                child: ListTile(
                  contentPadding:
                      const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                  leading: Stack(
                    clipBehavior: Clip.none,
                    children: [
                      OxmiAvatar(
                        name: notif.senderName,
                        imageUrl: notif.senderPhotoUrl,
                        radius: 24,
                      ),
                      Positioned(
                        right: -2,
                        bottom: -2,
                        child: Container(
                          width: 20,
                          height: 20,
                          decoration: BoxDecoration(
                            color: isMessage
                                ? AppColors.electricBlue
                                : AppColors.primaryPurple,
                            shape: BoxShape.circle,
                            border: Border.all(
                              color: AppColors.darkBackground,
                              width: 1.8,
                            ),
                          ),
                          child: Icon(
                            isMessage
                                ? Icons.chat_bubble_rounded
                                : Icons.person_add_rounded,
                            size: 10,
                            color: Colors.white,
                          ),
                        ),
                      ),
                    ],
                  ),
                  title: RichText(
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    text: TextSpan(
                      style: const TextStyle(
                        color: AppColors.darkTextPrimary,
                        fontSize: 14,
                        height: 1.35,
                      ),
                      children: [
                        TextSpan(
                          text: '${notif.senderName} ',
                          style: const TextStyle(fontWeight: FontWeight.w700),
                        ),
                        TextSpan(
                          text: isMessage
                              ? (count > 1
                                  ? 'sent $count messages: ${notif.preview}'
                                  : 'sent: ${notif.preview}')
                              : 'started following you',
                          style: TextStyle(
                            color: notif.isRead
                                ? AppColors.darkTextSecondary
                                : AppColors.darkTextPrimary,
                          ),
                        ),
                      ],
                    ),
                  ),
                  subtitle: Padding(
                    padding: const EdgeInsets.only(top: 4),
                    child: Text(
                      DateFormatter.formatRelative(notif.createdAt),
                      style: const TextStyle(
                        color: AppColors.darkTextMuted,
                        fontSize: 12,
                      ),
                    ),
                  ),
                  trailing: !notif.isRead
                      ? (isMessage && count > 1
                          ? Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 8,
                                vertical: 3,
                              ),
                              decoration: const BoxDecoration(
                                gradient: AppColors.brandGradient,
                                borderRadius:
                                    BorderRadius.all(Radius.circular(12)),
                              ),
                              child: Text(
                                count > 99 ? '99+' : '$count',
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 11,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            )
                          : Container(
                              width: 8,
                              height: 8,
                              decoration: const BoxDecoration(
                                color: AppColors.softBlue,
                                shape: BoxShape.circle,
                              ),
                            ))
                      : null,
                  onTap: () async {
                    if (currentUid != null && !notif.isRead) {
                      if (isMessage &&
                          notif.chatId != null &&
                          notif.chatId!.isNotEmpty) {
                        ref
                            .read(notificationRepositoryProvider)
                            .markChatNotificationRead(currentUid, notif.chatId!);
                      } else {
                        ref
                            .read(notificationRepositoryProvider)
                            .markAsRead(currentUid, notif.id);
                      }
                    }
                    if (isMessage &&
                        notif.chatId != null &&
                        notif.chatId!.isNotEmpty) {
                      final peer = await ref
                              .read(userRepositoryProvider)
                              .getUser(notif.senderId) ??
                          AppUser(
                            uid: notif.senderId,
                            fullName: notif.senderName,
                            username: notif.senderUsername,
                            photoUrl: notif.senderPhotoUrl,
                          );
                      if (!context.mounted) return;
                      Navigator.of(context).push(
                        MaterialPageRoute<void>(
                          builder: (_) => ChatScreen(
                            chatId: notif.chatId!,
                            peerUser: peer,
                          ),
                        ),
                      );
                    } else {
                      Navigator.of(context).push(
                        MaterialPageRoute<void>(
                          builder: (_) => ProfileScreen(uid: notif.senderId),
                        ),
                      );
                    }
                  },
                ),
              );
            },
          );
        },
      ),
    );
  }
}
