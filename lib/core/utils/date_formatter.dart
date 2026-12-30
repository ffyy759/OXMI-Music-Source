import 'package:intl/intl.dart';

/// Lightweight timestamp formatting helpers for chats, profiles, and notifications.
class DateFormatter {
  DateFormatter._();

  static final DateFormat _timeFormat = DateFormat('h:mm a');
  static final DateFormat _dayMonthFormat = DateFormat('d MMM');
  static final DateFormat _dobFormat = DateFormat('d MMM yyyy');
  static final DateFormat _weekdayFormat = DateFormat('EEE');

  static String formatMessageTime(DateTime? dt) {
    if (dt == null) return '';
    return _timeFormat.format(dt.toLocal());
  }

  static String formatChatListTime(DateTime? dt) {
    if (dt == null) return '';
    final local = dt.toLocal();
    final now = DateTime.now();
    final diff = now.difference(local);

    if (local.year == now.year &&
        local.month == now.month &&
        local.day == now.day) {
      return _timeFormat.format(local);
    }
    if (diff.inDays < 2 &&
        DateTime(now.year, now.month, now.day)
                .difference(DateTime(local.year, local.month, local.day))
                .inDays ==
            1) {
      return 'Yesterday';
    }
    if (diff.inDays < 7) return _weekdayFormat.format(local);
    return _dayMonthFormat.format(local);
  }

  static String formatLastSeen(DateTime? dt) {
    if (dt == null) return 'Offline';
    final local = dt.toLocal();
    final now = DateTime.now();
    final diff = now.difference(local);

    if (diff.inMinutes < 1) return 'Last seen just now';
    if (diff.inMinutes < 60) return 'Last seen ${diff.inMinutes}m ago';
    if (local.year == now.year &&
        local.month == now.month &&
        local.day == now.day) {
      return 'Last seen today at ${_timeFormat.format(local)}';
    }
    return 'Last seen ${_dayMonthFormat.format(local)}';
  }

  static String formatRelative(DateTime? dt) {
    if (dt == null) return '';
    final diff = DateTime.now().difference(dt.toLocal());
    if (diff.inSeconds < 45) return 'Just now';
    if (diff.inMinutes < 60) return '${diff.inMinutes}m ago';
    if (diff.inHours < 24) return '${diff.inHours}h ago';
    if (diff.inDays < 7) return '${diff.inDays}d ago';
    return _dayMonthFormat.format(dt.toLocal());
  }

  static String formatDob(DateTime? dt) {
    if (dt == null) return 'Select date';
    return _dobFormat.format(dt);
  }

  static String formatDayHeader(DateTime dt) {
    final local = dt.toLocal();
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final dateOnly = DateTime(local.year, local.month, local.day);
    final dayDiff = today.difference(dateOnly).inDays;

    if (dayDiff == 0) return 'Today';
    if (dayDiff == 1) return 'Yesterday';
    if (local.year == now.year) return _dayMonthFormat.format(local);
    return _dobFormat.format(local);
  }

  static bool isSameDay(DateTime a, DateTime b) {
    final la = a.toLocal();
    final lb = b.toLocal();
    return la.year == lb.year && la.month == lb.month && la.day == lb.day;
  }
}
