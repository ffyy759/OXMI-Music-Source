import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:just_audio_background/just_audio_background.dart';
import 'package:material_ui/material_ui.dart';

import 'app.dart';
import 'core/config/firebase_config.dart';
import 'core/theme/app_colors.dart';
import 'data/repositories/fcm_notification_service.dart';
import 'presentation/providers/app_providers.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Lock portrait mode & style system bars for cohesive dark navy immersion.
  await SystemChrome.setPreferredOrientations([
    DeviceOrientation.portraitUp,
    DeviceOrientation.portraitDown,
  ]);

  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.light,
      systemNavigationBarColor: AppColors.darkNavy,
      systemNavigationBarIconBrightness: Brightness.light,
    ),
  );

  // OXMI Music: background playback (notification / lock-screen controls),
  // Meld-style. Safe to fail — in-app playback still works without it.
  try {
    await JustAudioBackground.init(
      androidNotificationChannelId: 'com.oxmi.music',
      androidNotificationChannelName: 'OXMI Music',
      androidNotificationChannelDescription: 'OXMI Music playback',
      androidNotificationIcon: 'drawable/ic_stat_music',
      androidNotificationOngoing: true,
      notificationColor: AppColors.primaryPurple,
    );
  } catch (_) {
    // Background audio unavailable; the in-app player still works.
  }

  // Initialize Firebase safely without hardcoded credentials.
  final firebaseReady = await FirebaseBootstrap.initialize();
  if (firebaseReady) {
    FirebaseMessaging.onBackgroundMessage(oxmiBackgroundMessageHandler);
  }

  runApp(
    ProviderScope(
      overrides: [
        firebaseReadyProvider.overrideWith(
          () => _InitialFirebaseReadyNotifier(firebaseReady),
        ),
      ],
      child: const OxmiChatApp(),
    ),
  );
}

class _InitialFirebaseReadyNotifier extends FirebaseReadyNotifier {
  _InitialFirebaseReadyNotifier(this._initial);
  final bool _initial;

  @override
  bool build() => _initial;
}
