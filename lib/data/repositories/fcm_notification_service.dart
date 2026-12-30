import 'dart:async';
import 'dart:convert';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';

import '../../core/constants/app_constants.dart';
import '../../domain/entities/app_notification.dart';
import '../../domain/repositories/notification_repository.dart';

/// Top-level background message handler required by Firebase Messaging.
@pragma('vm:entry-point')
Future<void> oxmiBackgroundMessageHandler(RemoteMessage message) async {
  // System tray notification + launcher icon badge count are applied directly
  // by the OS from FCM's `android.notification.notificationCount` and
  // `apns.payload.aps.badge` fields even when the app is completely closed.
  if (kDebugMode) {
    debugPrint('OXMI background FCM message: ${message.messageId}');
  }
}

class FcmNotificationService implements NotificationRepository {
  FcmNotificationService({
    FirebaseMessaging? messaging,
    FirebaseFirestore? firestore,
    FlutterLocalNotificationsPlugin? localNotifications,
  })  : _messaging = messaging ?? FirebaseMessaging.instance,
        _firestore = firestore ?? FirebaseFirestore.instance,
        _localNotifications =
            localNotifications ?? FlutterLocalNotificationsPlugin();

  static const MethodChannel _badgeChannel =
      MethodChannel('com.oxmi.oxmi_chat/badge');

  final FirebaseMessaging _messaging;
  final FirebaseFirestore _firestore;
  final FlutterLocalNotificationsPlugin _localNotifications;

  final Set<String> _shownMessageIds = <String>{};
  final Set<String> _purgedExpiredNotifIds = <String>{};
  Set<String> _suppressedChatIds = <String>{};
  Set<String> _suppressedUserIds = <String>{};
  StreamSubscription<RemoteMessage>? _foregroundSub;
  StreamSubscription<RemoteMessage>? _openedSub;
  StreamSubscription<String>? _tokenRefreshSub;
  String? _activeChatId;
  bool _initialized = false;
  int _lastSyncedBadge = -1;

  static const AndroidNotificationChannel _messageChannel =
      AndroidNotificationChannel(
    AppConstants.messageChannelId,
    AppConstants.messageChannelName,
    description: AppConstants.messageChannelDesc,
    importance: Importance.high,
    playSound: true,
    enableVibration: true,
    showBadge: true,
  );

  @override
  Future<void> initialize({
    required void Function(String chatId, String peerUid) onOpenChat,
  }) async {
    if (_initialized) return;
    _initialized = true;

    try {
      // Request Android 13+ / iOS notification & badge permissions cleanly.
      await _messaging.requestPermission(
        alert: true,
        badge: true,
        sound: true,
      );

      await _messaging.setForegroundNotificationPresentationOptions(
        alert: false,
        badge: true,
        sound: false,
      );

      // Initialize local notifications plugin for crisp foreground banners.
      const initSettings = InitializationSettings(
        android: AndroidInitializationSettings('@drawable/ic_stat_oxmi'),
      );

      await _localNotifications.initialize(
        settings: initSettings,
        onDidReceiveNotificationResponse: (response) {
          _handlePayload(response.payload, onOpenChat);
        },
      );

      await _localNotifications
          .resolvePlatformSpecificImplementation<
              AndroidFlutterLocalNotificationsPlugin>()
          ?.createNotificationChannel(_messageChannel);

      // Foreground FCM message display with dedupe, active-chat suppression,
      // and numeric app icon badge count.
      _foregroundSub =
          FirebaseMessaging.onMessage.listen((RemoteMessage message) {
        final data = message.data;
        final chatId = data['chatId'] as String?;
        final senderId = data['senderId'] as String?;
        final msgId = (data['messageId'] as String?) ?? message.messageId;
        final unreadCount = int.tryParse(data['unreadCount'] ?? '') ?? 1;
        final myUid = FirebaseAuth.instance.currentUser?.uid;

        // Never notify the sender, active chat, hidden/blocked users, or duplicates.
        if (senderId != null && senderId == myUid) return;
        if (chatId != null && chatId == _activeChatId) return;
        if (chatId != null && _suppressedChatIds.contains(chatId)) return;
        if (senderId != null && _suppressedUserIds.contains(senderId)) return;
        if (msgId != null && !_shownMessageIds.add(msgId)) return;
        if (_shownMessageIds.length > 200) _shownMessageIds.clear();

        final title =
            message.notification?.title ?? data['senderName'] ?? 'OXMI CHAT';
        final body = message.notification?.body ?? data['preview'] ?? '';

        _localNotifications.show(
          id: (chatId ?? title).hashCode,
          title: title,
          body: body,
          notificationDetails: NotificationDetails(
            android: AndroidNotificationDetails(
              AppConstants.messageChannelId,
              AppConstants.messageChannelName,
              channelDescription: AppConstants.messageChannelDesc,
              importance: Importance.high,
              priority: Priority.high,
              icon: '@drawable/ic_stat_oxmi',
              channelShowBadge: true,
              number: unreadCount > 0 ? unreadCount : 1,
            ),
            iOS: DarwinNotificationDetails(
              badgeNumber: unreadCount > 0 ? unreadCount : 1,
            ),
          ),
          payload: jsonEncode({
            'chatId': chatId ?? '',
            'senderId': senderId ?? '',
          }),
        );

        syncAppBadge(unreadCount);
      });

      // Handle tapping notification when app is in background.
      _openedSub =
          FirebaseMessaging.onMessageOpenedApp.listen((RemoteMessage message) {
        final chatId = message.data['chatId'] as String?;
        final senderId = message.data['senderId'] as String?;
        if (chatId != null &&
            chatId.isNotEmpty &&
            senderId != null &&
            senderId.isNotEmpty) {
          onOpenChat(chatId, senderId);
        }
      });

      // Handle cold-start notification tap.
      final initialMessage = await _messaging.getInitialMessage();
      if (initialMessage != null) {
        final chatId = initialMessage.data['chatId'] as String?;
        final senderId = initialMessage.data['senderId'] as String?;
        if (chatId != null &&
            chatId.isNotEmpty &&
            senderId != null &&
            senderId.isNotEmpty) {
          // Delay briefly so navigation shell finishes mounting.
          Future.delayed(const Duration(milliseconds: 500), () {
            onOpenChat(chatId, senderId);
          });
        }
      }
    } catch (e) {
      if (kDebugMode) debugPrint('Notification init warning: $e');
    }
  }

