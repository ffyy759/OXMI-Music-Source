import 'package:material_ui/material_ui.dart';

import '../../core/theme/app_colors.dart';

enum UsernameCheckStatus {
  idle,
  current,
  checking,
  available,
  taken,
  invalid,
  error,
}

/// Live status indicator displayed beneath username input fields on
/// Registration and Edit Profile screens.
class UsernameStatusIndicator extends StatelessWidget {
  const UsernameStatusIndicator({
    super.key,
    required this.status,
    this.helperText = '3–24 chars: letters, numbers, dots (.) or underscores (_)',
  });

  final UsernameCheckStatus status;
  final String helperText;

  @override
  Widget build(BuildContext context) {
    final (IconData icon, Color color, String text) = switch (status) {
      UsernameCheckStatus.idle => (
          Icons.info_outline_rounded,
          AppColors.darkTextMuted,
          helperText,
        ),
      UsernameCheckStatus.current => (
          Icons.check_circle_outline_rounded,
          AppColors.darkTextSecondary,
          'Current username',
        ),
      UsernameCheckStatus.checking => (
          Icons.hourglass_top_rounded,
          AppColors.softBlue,
          'Checking username availability...',
        ),
      UsernameCheckStatus.available => (
          Icons.check_circle_rounded,
          AppColors.onlineGreen,
          'Username is available!',
        ),
      UsernameCheckStatus.taken => (
          Icons.cancel_rounded,
          AppColors.errorRed,
          'Username already taken',
        ),
      UsernameCheckStatus.invalid => (
          Icons.error_rounded,
          AppColors.errorRed,
          'Invalid username',
        ),
      UsernameCheckStatus.error => (
          Icons.warning_amber_rounded,
          AppColors.warningAmber,
          'Could not check availability right now',
        ),
    };

    return Padding(
      padding: const EdgeInsets.only(top: 6, left: 6),
      child: Row(
        children: [
          if (status == UsernameCheckStatus.checking)
            const SizedBox(
              width: 13,
              height: 13,
              child: CircularProgressIndicator(
                strokeWidth: 1.8,
                color: AppColors.softBlue,
              ),
            )
          else
            Icon(icon, size: 15, color: color),
          const SizedBox(width: 6),
          Expanded(
            child: Text(
              text,
              style: TextStyle(
                color: color,
                fontSize: 12,
                fontWeight: status == UsernameCheckStatus.taken ||
                        status == UsernameCheckStatus.invalid ||
                        status == UsernameCheckStatus.available
                    ? FontWeight.w600
                    : FontWeight.w400,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
