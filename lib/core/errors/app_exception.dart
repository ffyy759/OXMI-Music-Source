import 'package:firebase_auth/firebase_auth.dart';

/// Application-level exception with clean, user-facing messages.
class AppException implements Exception {
  const AppException(this.message, {this.code});

  final String message;
  final String? code;

  @override
  String toString() => message;

  static AppException fromFirebase(Object error) {
    if (error is AppException) return error;

    if (error is FirebaseAuthException) {
      return AppException(_mapAuthCode(error.code, error.message), code: error.code);
    }

    if (error is FirebaseException) {
      return AppException(
        _mapFirestoreCode(error.code, error.message),
        code: error.code,
      );
    }

    return const AppException('Something went wrong. Please try again.');
  }

  static String _mapAuthCode(String code, String? fallback) {
    switch (code) {
      case 'invalid-email':
        return 'Please enter a valid email address.';
      case 'user-disabled':
        return 'This account has been disabled.';
      case 'user-not-found':
      case 'wrong-password':
      case 'invalid-credential':
        return 'Incorrect email or password.';
      case 'email-already-in-use':
        return 'An account already exists with this email.';
      case 'weak-password':
        return 'Please choose a stronger password (at least 6 characters).';
      case 'network-request-failed':
        return 'No internet connection. Please check your network.';
      case 'too-many-requests':
        return 'Too many attempts. Please wait a moment and try again.';
      case 'operation-not-allowed':
        return 'Email/password sign-in is not enabled in Firebase Console.';
      default:
        return fallback ?? 'Authentication failed. Please try again.';
    }
  }

  static String _mapFirestoreCode(String code, String? fallback) {
    switch (code) {
      case 'permission-denied':
        return 'You do not have permission to perform this action.';
      case 'unavailable':
        return 'Service temporarily unavailable. Check your internet connection.';
      case 'not-found':
        return 'Requested data was not found.';
      case 'already-exists':
        return 'This item already exists.';
      case 'deadline-exceeded':
        return 'Request timed out. Please try again.';
      default:
        return fallback ?? 'Database error occurred. Please try again.';
    }
  }
}
