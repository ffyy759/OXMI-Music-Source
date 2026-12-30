/// Snapchat-style disappearing message timer option shared by a chat.
enum DisappearingMode {
  afterView('after_view'),
  hours24('24h'),
  days7('7d'),
  days28('28d');

  const DisappearingMode(this.value);

  final String value;

  static DisappearingMode fromValue(String? raw) {
    switch (raw) {
      case 'after_view':
        return DisappearingMode.afterView;
      case '24h':
        return DisappearingMode.hours24;
      case '7d':
        return DisappearingMode.days7;
      case '28d':
      default:
        return DisappearingMode.days28;
    }
  }

  String get label => switch (this) {
        DisappearingMode.afterView => 'After viewing',
        DisappearingMode.hours24 => '24 hours',
        DisappearingMode.days7 => '7 days',
        DisappearingMode.days28 => '28 days',
      };

  String get shortLabel => switch (this) {
        DisappearingMode.afterView => 'After viewing',
        DisappearingMode.hours24 => '24h',
        DisappearingMode.days7 => '7d',
        DisappearingMode.days28 => '28d',
      };

  String get description => switch (this) {
        DisappearingMode.afterView =>
          'Deleted for both sides after seen when chat or app closes.',
        DisappearingMode.hours24 =>
          'Messages auto-delete for both sides 24 hours after sending.',
        DisappearingMode.days7 =>
          'Messages auto-delete for both sides 7 days after sending.',
        DisappearingMode.days28 =>
          'Default: messages auto-delete for both sides after 28 days.',
      };

  /// Computes the Firestore `expiresAt` timestamp for a message sent at [now].
  /// For [afterView], a 28-day hard cap is stored as a fallback cleanup bound.
  DateTime expiresAtFrom(DateTime now) => switch (this) {
        DisappearingMode.afterView => now.add(const Duration(days: 28)),
        DisappearingMode.hours24 => now.add(const Duration(hours: 24)),
        DisappearingMode.days7 => now.add(const Duration(days: 7)),
        DisappearingMode.days28 => now.add(const Duration(days: 28)),
      };
}
