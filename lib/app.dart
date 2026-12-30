import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import 'core/constants/app_constants.dart';
import 'features/music/data/cipher_solver.dart';
import 'features/music/data/potoken_engine.dart';
import 'features/music/presentation/music_providers.dart';
import 'core/theme/app_theme.dart';
import 'presentation/providers/app_providers.dart';
import 'presentation/screens/auth/login_screen.dart';
import 'presentation/screens/main/main_shell.dart';
import 'presentation/screens/setup/firebase_setup_screen.dart';
import 'presentation/screens/splash/splash_screen.dart';

class OxmiChatApp extends ConsumerStatefulWidget {
  const OxmiChatApp({super.key});

  @override
  ConsumerState<OxmiChatApp> createState() => _OxmiChatAppState();
}

class _OxmiChatAppState extends ConsumerState<OxmiChatApp> {
  bool _splashDone = false;

  @override
  Widget build(BuildContext context) {
    final themeMode = ref.watch(themeModeProvider);
    final firebaseReady = ref.watch(firebaseReadyProvider);

    // Hidden WebView hosts (poToken BotGuard + cipher solver) hamesha
    // mounted rehte hain taaki music playback/download ke liye ready rahein.
    final poEngine = ref.watch(poTokenEngineProvider);
    final cipherSolver = ref.watch(cipherSolverProvider);

    return MaterialApp(
      navigatorKey: rootNavigatorKey,
      builder: (context, child) {
        return Stack(
          children: [
            if (child != null) child,
            Positioned(
              left: -10,
              top: -10,
              width: 1,
              height: 1,
              child: PoTokenHost(engine: poEngine),
            ),
            Positioned(
              left: -10,
              top: -10,
              width: 1,
              height: 1,
              child: CipherHost(solver: cipherSolver),
            ),
          ],
        );
      },
      title: AppConstants.appName,
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light,
      darkTheme: AppTheme.dark,
      themeMode: themeMode,
      home: !_splashDone
          ? SplashScreen(onCompleted: () => setState(() => _splashDone = true))
          : !firebaseReady
          ? const FirebaseSetupScreen()
          : const _AuthGate(),
    );
  }
}

class _AuthGate extends ConsumerWidget {
  const _AuthGate();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authAsync = ref.watch(authUidProvider);
    return authAsync.when(
      loading: () => const SplashScreen(),
      error: (_, _) => const LoginScreen(),
      data: (uid) => uid == null ? const LoginScreen() : MainShell(uid: uid),
    );
  }
}