  void _handlePayload(
    String? payload,
    void Function(String chatId, String peerUid) onOpenChat,
  ) {
    if (payload == null || payload.isEmpty) return;
    try {
      final decoded = jsonDecode(payload) as Map<String, dynamic>;
      final chatId = decoded['chatId'] as String? ?? '';
      final senderId = decoded['senderId'] as String? ?? '';
      if (chatId.isNotEmpty && senderId.isNotEmpty) {
        onOpenChat(chatId, senderId);
      }
    } catch (_) {}
  }

  @override
  void setActiveChatId(String? chatId) {
    _activeChatId = chatId;
  }

  @override
  void setSuppressedTargets({
    required Set<String> chatIds,
    required Set<String> userIds,
  }) {
    _suppressedChatIds = Set<String>.from(chatIds);
    _suppressedUserIds = Set<String>.from(userIds);
  }

  @override
  Future<void> syncAppBadge(int count) async {
    final safeCount = count < 0 ? 0 : count;
    if (safeCount == _lastSyncedBadge) return;
    _lastSyncedBadge = safeCount;

    try {
      await _badgeChannel.invokeMethod<void>('setBadgeCount', {
        'count': safeCount,
      });
    } catch (_) {
      // Safe no-op on platforms/tests without native channel handler.
    }

    if (safeCount == 0) {
      try {
        await _localNotifications.cancelAll();
      } catch (_) {}
    }
  }

  @override
  Future<void> clearChatTrayNotification(String chatId) async {
    try {
      await _localNotifications.cancel(id: chatId.hashCode);
    } catch (_) {}
  }

  @override
  Future<void> syncDeviceToken(String uid) async {
    try {
      // Standard FCM registration tokens are retained for firebase-admin multicast delivery.
      // ignore: deprecated_member_use
      final token = await _messaging.getToken();
      if (token != null && token.isNotEmpty) {
        await _saveToken(uid, token);
      }

      await _tokenRefreshSub?.cancel();
      // ignore: deprecated_member_use
      _tokenRefreshSub = _messaging.onTokenRefresh.listen((newToken) {
        _saveToken(uid, newToken);
      });
    } catch (e) {
      if (kDebugMode) debugPrint('FCM token sync warning: $e');
    }
  }

  Future<void> _saveToken(String uid, String token) async {
    final tokenDoc = _firestore
        .collection(AppConstants.usersCollection)
        .doc(uid)
        .collection(AppConstants.privateSubcollection)
        .doc('tokens');

    await tokenDoc.set(
      {
        'tokens': FieldValue.arrayUnion([token]),
        'updatedAt': FieldValue.serverTimestamp(),
      },
      SetOptions(merge: true),
    );
  }

  @override
  Future<void> removeDeviceToken(String uid) async {
    try {
      // ignore: deprecated_member_use
      final token = await _messaging.getToken();
      await _tokenRefreshSub?.cancel();
      _tokenRefreshSub = null;
      await syncAppBadge(0);
      if (token == null || token.isEmpty) return;

      final tokenDoc = _firestore
          .collection(AppConstants.usersCollection)
          .doc(uid)
          .collection(AppConstants.privateSubcollection)
          .doc('tokens');

      await tokenDoc.set(
        {
          'tokens': FieldValue.arrayRemove([token]),
          'updatedAt': FieldValue.serverTimestamp(),
        },
        SetOptions(merge: true),
      );
    } catch (_) {}
  }

