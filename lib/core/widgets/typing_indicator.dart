import 'package:material_ui/material_ui.dart';

import '../theme/app_colors.dart';

/// Animated three-dot "typing..." indicator for real-time chat.
class TypingIndicator extends StatefulWidget {
  const TypingIndicator({
    super.key,
    this.compact = false,
    this.showLabel = true,
  });

  final bool compact;
  final bool showLabel;

  @override
  State<TypingIndicator> createState() => _TypingIndicatorState();
}

class _TypingIndicatorState extends State<TypingIndicator>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1100),
    )..repeat();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final dotSize = widget.compact ? 4.5 : 6.0;

    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        if (widget.showLabel) ...[
          Text(
            'typing',
            style: TextStyle(
              color: AppColors.softBlue,
              fontSize: widget.compact ? 12 : 12.5,
              fontWeight: FontWeight.w500,
              fontStyle: FontStyle.italic,
            ),
          ),
          const SizedBox(width: 4),
        ],
        AnimatedBuilder(
          animation: _controller,
          builder: (_, _) {
            return Row(
              mainAxisSize: MainAxisSize.min,
              children: List.generate(3, (index) {
                final phase = ((_controller.value * 3) - index) % 3;
                final active = phase >= 0 && phase < 1
                    ? 1.0 - (phase - 0.5).abs() * 2
                    : 0.0;
                final offsetY = -active * (widget.compact ? 2.5 : 4.0);
                final opacity = 0.35 + (active * 0.65);

                return Padding(
                  padding: EdgeInsets.symmetric(horizontal: widget.compact ? 1.3 : 2.0),
                  child: Transform.translate(
                    offset: Offset(0, offsetY),
                    child: Opacity(
                      opacity: opacity.clamp(0.3, 1.0),
                      child: Container(
                        width: dotSize,
                        height: dotSize,
                        decoration: const BoxDecoration(
                          shape: BoxShape.circle,
                          color: AppColors.softBlue,
                        ),
                      ),
                    ),
                  ),
                );
              }),
            );
          },
        ),
      ],
    );
  }
}

/// Chat bubble wrapper displaying the animated typing indicator from the peer.
class TypingBubble extends StatelessWidget {
  const TypingBubble({super.key});

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: Alignment.centerLeft,
      child: Container(
        margin: const EdgeInsets.only(left: 14, bottom: 8, top: 2),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        decoration: BoxDecoration(
          color: AppColors.darkReceivedBubble,
          borderRadius: const BorderRadius.only(
            topLeft: Radius.circular(18),
            topRight: Radius.circular(18),
            bottomRight: Radius.circular(18),
            bottomLeft: Radius.circular(5),
          ),
          border: Border.all(color: AppColors.darkBorder, width: 0.8),
        ),
        child: const TypingIndicator(showLabel: true),
      ),
    );
  }
}
