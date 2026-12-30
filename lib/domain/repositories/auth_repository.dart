import '../entities/app_user.dart';

/// Authentication contract for account creation, login, logout, and password reset.
abstract class AuthRepository {
  Stream<String?> authStateChanges();
  String? get currentUid;

  Future<bool> isUsernameAvailable(String username);

  Future<AppUser> register({
    required String fullName,
    required String username,
    required DateTime dateOfBirth,
    required String phoneNumber,
    required String email,
    required String password,
    String address = '',
  });

  Future<AppUser> login({
    required String email,
    required String password,
  });

  Future<void> sendPasswordResetEmail(String email);

  Future<void> logout();
}