  @override
  Stream<List<AppNotification>> watchNotifications(String uid) {
    return _firestore
        .collection(AppConstants.notificationsCollection)
        .doc(uid)
        .collection(AppConstants.itemsSubcollection)
        .orderBy('createdAt', descending: true)
        .limit(AppConstants.notificationsLimit)
        .snapshots()
        .map((snap) {
      final cutoff = AppConstants.retentionCutoff();
      final visible = <AppNotification>[];
      final expiredRefs = <DocumentReference<Map<String, dynamic>>>[];

      for (final doc in snap.docs) {
        final notif = AppNotification.fromMap(doc.id, doc.data());
        final isExpired = notif.createdAt != null &&
            !notif.createdAt!.isAfter(cutoff);
        if (isExpired) {
          if (_purgedExpiredNotifIds.add(doc.id)) {
            if (_purgedExpiredNotifIds.length > 300) {
              _purgedExpiredNotifIds.clear();
              _purgedExpiredNotifIds.add(doc.id);
            }
            expiredRefs.add(doc.reference);
          }
        } else {
          visible.add(notif);
        }
      }

      if (expiredRefs.isNotEmpty) {
        final batch = _firestore.batch();
        for (final ref in expiredRefs) {
          batch.delete(ref);
        }
        batch.commit().catchError((_) {});
      }

      return visible;
    });
  }

  @override
  Stream<int> watchUnreadCount(String uid) {
    final cutoff = AppConstants.retentionCutoff();
    return _firestore
        .collection(AppConstants.notificationsCollection)
        .doc(uid)
        .collection(AppConstants.itemsSubcollection)
        .where('isRead', isEqualTo: false)
        .snapshots()
        .map((snap) {
          final groupedChatIds = <String>{};
          var count = 0;
          for (final doc in snap.docs) {
            final n = AppNotification.fromMap(doc.id, doc.data());
            if (n.createdAt != null && !n.createdAt!.isAfter(cutoff)) continue;
            if (n.type == AppNotificationType.message &&
                n.chatId != null &&
                n.chatId!.isNotEmpty) {
              if (groupedChatIds.add(n.chatId!)) {
                count += 1;
              }
            } else {
              count += 1;
            }
          }
          return count;
        });
  }

  CollectionReference<Map<String, dynamic>> _itemsCol(String uid) => _firestore
      .collection(AppConstants.notificationsCollection)
      .doc(uid)
      .collection(AppConstants.itemsSubcollection);

  @override
  Future<void> markAsRead(String uid, String notificationId) async {
    try {
      final col = _itemsCol(uid);
      final docRef = col.doc(notificationId);

      // For active grouped message notifications, archive to a read history doc
      // and delete the active doc so the next incoming message starts a fresh item.
      if (notificationId.startsWith('msg_active_')) {
        final snap = await docRef.get();
        if (!snap.exists || snap.data() == null) return;
        final data = Map<String, dynamic>.from(snap.data()!);
        final chatId = (data['chatId'] as String?) ??
            notificationId.replaceFirst('msg_active_', '');
        data['isRead'] = true;

        final batch = _firestore.batch();
        batch.set(
          col.doc('msg_read_${chatId}_${DateTime.now().millisecondsSinceEpoch}'),
          data,
        );
        batch.delete(docRef);
        await batch.commit();
        return;
      }

      await docRef.update({'isRead': true});
    } catch (_) {}
  }

  @override
  Future<void> markChatNotificationRead(String uid, String chatId) async {
    await markAsRead(uid, AppConstants.activeMessageNotifId(chatId));
  }

  @override
  Future<void> markAllAsRead(String uid) async {
    try {
      final col = _itemsCol(uid);
      final unread = await col.where('isRead', isEqualTo: false).limit(50).get();
      if (unread.docs.isEmpty) return;

      final nowMs = DateTime.now().millisecondsSinceEpoch;
      final batch = _firestore.batch();
      var idx = 0;
      for (final doc in unread.docs) {
        if (doc.id.startsWith('msg_active_')) {
          final data = Map<String, dynamic>.from(doc.data());
          final chatId = (data['chatId'] as String?) ??
              doc.id.replaceFirst('msg_active_', '');
          data['isRead'] = true;
          batch.set(col.doc('msg_read_${chatId}_${nowMs}_${idx++}'), data);
          batch.delete(doc.reference);
        } else {
          batch.update(doc.reference, {'isRead': true});
        }
      }
      await batch.commit();
    } catch (_) {}
  }

  void dispose() {
    _foregroundSub?.cancel();
    _openedSub?.cancel();
    _tokenRefreshSub?.cancel();
  }
}
