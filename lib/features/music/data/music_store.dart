import 'dart:convert';
import 'dart:io';

import 'package:path_provider/path_provider.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'music_models.dart';

/// Local persistence for OXMI Music inside OXMI CHAT.
///
/// Downloads live in `<app documents>/music/` — i.e. inside OXMI CHAT's
/// own storage, exactly like Meld keeps its downloads inside itself.
class MusicStore {
  MusicStore(this._prefs);

  final SharedPreferences _prefs;

  static const String _kDownloads = 'oxmi_music_downloads_v1';
  static const String _kLikes = 'oxmi_music_likes_v1';
  static const String _kRecents = 'oxmi_music_recents_v1';
  static const String _kLyricsCache = 'oxmi_music_lyrics_cache_v1';

  // ---------------------------------------------------------- downloads

  Future<Directory> musicDir() async {
    final docs = await getApplicationDocumentsDirectory();
    final dir = Directory('${docs.path}/music');
    if (!await dir.exists()) await dir.create(recursive: true);
    return dir;
  }

  String extensionForMime(String mimeType) {
    if (mimeType.contains('webm')) return 'webm';
    if (mimeType.contains('mpeg')) return 'mp3';
    if (mimeType.contains('ogg')) return 'ogg';
    return 'm4a';
  }

  Future<List<DownloadedSong>> downloads() async {
    final raw = _prefs.getString(_kDownloads);
    if (raw == null || raw.isEmpty) return [];
    try {
      final list = jsonDecode(raw) as List;
      final out = <DownloadedSong>[];
      for (final item in list) {
        if (item is Map) {
          final song = DownloadedSong.fromJson(item.cast<String, dynamic>());
          if (await File(song.filePath).exists()) out.add(song);
        }
      }
      return out;
    } catch (_) {
      return [];
    }
  }

  Future<void> _saveDownloads(List<DownloadedSong> items) async {
    await _prefs.setString(
      _kDownloads,
      jsonEncode(items.map((e) => e.toJson()).toList()),
    );
  }

  Future<void> addDownload(DownloadedSong item) async {
    final current = await downloads();
    current.removeWhere((d) => d.song.id == item.song.id);
    current.insert(0, item);
    await _saveDownloads(current);
  }

  Future<void> removeDownload(String videoId) async {
    final current = await downloads();
    for (final d in current.where((e) => e.song.id == videoId)) {
      try {
        await File(d.filePath).delete();
      } catch (_) {}
    }
    current.removeWhere((d) => d.song.id == videoId);
    await _saveDownloads(current);
  }

  Future<void> clearDownloads() async {
    final current = await downloads();
    for (final d in current) {
      try {
        await File(d.filePath).delete();
      } catch (_) {}
    }
    await _prefs.remove(_kDownloads);
  }

  Future<int> downloadsSizeBytes() async {
    var total = 0;
    for (final d in await downloads()) {
      total += d.fileSizeBytes ?? 0;
    }
    return total;
  }

  // -------------------------------------------------------------- likes

  Future<List<MusicSong>> likedSongs() async {
    final raw = _prefs.getString(_kLikes);
    if (raw == null || raw.isEmpty) return [];
    try {
      final list = jsonDecode(raw) as List;
      return list
          .whereType<Map>()
          .map((e) => MusicSong.fromJson(e.cast<String, dynamic>()))
          .toList();
    } catch (_) {
      return [];
    }
  }

  Future<bool> toggleLike(MusicSong song) async {
    final current = await likedSongs();
    final exists = current.any((s) => s.id == song.id);
    if (exists) {
      current.removeWhere((s) => s.id == song.id);
    } else {
      current.insert(0, song);
    }
    await _prefs.setString(
      _kLikes,
      jsonEncode(current.map((e) => e.toJson()).toList()),
    );
    return !exists;
  }

  Future<bool> isLiked(String videoId) async =>
      (await likedSongs()).any((s) => s.id == videoId);

  // ------------------------------------------------------------ recents

  Future<List<MusicSong>> recentSongs() async {
    final raw = _prefs.getString(_kRecents);
    if (raw == null || raw.isEmpty) return [];
    try {
      final list = jsonDecode(raw) as List;
      return list
          .whereType<Map>()
          .map((e) => MusicSong.fromJson(e.cast<String, dynamic>()))
          .toList();
    } catch (_) {
      return [];
    }
  }

  Future<void> addRecent(MusicSong song) async {
    final current = await recentSongs();
    current.removeWhere((s) => s.id == song.id);
    current.insert(0, song);
    final trimmed = current.take(30).toList();
    await _prefs.setString(
      _kRecents,
      jsonEncode(trimmed.map((e) => e.toJson()).toList()),
    );
  }

  // ------------------------------------------------------------- lyrics

  Future<String?> cachedLyrics(String videoId) async =>
      _prefs.getString('$_kLyricsCache:$videoId');

  Future<void> cacheLyrics(String videoId, String lyrics) async {
    await _prefs.setString('$_kLyricsCache:$videoId', lyrics);
  }

  // ----------------------------------------------------------- settings

  static const String kQuality = 'oxmi_music_quality'; // auto|high|low
  static const String kAutoRadio = 'oxmi_music_auto_radio';
  static const String kSleepMinutes = 'oxmi_music_sleep_minutes';
  static const String kWifiOnlyDownload = 'oxmi_music_wifi_only_download';
  static const String kShowLyrics = 'oxmi_music_show_lyrics';

  String get audioQuality => _prefs.getString(kQuality) ?? 'auto';
  Future<void> setAudioQuality(String value) =>
      _prefs.setString(kQuality, value);

  bool get autoRadio => _prefs.getBool(kAutoRadio) ?? true;
  Future<void> setAutoRadio(bool value) => _prefs.setBool(kAutoRadio, value);

  int get sleepMinutes => _prefs.getInt(kSleepMinutes) ?? 30;
  Future<void> setSleepMinutes(int value) =>
      _prefs.setInt(kSleepMinutes, value);

  bool get wifiOnlyDownload => _prefs.getBool(kWifiOnlyDownload) ?? false;
  Future<void> setWifiOnlyDownload(bool value) =>
      _prefs.setBool(kWifiOnlyDownload, value);

  bool get showLyrics => _prefs.getBool(kShowLyrics) ?? true;
  Future<void> setShowLyrics(bool value) => _prefs.setBool(kShowLyrics, value);
}
