import 'dart:async';

import 'package:firebase_database/firebase_database.dart';
import 'package:flutter/foundation.dart';

import '../../core/constants/app_constants.dart';
import '../../domain/entities/user_presence.dart';
import '../../domain/repositories/presence_repository.dart';

/// Real-time online/offline presence & ephemeral typing indicator service
/// powered by Firebase Realtime Database `.info/connected` and `onDisconnect()`.
class RtdbPresenceRepository implements PresenceRepository {
  RtdbPresenceRepository({FirebaseDatabase? database})
      : _database = database ?? FirebaseDatabase.instance;

  final FirebaseDatabase _database;
  StreamSubscription<DatabaseEvent>? _connectionSub;
  String? _activeUid;

  @override
  void startTracking(String uid) {
    if (_activeUid == uid && _connectionSub != null) return;
    stopTracking();
    _activeUid = uid;

    final userPresenceRef =
        _database.ref('${AppConstants.rtdbPresencePath}/$uid');
    final connectedRef = _database.ref('.info/connected');

    _connectionSub = connectedRef.onValue.listen(
      (event) async {
        final isConnected = event.snapshot.value == true;
        if (!isConnected) return;

        try {
          // Register server-side disconnect handler BEFORE going online.
          await userPresenceRef.onDisconnect().set({
            'isOnline': false,
            'lastSeen': ServerValue.timestamp,
          });
          await userPresenceRef.set({
            'isOnline': true,
            'lastSeen': ServerValue.timestamp,
          });
        } catch (e) {
          if (kDebugMode) debugPrint('Presence update error: $e');
        }
      },
      onError: (Object e) {
        if (kDebugMode) debugPrint('Presence listener error: $e');
      },
    );
  }

  @override
  Future<void> setOffline(String uid) async {
    try {
      await _database.ref('${AppConstants.rtdbPresencePath}/$uid').set({
        'isOnline': false,
        'lastSeen': ServerValue.timestamp,
      });
    } catch (_) {}
  }

  @override
  Future<void> stopTracking() async {
    await _connectionSub?.cancel();
    _connectionSub = null;
    _activeUid = null;
  }

  @override
  Stream<UserPresence> watchPresence(String uid) {
    return _database
        .ref('${AppConstants.rtdbPresencePath}/$uid')
        .onValue
        .map((event) {
      final value = event.snapshot.value;
      if (value is Map) return UserPresence.fromMap(value);
      return UserPresence.offline;
    }).handleError((_) {});
  }

  @override
  Future<void> setTyping({
    required String chatId,
    required String uid,
    required bool isTyping,
  }) async {
    try {
      final ref = _database.ref('${AppConstants.rtdbTypingPath}/$chatId/$uid');
      if (isTyping) {
        await ref.onDisconnect().remove();
        await ref.set({
          'isTyping': true,
          'updatedAt': ServerValue.timestamp,
        });
      } else {
        await ref.remove();
      }
    } catch (_) {
      // Typing is ephemeral and must never interrupt messaging.
    }
  }

  @override
  Stream<bool> watchPeerTyping({
    required String chatId,
    required String peerUid,
  }) {
    return _database
        .ref('${AppConstants.rtdbTypingPath}/$chatId/$peerUid')
        .onValue
        .map((event) {
      final val = event.snapshot.value;
      if (val is Map) {
        return val['isTyping'] == true;
      }
      return false;
    }).handleError((_) {});
  }
}
