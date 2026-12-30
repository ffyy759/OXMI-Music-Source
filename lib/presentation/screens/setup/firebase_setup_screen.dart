import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/config/firebase_config.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/oxmi_brand_logo.dart';
import '../../../core/widgets/oxmi_button.dart';
import '../../providers/app_providers.dart';

/// Shown when the APK was built before connecting a Firebase project
/// (`android/app/google-services.json` or `--dart-define` credentials).
/// Keeps the build honest with zero hardcoded secrets or fake backends.
class FirebaseSetupScreen extends ConsumerStatefulWidget {
  const FirebaseSetupScreen({super.key});

  @override
  ConsumerState<FirebaseSetupScreen> createState() =>
      _FirebaseSetupScreenState();
}

class _FirebaseSetupScreenState extends ConsumerState<FirebaseSetupScreen> {
  bool _retrying = false;

  Future<void> _retry() async {
    setState(() => _retrying = true);
    final ok = await FirebaseBootstrap.initialize();
    if (!mounted) return;
    if (ok) {
      ref.read(firebaseReadyProvider.notifier).setReady(true);
    } else {
      setState(() => _retrying = false);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'Firebase config still missing. Add google-services.json and rebuild.',
          ),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.darkBackground,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const SizedBox(height: 18),
              const Center(
                child: OxmiBrandLogo(
                  size: 76,
                  showWordmark: true,
                  wordmarkSize: 22,
                ),
              ),
              const SizedBox(height: 28),
              Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  color: AppColors.darkCard,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: AppColors.darkBorder),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: AppColors.warningAmber.withValues(alpha: 0.16),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: const Icon(
                            Icons.cloud_off_rounded,
                            color: AppColors.warningAmber,
                            size: 22,
                          ),
                        ),
                        const SizedBox(width: 12),
                        const Expanded(
                          child: Text(
                            'Connect Firebase Project',
                            style: TextStyle(
                              fontSize: 17,
                              fontWeight: FontWeight.w700,
                              color: AppColors.darkTextPrimary,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    const Text(
                      'OXMI CHAT uses real Firebase Auth, Cloud Firestore, Realtime Database, Storage, and FCM — with zero hardcoded keys or fake data.',
                      style: TextStyle(
                        color: AppColors.darkTextSecondary,
                        fontSize: 13.5,
                        height: 1.45,
                      ),
                    ),
                    const SizedBox(height: 18),
                    const _StepRow(
                      number: '1',
                      text:
                          'Create a Firebase project and register Android app package com.oxmi.oxmi_chat.',
                    ),
                    const _StepRow(
                      number: '2',
                      text:
                          'Enable Email/Password Auth, Cloud Firestore, Realtime Database, Storage, and Cloud Messaging.',
                    ),
                    const _StepRow(
                      number: '3',
                      text:
                          'Download google-services.json into android/app/google-services.json.',
                    ),
                    const _StepRow(
                      number: '4',
                      text:
                          'Deploy firestore.rules, database.rules.json, storage.rules, and functions/.',
                    ),
                    const _StepRow(
                      number: '5',
                      text: 'Rebuild the APK using: flutter build apk --release',
                      isLast: true,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 22),
              OxmiButton(
                label: 'Retry Connection',
                icon: Icons.refresh_rounded,
                isLoading: _retrying,
                onPressed: _retry,
              ),
              const SizedBox(height: 14),
              const Text(
                'See README.md in the source zip for step-by-step setup commands.',
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: AppColors.darkTextMuted,
                  fontSize: 12.5,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _StepRow extends StatelessWidget {
  const _StepRow({
    required this.number,
    required this.text,
    this.isLast = false,
  });

  final String number;
  final String text;
  final bool isLast;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.only(bottom: isLast ? 0 : 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 22,
            height: 22,
            alignment: Alignment.center,
            decoration: const BoxDecoration(
              gradient: AppColors.brandGradient,
              shape: BoxShape.circle,
            ),
            child: Text(
              number,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 12,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              text,
              style: const TextStyle(
                color: AppColors.darkTextPrimary,
                fontSize: 13,
                height: 1.4,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
