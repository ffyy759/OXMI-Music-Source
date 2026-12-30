/// Input validators for authentication, registration, and profile editing.
class Validators {
  Validators._();

  static final RegExp _emailRegex = RegExp(r'^[\w\.\-+]+@([\w\-]+\.)+[a-zA-Z]{2,}$');
  static final RegExp _phoneRegex = RegExp(r'^\+?[0-9\s\-()]{7,18}$');

  static String? fullName(String? value) {
    final v = value?.trim() ?? '';
    if (v.isEmpty) return 'Full name is required.';
    if (v.length < 2) return 'Enter at least 2 characters.';
    if (v.length > 50) return 'Name must be under 50 characters.';
    return null;
  }

  static final RegExp _usernameRegex =
      RegExp(r'^(?![._])(?!.*[._]{2})[a-z0-9._]{3,24}(?<![._])$');

  static String normalizeUsername(String value) => value.trim().toLowerCase();

  static bool isValidUsernameFormat(String value) {
    final raw = value.trim();
    if (raw.isEmpty || raw.contains(RegExp(r'\s'))) return false;
    return _usernameRegex.hasMatch(raw.toLowerCase());
  }

  static String? username(String? value) {
    final raw = (value ?? '').trim();
    if (raw.isEmpty) return 'Username is required.';
    if (raw.contains(RegExp(r'\s')) || !_usernameRegex.hasMatch(raw.toLowerCase())) {
      return 'Invalid username';
    }
    return null;
  }

  static String? chatPassword(String? value) {
    final v = (value ?? '').trim();
    if (v.isEmpty) return 'Password is required.';
    if (v.length < 4) return 'Password must be at least 4 characters.';
    if (v.length > 32) return 'Password must be under 32 characters.';
    return null;
  }

  static String? email(String? value) {
    final v = value?.trim() ?? '';
    if (v.isEmpty) return 'Email address is required.';
    if (!_emailRegex.hasMatch(v)) return 'Enter a valid email address.';
    return null;
  }

  static String? phone(String? value) {
    final v = value?.trim() ?? '';
    if (v.isEmpty) return 'Phone number is required.';
    if (!_phoneRegex.hasMatch(v)) return 'Enter a valid phone number.';
    return null;
  }

  static String? dateOfBirth(DateTime? dob) {
    if (dob == null) return 'Please select your date of birth.';
    final now = DateTime.now();
    if (dob.isAfter(now)) return 'Date of birth cannot be in the future.';
    final age = now.year -
        dob.year -
        ((now.month < dob.month || (now.month == dob.month && now.day < dob.day))
            ? 1
            : 0);
    if (age < 13) return 'You must be at least 13 years old to join.';
    if (age > 120) return 'Please enter a valid date of birth.';
    return null;
  }

  static String? password(String? value) {
    final v = value ?? '';
    if (v.isEmpty) return 'Password is required.';
    if (v.length < 8) return 'Password must be at least 8 characters.';
    if (!v.contains(RegExp(r'[A-Za-z]')) || !v.contains(RegExp(r'[0-9]'))) {
      return 'Include both letters and numbers.';
    }
    return null;
  }

  static String? loginPassword(String? value) {
    if (value == null || value.isEmpty) return 'Password is required.';
    return null;
  }

  static String? confirmPassword(String? value, String password) {
    if (value == null || value.isEmpty) return 'Please confirm your password.';
    if (value != password) return 'Passwords do not match.';
    return null;
  }

  static String? addressOptional(String? value) {
    final v = value?.trim() ?? '';
    if (v.length > 200) return 'Address must be under 200 characters.';
    return null;
  }

  static String? bioOptional(String? value) {
    final v = value?.trim() ?? '';
    if (v.length > 160) return 'Bio must be under 160 characters.';
    return null;
  }

  /// Generates lowercase prefix tokens for fast, zero-external-service Firestore search.
  static List<String> buildSearchPrefixes(String fullName, String username) {
    final tokens = <String>{};
    final parts = <String>[
      username.trim().toLowerCase(),
      ...fullName
          .trim()
          .toLowerCase()
          .split(RegExp(r'\s+'))
          .where((p) => p.isNotEmpty),
    ];

    for (final word in parts) {
      final maxLen = word.length > 15 ? 15 : word.length;
      for (var i = 1; i <= maxLen; i++) {
        tokens.add(word.substring(0, i));
      }
    }
    return tokens.toList();
  }

  /// Generates a clean initial username suggestion from full name.
  static String suggestUsername(String fullName, String uidSuffix) {
    final base = fullName
        .toLowerCase()
        .replaceAll(RegExp(r'[^a-z0-9]'), '')
        .trim();
    final trimmed = base.length > 14 ? base.substring(0, 14) : base;
    final clean = trimmed.isEmpty ? 'user' : trimmed;
    final suffix = uidSuffix.toLowerCase().replaceAll(RegExp(r'[^a-z0-9]'), '');
    return '${clean}_${suffix.length > 4 ? suffix.substring(0, 4) : suffix}';
  }
}
