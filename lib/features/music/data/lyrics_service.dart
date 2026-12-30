import 'dart:convert';

import 'package:http/http.dart' as http;

import 'music_models.dart';
import 'music_store.dart';
import 'youtube_music_api.dart';

/// Lyrics for OXMI Music.
///
/// Primary source is YouTube Music itself (same as Meld): the `next`
/// response carries a lyrics tab whose browse endpoint returns the
/// song text. If YouTube has no lyrics for a track we fall back to
/// LRCLIB (free, no key) which also provides synced LRC lines.
class LyricsService {
  LyricsService({required this.api, required this.store, http.Client? client})
    : _client = client ?? http.Client();

  final YoutubeMusicApi api;
  final MusicStore store;
  final http.Client _client;

  Future<String?> lyricsFor(MusicSong song) async {
    final cached = await store.cachedLyrics(song.id);
    if (cached != null && cached.isNotEmpty) return cached;

    // 1) YouTube Music lyrics.
    try {
      final browseId = await api.lyricsBrowseIdFor(song.id);
      if (browseId != null) {
        final text = await api.lyricsFor(browseId);
        if (text != null && text.isNotEmpty) {
          await store.cacheLyrics(song.id, text);
          return text;
        }
      }
    } catch (_) {
      // Fall through to LRCLIB.
    }

    // 2) LRCLIB fallback.
    try {
      final uri = Uri.parse('https://lrclib.net/api/get').replace(
        queryParameters: {
          'track_name': song.title,
          'artist_name': song.artist,
          if (song.durationSeconds != null)
            'duration': '${song.durationSeconds}',
        },
      );
      final response = await _client.get(
        uri,
        headers: {'User-Agent': 'OXMI Chat Music/1.0 (Android)'},
      );
      if (response.statusCode == 200) {
        final data = jsonDecode(response.body) as Map<String, dynamic>;
        final synced = data['syncedLyrics']?.toString().trim() ?? '';
        final plain = data['plainLyrics']?.toString().trim() ?? '';
        final result = synced.isNotEmpty ? synced : plain;
        if (result.isNotEmpty) {
          await store.cacheLyrics(song.id, result);
          return result;
        }
      }
    } catch (_) {
      // No lyrics available.
    }
    return null;
  }
}

/// One parsed lyric line (from LRC synced lyrics when available).
class LyricLine {
  const LyricLine({required this.time, required this.text});
  final Duration? time;
  final String text;
}

/// Parse plain text or LRC (`[mm:ss.xx]line`) into lines.
List<LyricLine> parseLyrics(String raw) {
  final lines = <LyricLine>[];
  final lrcPattern = RegExp(r'\[(\d+):(\d{1,2})(?:[.:](\d{1,3}))?\]\s*(.*)');
  for (final rawLine in raw.split('\n')) {
    final match = lrcPattern.firstMatch(rawLine.trim());
    if (match != null) {
      final minutes = int.tryParse(match.group(1)!) ?? 0;
      final seconds = int.tryParse(match.group(2)!) ?? 0;
      final fraction = match.group(3) ?? '0';
      final millis =
          int.tryParse(fraction.padRight(3, '0').substring(0, 3)) ?? 0;
      lines.add(
        LyricLine(
          time: Duration(
            minutes: minutes,
            seconds: seconds,
            milliseconds: millis,
          ),
          text: match.group(4)?.trim() ?? '',
        ),
      );
    } else if (rawLine.trim().isNotEmpty) {
      lines.add(LyricLine(time: null, text: rawLine.trim()));
    }
  }
  return lines;
}
