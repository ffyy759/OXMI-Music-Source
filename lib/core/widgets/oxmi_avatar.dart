import 'package:cached_network_image/cached_network_image.dart';
import 'package:material_ui/material_ui.dart';

import '../theme/app_colors.dart';
import 'online_badge.dart';

/// Memory-efficient circular avatar with disk/RAM caching, initials fallback,
/// and optional real-time online indicator dot.
class OxmiAvatar extends StatelessWidget {
  const OxmiAvatar({
    super.key,
    required this.name,
    this.imageUrl,
    this.radius = 24,
    this.showStatus = false,
    this.isOnline = false,
    this.showGradientRing = false,
    this.onTap,
  });

  final String name;
  final String? imageUrl;
  final double radius;
  final bool showStatus;
  final bool isOnline;
  final bool showGradientRing;
  final VoidCallback? onTap;

  String get _initials {
    final trimmed = name.trim();
    if (trimmed.isEmpty) return '?';
    final parts = trimmed.split(RegExp(r'\s+'));
    if (parts.length == 1) {
      return parts[0].substring(0, parts[0].length >= 2 ? 2 : 1).toUpperCase();
    }
    return '${parts.first[0]}${parts.last[0]}'.toUpperCase();
  }

  @override
  Widget build(BuildContext context) {
    final cachePx = (radius * 4).clamp(64, 320).toInt();
    final hasUrl = imageUrl != null && imageUrl!.trim().isNotEmpty;

    Widget core = CircleAvatar(
      radius: radius,
      backgroundColor: AppColors.darkCardElevated,
      child: hasUrl
          ? ClipOval(
              child: CachedNetworkImage(
                imageUrl: imageUrl!,
                width: radius * 2,
                height: radius * 2,
                fit: BoxFit.cover,
                memCacheWidth: cachePx,
                memCacheHeight: cachePx,
                fadeInDuration: const Duration(milliseconds: 160),
                placeholder: (_, _) => _buildInitials(),
                errorWidget: (_, _, _) => _buildInitials(),
              ),
            )
          : _buildInitials(),
    );

    if (showGradientRing) {
      core = Container(
        padding: const EdgeInsets.all(2.2),
        decoration: const BoxDecoration(
          shape: BoxShape.circle,
          gradient: AppColors.brandGradient,
        ),
        child: Container(
          padding: const EdgeInsets.all(2),
          decoration: const BoxDecoration(
            shape: BoxShape.circle,
            color: AppColors.darkBackground,
          ),
          child: core,
        ),
      );
    }

    if (showStatus) {
      final dotSize = (radius * 0.48).clamp(9.0, 15.0);
      core = Stack(
        clipBehavior: Clip.none,
        children: [
          core,
          Positioned(
            right: showGradientRing ? 2 : 0,
            bottom: showGradientRing ? 2 : 0,
            child: OnlineBadge(isOnline: isOnline, size: dotSize),
          ),
        ],
      );
    }

    if (onTap != null) {
      return GestureDetector(
        onTap: onTap,
        behavior: HitTestBehavior.opaque,
        child: core,
      );
    }
    return core;
  }

  Widget _buildInitials() {
    return Container(
      width: radius * 2,
      height: radius * 2,
      decoration: const BoxDecoration(
        shape: BoxShape.circle,
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF312E81), Color(0xFF1E3A8A)],
        ),
      ),
      alignment: Alignment.center,
      child: Text(
        _initials,
        style: TextStyle(
          color: AppColors.darkTextPrimary,
          fontWeight: FontWeight.w700,
          fontSize: (radius * 0.68).clamp(11.0, 28.0),
          letterSpacing: 0.4,
        ),
      ),
    );
  }
}
