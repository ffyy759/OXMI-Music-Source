import 'package:material_ui/material_ui.dart';

import '../theme/app_colors.dart';

/// Compact online/offline status indicator dot or labeled pill.
class OnlineBadge extends StatelessWidget {
  const OnlineBadge({
    super.key,
    required this.isOnline,
    this.size = 11,
    this.showBorder = true,
  });

  final bool isOnline;
  final double size;
  final bool showBorder;

  @override
  Widget build(BuildContext context) {
    return AnimatedContainer(
      duration: const Duration(milliseconds: 220),
      width: size,
      height: size,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        color: isOnline ? AppColors.onlineGreen : AppColors.offlineGray,
        border: showBorder
            ? Border.all(color: AppColors.darkBackground, width: 2)
            : null,
        boxShadow: isOnline
            ? [
                BoxShadow(
                  color: AppColors.onlineGreen.withValues(alpha: 0.45),
                  blurRadius: 6,
                ),
              ]
            : null,
      ),
    );
  }
}

class OnlineStatusPill extends StatelessWidget {
  const OnlineStatusPill({
    super.key,
    required this.isOnline,
    this.label,
  });

  final bool isOnline;
  final String? label;

  @override
  Widget build(BuildContext context) {
    final color = isOnline ? AppColors.onlineGreen : AppColors.darkTextMuted;
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        OnlineBadge(isOnline: isOnline, size: 8, showBorder: false),
        const SizedBox(width: 5),
        Text(
          label ?? (isOnline ? 'Online' : 'Offline'),
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w500,
            color: color,
          ),
          overflow: TextOverflow.ellipsis,
        ),
      ],
    );
  }
}
