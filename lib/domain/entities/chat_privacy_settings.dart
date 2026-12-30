import 'package:equatable/equatable.dart';

import '../../core/utils/chat_id_helper.dart';
import '../../core/utils/pin_hash_helper.dart';

/// Private per-user privacy configuration stored at
/// `users/{uid}/private/chat_settings`.
///
/// Only the owner can read or write this document; other users
/// never know whether their profile/chat is locked, hidden, or blocked.
class ChatPrivacySettings extends Equatable {
  const ChatPrivacySettings({
    this.lockedChats = const {},
    this.hiddenChats = const {},
    this.hiddenUsers = const {},
    this.blockedUsers = const {},
  });

  /// Map of `chatId -> saltedSha256Hash` for locked conversations.
  final Map<String, String> lockedChats;

  /// Map of `chatId -> saltedSha256Hash` for hidden conversations.
  final Map<String, String> hiddenChats;

  /// Map of `peerUid -> saltedSha256Hash` for hidden profiles.
  final Map<String, String> hiddenUsers;

  /// Map of `peerUid -> true` for users blocked by the current user.
  final Map<String, bool> blockedUsers;

  static const ChatPrivacySettings empty = ChatPrivacySettings();

  bool isLocked(String chatId) => lockedChats.containsKey(chatId);
  bool isHidden(String chatId) => hiddenChats.containsKey(chatId);
  bool isBlocked(String targetUid) => blockedUsers[targetUid] == true;

  Set<String> get blockedUserIds => blockedUsers.entries
      .where((e) => e.value)
      .map((e) => e.key)
      .toSet();

  /// Returns true if [targetUid] is hidden directly or via a legacy hidden chatId.
  bool isUserHidden(String targetUid, {String? currentUid}) {
    if (targetUid.isEmpty) return false;
    if (hiddenUsers.containsKey(targetUid)) return true;
    if (currentUid != null && currentUid.isNotEmpty && currentUid != targetUid) {
      final chatId = ChatIdHelper.create(currentUid, targetUid);
      if (hiddenChats.containsKey(chatId)) return true;
    }
    return false;
  }

  /// Returns true if either [chatId] or [peerUid] is hidden for [currentUid].
  bool isChatOrPeerHidden(
    String chatId,
    String peerUid, {
    String? currentUid,
  }) {
    return isHidden(chatId) || isUserHidden(peerUid, currentUid: currentUid);
  }

  /// Extracts the peer UID from a deterministic `chatId` relative to [currentUid].
  static String? extractPeerUidFromChatId(String chatId, String currentUid) {
    if (chatId.isEmpty || currentUid.isEmpty) return null;
    final prefix = '${currentUid}_';
    if (chatId.startsWith(prefix)) {
      final peer = chatId.substring(prefix.length);
      return peer.isNotEmpty && peer != currentUid ? peer : null;
    }
    final suffix = '_$currentUid';
    if (chatId.endsWith(suffix)) {
      final peer = chatId.substring(0, chatId.length - suffix.length);
      return peer.isNotEmpty && peer != currentUid ? peer : null;
    }
    return null;
  }

  /// Returns every peer UID hidden by [currentUid] (both explicit and legacy chat-based).
  Set<String> allHiddenUserIds(String currentUid) {
    final ids = <String>{...hiddenUsers.keys};
    if (currentUid.isNotEmpty) {
      for (final chatId in hiddenChats.keys) {
        final peerUid = extractPeerUidFromChatId(chatId, currentUid);
        if (peerUid != null) ids.add(peerUid);
      }
    }
    return ids;
  }

  bool verifyLockPassword(String chatId, String password) {
    final hash = lockedChats[chatId];
    if (hash == null || hash.isEmpty) return false;
    return PinHashHelper.verifySecret(password, hash);
  }

  bool verifyHiddenPassword(String chatId, String password) {
    final hash = hiddenChats[chatId];
    if (hash == null || hash.isEmpty) return false;
    return PinHashHelper.verifySecret(password, hash);
  }

  /// Returns all hidden `chatId`s whose stored password hash matches [query].
  List<String> matchingHiddenChatIds(String query) {
    final trimmed = query.trim();
    if (trimmed.length < 4 || hiddenChats.isEmpty) return const [];

    final matches = <String>[];
    hiddenChats.forEach((chatId, hash) {
      if (PinHashHelper.verifySecret(trimmed, hash)) {
        matches.add(chatId);
      }
    });
    return matches;
  }

  /// Returns all hidden `peerUid`s whose stored password hash matches [query].
  /// Supports both `hiddenUsers` and legacy `hiddenChats` entries.
  List<String> matchingHiddenUserIds(
    String query, {
    required String currentUid,
  }) {
    final trimmed = query.trim();
    if (trimmed.length < 4 || (hiddenUsers.isEmpty && hiddenChats.isEmpty)) {
      return const [];
    }

    final seen = <String>{};
    final matches = <String>[];

    hiddenUsers.forEach((peerUid, hash) {
      if (peerUid.isNotEmpty &&
          PinHashHelper.verifySecret(trimmed, hash) &&
          seen.add(peerUid)) {
        matches.add(peerUid);
      }
    });

    if (currentUid.isNotEmpty) {
      hiddenChats.forEach((chatId, hash) {
        if (!PinHashHelper.verifySecret(trimmed, hash)) return;
        final peerUid = extractPeerUidFromChatId(chatId, currentUid);
        if (peerUid != null && seen.add(peerUid)) {
          matches.add(peerUid);
        }
      });
    }

    return matches;
  }

  factory ChatPrivacySettings.fromMap(Map<String, dynamic>? map) {
    if (map == null) return empty;
    return ChatPrivacySettings(
      lockedChats: _parseStringMap(map['lockedChats']),
      hiddenChats: _parseStringMap(map['hiddenChats']),
      hiddenUsers: _parseStringMap(map['hiddenUsers']),
      blockedUsers: _parseBoolMap(map['blockedUsers']),
    );
  }

  static Map<String, String> _parseStringMap(dynamic raw) {
    final result = <String, String>{};
    if (raw is Map) {
      raw.forEach((key, value) {
        final strVal = value?.toString() ?? '';
        if (strVal.isNotEmpty) {
          result[key.toString()] = strVal;
        }
      });
    }
    return result;
  }

  static Map<String, bool> _parseBoolMap(dynamic raw) {
    final result = <String, bool>{};
    if (raw is Map) {
      raw.forEach((key, value) {
        if (value == true) {
          result[key.toString()] = true;
        }
      });
    }
    return result;
  }

  @override
  List<Object?> get props => [lockedChats, hiddenChats, hiddenUsers, blockedUsers];
}
