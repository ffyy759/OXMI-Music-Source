import 'package:material_ui/material_ui.dart';

/// OXMI CHAT brand palette — dark navy, deep purple, electric blue, soft blue.
/// Includes light-theme neutral tokens so a light theme can be toggled later.
class AppColors {
  AppColors._();

  // Brand accents
  static const Color primaryPurple = Color(0xFF7C3AED);
  static const Color deepPurple = Color(0xFF5B21B6);
  static const Color electricBlue = Color(0xFF2563EB);
  static const Color softBlue = Color(0xFF60A5FA);
  static const Color cyanGlow = Color(0xFF38BDF8);

  // Gradients
  static const LinearGradient brandGradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [primaryPurple, electricBlue],
  );

  static const LinearGradient brandAccentGradient = LinearGradient(
    begin: Alignment.centerLeft,
    end: Alignment.centerRight,
    colors: [Color(0xFF8B5CF6), Color(0xFF3B82F6)],
  );

  static const LinearGradient sentBubbleGradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [Color(0xFF6D28D9), Color(0xFF2563EB)],
  );

  // Dark theme surfaces
  static const Color darkBackground = Color(0xFF070A14);
  static const Color darkNavy = Color(0xFF0B0F1B);
  static const Color darkSurface = Color(0xFF111827);
  static const Color darkCard = Color(0xFF151D30);
  static const Color darkCardElevated = Color(0xFF1B253D);
  static const Color darkBorder = Color(0xFF24304A);
  static const Color darkReceivedBubble = Color(0xFF1B2438);

  // Dark theme text
  static const Color darkTextPrimary = Color(0xFFF8FAFC);
  static const Color darkTextSecondary = Color(0xFF94A3B8);
  static const Color darkTextMuted = Color(0xFF64748B);

  // Status colors
  static const Color onlineGreen = Color(0xFF22C55E);
  static const Color offlineGray = Color(0xFF64748B);
  static const Color errorRed = Color(0xFFEF4444);
  static const Color warningAmber = Color(0xFFF59E0B);

  // Light theme foundation (ready for future user toggle)
  static const Color lightBackground = Color(0xFFF8FAFC);
  static const Color lightSurface = Color(0xFFFFFFFF);
  static const Color lightCard = Color(0xFFF1F5F9);
  static const Color lightBorder = Color(0xFFE2E8F0);
  static const Color lightTextPrimary = Color(0xFF0F172A);
  static const Color lightTextSecondary = Color(0xFF475569);
}
