import 'package:flutter/services.dart';

import 'music_models.dart';

/// Meld ka native playback engine (Android/Kotlin) se resolved stream.
///
/// PoToken (BotGuard WebView) + cipher (QuickJS) + client fallback —
/// saara asli kaam Kotlin side hota hai, bilkul Meld ki tarah.
/// Dart yahan sirf final audio URL + headers leta hai.
///
/// Native side har stream ko asal me download karke verify karta hai
/// (Meld ke player/download ki tarah) — fail ho to dusra client try
/// hota hai. Agar phir bhi fail ho to asal error yahan throw hota hai
/// taaki user ko sahi wajah dikhe, generic "play nahi hua" nahi.
class NativeStreamResolver {
  NativeStreamResolver({MethodChannel? channel})
    : _channel = channel ?? const MethodChannel('com.oxmi.music/extractor');

  final MethodChannel _channel;

  Future<void> prewarm() async {
    try {
      await _channel.invokeMethod<void>('prewarm');
    } catch (_) {
      // Prewarm fail ho to bhi playback resolve par try hoga.
    }
  }

  Future<MusicStream?> resolve(String videoId, {String quality = 'auto'}) async {
    final Map<String, dynamic> map;
    try {
      final raw = await _channel.invokeMapMethod<String, dynamic>('resolve', {
        'videoId': videoId,
        'quality': quality,
      });
      if (raw == null) {
        throw Exception('Native extractor ne koi jawab nahi diya');
      }
      map = raw;
    } on PlatformException catch (e) {
      // Native extract/verify fail — asal error upar bhejo (chhupao mat).
      throw Exception(e.message ?? e.code);
    }
    final url = (map['url'] as String?) ?? '';
    if (url.isEmpty) {
      throw Exception('Native extractor ne khali URL diya');
    }
    final headersRaw = map['headers'];
    final headers = <String, String>{};
    if (headersRaw is Map) {
      headersRaw.forEach((k, v) {
        headers[k.toString()] = v.toString();
      });
    }
    final expiresMs = (map['expiresEpochMs'] as num?)?.toInt();
    return MusicStream(
      url: url,
      mimeType: (map['mimeType'] as String?) ?? 'audio/mp4',
      bitrate: (map['bitrate'] as num?)?.toInt(),
      contentLength: (map['contentLength'] as num?)?.toInt(),
      expiresAt: expiresMs == null
          ? null
          : DateTime.fromMillisecondsSinceEpoch(expiresMs),
      headers: headers,
      requireBoundedRange: (map['requireBoundedRange'] as bool?) ?? false,
      rangeChunkSizeBytes: (map['rangeChunkSizeBytes'] as num?)?.toInt() ?? 0,
      useRangeChunks: (map['useRangeChunks'] as bool?) ?? false,
    );
  }
}
