import 'package:equatable/equatable.dart';

/// Real-time online/offline presence state backed by Firebase RTDB `onDisconnect()`.
class UserPresence extends Equatable {
  const UserPresence({
    required this.isOnline,
    this.lastSeen,
  });

  final bool isOnline;
  final DateTime? lastSeen;

  static const UserPresence offline = UserPresence(isOnline: false);

  factory UserPresence.fromMap(Map<dynamic, dynamic>? map) {
    if (map == null) return offline;
    final online = map['isOnline'] == true;
    final rawLast = map['lastSeen'];
    DateTime? lastSeen;
    if (rawLast is int) {
      lastSeen = DateTime.fromMillisecondsSinceEpoch(rawLast);
    }
    return UserPresence(isOnline: online, lastSeen: lastSeen);
  }

  @override
  List<Object?> get props => [isOnline, lastSeen];
}
