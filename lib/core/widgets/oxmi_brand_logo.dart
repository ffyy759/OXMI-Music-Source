import 'package:material_ui/material_ui.dart';

import '../constants/app_constants.dart';
import '../theme/app_colors.dart';

/// Displays the OXMI CHAT emblem and optional gradient wordmark.
class OxmiBrandLogo extends StatelessWidget {
  const OxmiBrandLogo({
    super.key,
    this.size = 64,
    this.showWordmark = false,
    this.wordmarkSize = 26,
    this.axis = Axis.vertical,
  });

  final double size;
  final bool showWordmark;
  final double wordmarkSize;
  final Axis axis;

  @override
  Widget build(BuildContext context) {
    final emblem = Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(size * 0.28),
        boxShadow: [
          BoxShadow(
            color: AppColors.primaryPurple.withValues(alpha: 0.35),
            blurRadius: size * 0.38,
            spreadRadius: 1,
          ),
          BoxShadow(
            color: AppColors.electricBlue.withValues(alpha: 0.22),
            blurRadius: size * 0.5,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(size * 0.28),
        child: Image.asset(
          AppConstants.logoAsset,
          width: size,
          height: size,
          fit: BoxFit.cover,
          filterQuality: FilterQuality.medium,
        ),
      ),
    );

    if (!showWordmark) return emblem;

    final wordmark = ShaderMask(
      shaderCallback: (bounds) =>
          AppColors.brandAccentGradient.createShader(bounds),
      child: Text(
        AppConstants.appName,
        style: TextStyle(
          fontSize: wordmarkSize,
          fontWeight: FontWeight.w900,
          letterSpacing: 1.6,
          color: Colors.white,
        ),
      ),
    );

    if (axis == Axis.horizontal) {
      return Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          emblem,
          const SizedBox(width: 10),
          wordmark,
        ],
      );
    }

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        emblem,
        const SizedBox(height: 16),
        wordmark,
      ],
    );
  }
}
