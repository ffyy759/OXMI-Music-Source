import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/foundation.dart';

/// Bootstraps Firebase safely without hardcoding any API keys or secrets.
///
/// Supports two standard configuration methods:
/// 1. Native Android `android/app/google-services.json` (auto-detected by Firebase).
/// 2. Runtime `--dart-define` values:
///    - `FIREBASE_API_KEY`
///    - `FIREBASE_APP_ID`
///    - `FIREBASE_MESSAGING_SENDER_ID`
///    - `FIREBASE_PROJECT_ID`
///    - `FIREBASE_DATABASE_URL`
///    - `FIREBASE_STORAGE_BUCKET`
class FirebaseBootstrap {
  FirebaseBootstrap._();

  static const String _apiKey = String.fromEnvironment('FIREBASE_API_KEY');
  static const String _appId = String.fromEnvironment('FIREBASE_APP_ID');
  static const String _senderId =
      String.fromEnvironment('FIREBASE_MESSAGING_SENDER_ID');
  static const String _projectId = String.fromEnvironment('FIREBASE_PROJECT_ID');
  static const String _databaseUrl =
      String.fromEnvironment('FIREBASE_DATABASE_URL');
  static const String _storageBucket =
      String.fromEnvironment('FIREBASE_STORAGE_BUCKET');

  static bool _initialized = false;
  static String? _lastError;

  static bool get isInitialized => _initialized;
  static String? get lastError => _lastError;

  static bool get hasDartDefineOptions =>
      _apiKey.isNotEmpty &&
      _appId.isNotEmpty &&
      _senderId.isNotEmpty &&
      _projectId.isNotEmpty;

  static Future<bool> initialize() async {
    if (_initialized) return true;

    try {
      if (Firebase.apps.isNotEmpty) {
        _initialized = true;
      } else if (hasDartDefineOptions) {
        await Firebase.initializeApp(
          options: FirebaseOptions(
            apiKey: _apiKey,
            appId: _appId,
            messagingSenderId: _senderId,
            projectId: _projectId,
            databaseURL: _databaseUrl.isEmpty ? null : _databaseUrl,
            storageBucket: _storageBucket.isEmpty ? null : _storageBucket,
          ),
        );
        _initialized = true;
      } else {
        // Uses android/app/google-services.json when bundled.
        await Firebase.initializeApp();
        _initialized = true;
      }

      // Enable bounded offline cache for fast startup & low RAM on budget Android devices.
      FirebaseFirestore.instance.settings = const Settings(
        persistenceEnabled: true,
        cacheSizeBytes: 50 * 1024 * 1024, // 50 MB cap
      );
      _lastError = null;
      return true;
    } catch (e) {
      _initialized = false;
      _lastError = e.toString();
      if (kDebugMode) {
        debugPrint('OXMI CHAT Firebase not yet configured: $e');
      }
      return false;
    }
  }
}
