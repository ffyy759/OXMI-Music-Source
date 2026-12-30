import 'dart:convert';
import 'dart:math';

import 'package:crypto/crypto.dart';

/// Salted SHA-256 hashing helper for chat lock and hidden chat passwords.
/// Passwords are never stored in plaintext.
class PinHashHelper {
  PinHashHelper._();

  static final Random _random = Random.secure();

  /// Generates a salted hash formatted as `<saltHex>$<sha256Hex>`.
  static String hashSecret(String secret) {
    final normalized = secret.trim();
    final saltBytes = List<int>.generate(16, (_) => _random.nextInt(256));
    final saltHex = _toHex(saltBytes);
    final digest = sha256.convert(utf8.encode('$saltHex:$normalized'));
    return '$saltHex\$${digest.toString()}';
  }

  /// Verifies a plaintext candidate against a stored `<saltHex>$<sha256Hex>` hash.
  static bool verifySecret(String candidate, String storedHash) {
    final normalized = candidate.trim();
    if (normalized.isEmpty || !storedHash.contains('\$')) return false;

    final parts = storedHash.split('\$');
    if (parts.length != 2) return false;
    final saltHex = parts[0];
    final expectedHex = parts[1];
    final actualHex = sha256.convert(utf8.encode('$saltHex:$normalized')).toString();
    return _constantTimeEquals(actualHex, expectedHex);
  }

  static String _toHex(List<int> bytes) {
    final buffer = StringBuffer();
    for (final b in bytes) {
      buffer.write(b.toRadixString(16).padLeft(2, '0'));
    }
    return buffer.toString();
  }

  static bool _constantTimeEquals(String a, String b) {
    if (a.length != b.length) return false;
    var diff = 0;
    for (var i = 0; i < a.length; i++) {
      diff |= a.codeUnitAt(i) ^ b.codeUnitAt(i);
    }
    return diff == 0;
  }
}
