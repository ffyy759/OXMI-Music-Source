import 'dart:async';
import 'dart:io';
import 'dart:math';

import 'package:audio_session/audio_session.dart';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:just_audio/just_audio.dart';
import 'package:just_audio_background/just_audio_background.dart';

import 'music_models.dart';
import 'music_store.dart';
import 'youtube_music_api.dart';

/// Immutable snapshot of everything the music UI needs.
class MusicPlayerState {
  const MusicPlayerState({
    this.currentSong,
    this.queue = const [],
    this.currentIndex = -1,
    this.isPlaying = false,
    this.isBuffering = false,
    this.isLoadingSong = false,
    this.position = Duration.zero,
    this.duration,
    this.shuffleEnabled = false,
    this.repeatMode = LoopMode.off,
    this.sleepMode = SleepTimerMode.off,
    this.sleepEndsAt,
    this.downloadedIds = const {},
    this.likedIds = const {},
    this.downloadProgress = const {},
    this.error,
  });

  final MusicSong? currentSong;
  final List<MusicSong> queue;
  final int currentIndex;
  final bool isPlaying;
  final bool isBuffering;
  final bool isLoadingSong;
  final Duration position;
  final Duration? duration;
  final bool shuffleEnabled;
  final LoopMode repeatMode;
  final SleepTimerMode sleepMode;
  final DateTime? sleepEndsAt;
  final Set<String> downloadedIds;
  final Set<String> likedIds;

  /// videoId -> 0..1 progress (null = indeterminate) while downloading.
  final Map<String, double?> downloadProgress;
  final String? error;

  bool get hasSong => currentSong != null;

  bool isDownloaded(String videoId) => downloadedIds.contains(videoId);
  bool isLiked(String videoId) => likedIds.contains(videoId);

  Duration get effectiveDuration {
    final d = duration;
    if (d != null && d > Duration.zero) return d;
    final secs = currentSong?.durationSeconds;
    if (secs != null && secs > 0) return Duration(seconds: secs);
    return Duration.zero;
  }

  MusicPlayerState copyWith({
    MusicSong? currentSong,
    List<MusicSong>? queue,
    int? currentIndex,
    bool? isPlaying,
    bool? isBuffering,
    bool? isLoadingSong,
    Duration? position,
    Duration? duration,
    bool? shuffleEnabled,
    LoopMode? repeatMode,
    SleepTimerMode? sleepMode,
    DateTime? sleepEndsAt,
    bool clearSleepEndsAt = false,
    Set<String>? downloadedIds,
    Set<String>? likedIds,
    Map<String, double?>? downloadProgress,
    String? error,
    bool clearError = false,
  }) {
    return MusicPlayerState(
      currentSong: currentSong ?? this.currentSong,
      queue: queue ?? this.queue,
      currentIndex: currentIndex ?? this.currentIndex,
      isPlaying: isPlaying ?? this.isPlaying,
      isBuffering: isBuffering ?? this.isBuffering,
      isLoadingSong: isLoadingSong ?? this.isLoadingSong,
      position: position ?? this.position,
      duration: duration ?? this.duration,
      shuffleEnabled: shuffleEnabled ?? this.shuffleEnabled,
      repeatMode: repeatMode ?? this.repeatMode,
      sleepMode: sleepMode ?? this.sleepMode,
      sleepEndsAt: clearSleepEndsAt ? null : (sleepEndsAt ?? this.sleepEndsAt),
      downloadedIds: downloadedIds ?? this.downloadedIds,
      likedIds: likedIds ?? this.likedIds,
      downloadProgress: downloadProgress ?? this.downloadProgress,
      error: clearError ? null : (error ?? this.error),
    );
  }
}

/// The OXMI Music engine: playback, queue, Meld-style radio suggestions,
/// downloads inside OXMI CHAT, likes and the sleep timer.
class MusicPlayerService {
  MusicPlayerService({required this.api});

  final YoutubeMusicApi api;
  final AudioPlayer player = AudioPlayer();
  final ValueNotifier<MusicPlayerState> stateNotifier = ValueNotifier(
    const MusicPlayerState(),
  );

  MusicStore? _store;
  bool _initialized = false;

  List<MusicSong> _queue = [];
  int _index = -1;
  List<int> _order = [];
  bool _shuffle = false;
  LoopMode _repeat = LoopMode.off;

  SleepTimerMode _sleepMode = SleepTimerMode.off;
  Timer? _sleepTimer;
  DateTime? _sleepEndsAt;

  final Map<String, String> _downloadPaths = {};
  Set<String> _likedIds = {};
  bool _autoRadio = true;
  String _quality = 'auto';
  final Set<String> _radioRequestedFor = {};
  bool _completing = false;
  final List<StreamSubscription<dynamic>> _subs = [];

  MusicPlayerState get state => stateNotifier.value;

  void _emit(MusicPlayerState next) => stateNotifier.value = next;

  Future<void> init(MusicStore store) async {
    if (_initialized) return;
    _initialized = true;
    _store = store;
    _autoRadio = store.autoRadio;
    _quality = store.audioQuality;
    _likedIds = (await store.likedSongs()).map((s) => s.id).toSet();
    for (final d in await store.downloads()) {
      _downloadPaths[d.song.id] = d.filePath;
    }

    final session = await AudioSession.instance;
    await session.configure(const AudioSessionConfiguration.music());

    _subs.add(
      player.positionStream.listen((p) {
        if (state.position != p) _emit(state.copyWith(position: p));
      }),
    );
    _subs.add(
      player.durationStream.listen((d) {
        if (d != null && d > Duration.zero) {
          _emit(state.copyWith(duration: d));
        }
      }),
    );
    _subs.add(
      player.playerStateStream.listen((ps) {
        _emit(
          state.copyWith(
            isPlaying: ps.playing,
            isBuffering:
                ps.processingState == ProcessingState.loading ||
                ps.processingState == ProcessingState.buffering,
            isLoadingSong: ps.processingState == ProcessingState.loading,
          ),
        );
        if (ps.processingState == ProcessingState.completed && !_completing) {
          _completing = true;
          _handleTrackCompleted().whenComplete(() => _completing = false);
        }
      }),
    );

    _emit(
      state.copyWith(
        downloadedIds: _downloadPaths.keys.toSet(),
        likedIds: _likedIds,
      ),
    );
  }

  void dispose() {
    _sleepTimer?.cancel();
    for (final s in _subs) {
      s.cancel();
    }
    player.dispose();
  }

  // ------------------------------------------------------------ playback

  MusicSong? get _current =>
      (_index >= 0 && _index < _queue.length) ? _queue[_index] : null;

  Future<void> playSong(MusicSong song) => playQueue([song], 0);

  Future<void> playQueue(List<MusicSong> songs, int startIndex) async {
    if (songs.isEmpty) return;
    _queue = List<MusicSong>.from(songs);
    _index = startIndex.clamp(0, _queue.length - 1);
    _shuffle = false;
    _order = List<int>.generate(_queue.length, (i) => i);
    await _playCurrent();
    final song = _current;
    if (song != null) _maybeAppendRadio(song);
  }

  MediaItem _mediaItem(MusicSong song) => MediaItem(
    id: song.id,
    title: song.title,
    artist: song.artist,
    album: song.album ?? 'OXMI Music',
    artUri: song.largeThumbnail == null
        ? null
        : Uri.tryParse(song.largeThumbnail!),
    duration: song.durationSeconds == null
        ? null
        : Duration(seconds: song.durationSeconds!),
  );

  Future<void> _playCurrent() async {
    final song = _current;
    if (song == null) return;
    _emit(
      state.copyWith(
        currentSong: song,
        queue: List<MusicSong>.from(_queue),
        currentIndex: _index,
        isLoadingSong: true,
        position: Duration.zero,
        duration: song.durationSeconds == null
            ? null
            : Duration(seconds: song.durationSeconds!),
        shuffleEnabled: _shuffle,
        repeatMode: _repeat,
        sleepMode: _sleepMode,
        clearError: true,
      ),
    );
    try {
      final AudioSource source;
      final path = _downloadPaths[song.id];
      if (path != null && await File(path).exists()) {
        source = AudioSource.file(path, tag: _mediaItem(song));
      } else {
        final stream = await api.streamFor(song.id, quality: _quality);
        source = AudioSource.uri(
          Uri.parse(stream.url),
          tag: _mediaItem(song),
          headers: stream.headers,
        );
      }
      await player.setAudioSource(source);
      await player.setLoopMode(
        _repeat == LoopMode.one ? LoopMode.one : LoopMode.off,
      );
      await player.play();
      _emit(state.copyWith(isLoadingSong: false, isPlaying: true));
      await _store?.addRecent(song);
    } catch (e) {
      _emit(
        state.copyWith(
          isLoadingSong: false,
          isPlaying: false,
          // Asal wajah dikhao taaki user samajh sake kya ruk raha hai.
          error: 'Song play nahi ho paya: ${_shortError(e)}',
        ),
      );
    }
  }

  /// Exception ka chhota saaf message (playback/download errors ke liye).
  String _shortError(Object e) {
    var msg = e.toString().replaceFirst('Exception: ', '').trim();
    if (msg.length > 220) msg = '${msg.substring(0, 220)}…';
    return msg.isEmpty ? 'unknown error' : msg;
  }

  Future<void> _handleTrackCompleted() async {
    if (_repeat == LoopMode.one) return; // player loops it itself
    if (_sleepMode == SleepTimerMode.endOfTrack) {
      setSleepTimer(SleepTimerMode.off);
      await player.pause();
      await player.seek(Duration.zero);
      _emit(state.copyWith(isPlaying: false));
      return;
    }
    await next(auto: true);
  }

  Future<void> togglePlay() async {
    if (!state.hasSong) return;
    if (player.playing) {
      await player.pause();
    } else {
      await player.play();
    }
  }

  Future<void> seek(Duration position) => player.seek(position);

  Future<void> next({bool auto = false}) async {
    if (_queue.isEmpty || _index < 0) return;
    final posInOrder = _order.indexOf(_index);
    if (posInOrder >= 0 && posInOrder < _order.length - 1) {
      _index = _order[posInOrder + 1];
      await _playCurrent();
      final song = _current;
      if (song != null) _maybeAppendRadio(song);
    } else if (_repeat == LoopMode.all && _order.isNotEmpty) {
      _index = _order.first;
      await _playCurrent();
    } else {
      await player.pause();
      _emit(state.copyWith(isPlaying: false));
    }
  }

  Future<void> previous() async {
    if (_queue.isEmpty) return;
    if (player.position > const Duration(seconds: 3)) {
      await player.seek(Duration.zero);
      return;
    }
    final posInOrder = _order.indexOf(_index);
    if (posInOrder > 0) {
      _index = _order[posInOrder - 1];
      await _playCurrent();
    } else {
      await player.seek(Duration.zero);
    }
  }

  Future<void> seekToIndex(int index) async {
    if (index < 0 || index >= _queue.length) return;
    _index = index;
    await _playCurrent();
  }

  void setShuffle(bool enabled) {
    _shuffle = enabled;
    if (_queue.isEmpty) return;
    if (enabled) {
      final others = <int>[
        for (var i = 0; i < _queue.length; i++)
          if (i != _index) i,
      ]..shuffle(Random());
      _order = [_index, ...others];
    } else {
      _order = List<int>.generate(_queue.length, (i) => i);
    }
    _emit(state.copyWith(shuffleEnabled: _shuffle));
  }

  void cycleRepeat() {
    _repeat = switch (_repeat) {
      LoopMode.off => LoopMode.all,
      LoopMode.all => LoopMode.one,
      LoopMode.one => LoopMode.off,
    };
    player.setLoopMode(_repeat == LoopMode.one ? LoopMode.one : LoopMode.off);
    _emit(state.copyWith(repeatMode: _repeat));
  }

  // --------------------------------------------------------- sleep timer

  void setSleepTimer(SleepTimerMode mode, {int minutes = 30}) {
    _sleepTimer?.cancel();
    _sleepTimer = null;
    _sleepMode = mode;
    if (mode == SleepTimerMode.minutes) {
      final dur = Duration(minutes: minutes);
      _sleepEndsAt = DateTime.now().add(dur);
      _sleepTimer = Timer(dur, () async {
        await player.pause();
        setSleepTimer(SleepTimerMode.off);
      });
      _emit(state.copyWith(sleepMode: mode, sleepEndsAt: _sleepEndsAt));
    } else if (mode == SleepTimerMode.endOfTrack) {
      _sleepEndsAt = null;
      _emit(state.copyWith(sleepMode: mode, clearSleepEndsAt: true));
    } else {
      _sleepEndsAt = null;
      _emit(
        state.copyWith(sleepMode: SleepTimerMode.off, clearSleepEndsAt: true),
      );
    }
  }

  // ------------------------------------------------------------- radio

  Future<void> _maybeAppendRadio(MusicSong song) async {
    if (!_autoRadio || _store == null) return;
    if (_queue.length > 40) return;
    if (!_radioRequestedFor.add(song.id)) return;
    try {
      final radio = await api.radioFor(song.id);
      var added = 0;
      for (final candidate in radio) {
        if (added >= 25) break;
        if (_queue.any((s) => s.id == candidate.id)) continue;
        _queue.add(candidate);
        _order.add(_queue.length - 1);
        added++;
      }
      if (added > 0) {
        _emit(
          state.copyWith(
            queue: List<MusicSong>.from(_queue),
            currentIndex: _index,
          ),
        );
      }
    } catch (_) {
      // Suggestions are best-effort; playback continues without them.
    }
  }

  // ---------------------------------------------------------- downloads

  Future<void> downloadSong(MusicSong song) async {
    final store = _store;
    if (store == null) return;
    if (_downloadPaths.containsKey(song.id)) return;
    if (state.downloadProgress.containsKey(song.id)) return;

    _emit(
      state.copyWith(
        downloadProgress: {...state.downloadProgress, song.id: null},
      ),
    );
    try {
      final stream = await api.streamFor(song.id, quality: _quality);
      final dir = await store.musicDir();
      final ext = store.extensionForMime(stream.mimeType);
      final file = File('${dir.path}/${song.id}.$ext');
      var received = 0;
      final sink = file.openWrite();
      final bounded =
          (stream.requireBoundedRange || stream.useRangeChunks) &&
          stream.rangeChunkSizeBytes > 0;
      if (bounded) {
        // Meld ki tarah bounded-range stream ko chhote chunks me
        // maango — poora file ek saath maangne par server 403 deta hai.
        final total = stream.contentLength ?? 0;
        var start = 0;
        while (true) {
          final end = start + stream.rangeChunkSizeBytes - 1;
          final request = http.Request('GET', Uri.parse(stream.url));
          request.headers.addAll(stream.headers);
          request.headers['Range'] = 'bytes=$start-$end';
          final client = http.Client();
          final response = await client.send(request);
          if (response.statusCode != 200 && response.statusCode != 206) {
            client.close();
            throw Exception(
              'Download failed (${response.statusCode}, bytes $start-$end)',
            );
          }
          await for (final chunk in response.stream) {
            sink.add(chunk);
            received += chunk.length;
          }
          client.close();
          _emit(
            state.copyWith(
              downloadProgress: {
                ...state.downloadProgress,
                song.id: total > 0 ? received / total : null,
              },
            ),
          );
          if (total > 0 && received >= total) break;
          if (total <= 0) break;
          start += stream.rangeChunkSizeBytes;
          if (start >= total) break;
        }
      } else {
        final request = http.Request('GET', Uri.parse(stream.url));
        request.headers.addAll(stream.headers);
        final client = http.Client();
        final response = await client.send(request);
        if (response.statusCode != 200) {
          client.close();
          throw Exception('Download failed (${response.statusCode})');
        }
        final total = response.contentLength ?? stream.contentLength ?? 0;
        await for (final chunk in response.stream) {
          sink.add(chunk);
          received += chunk.length;
          _emit(
            state.copyWith(
              downloadProgress: {
                ...state.downloadProgress,
                song.id: total > 0 ? received / total : null,
              },
            ),
          );
        }
        client.close();
      }
      await sink.close();
      if (received <= 0) {
        throw Exception('Downloaded file is empty');
      }
      await store.addDownload(
        DownloadedSong(
          song: song,
          filePath: file.path,
          downloadedAt: DateTime.now(),
          fileSizeBytes: received,
        ),
      );
      _downloadPaths[song.id] = file.path;
      final progress = {...state.downloadProgress}..remove(song.id);
      _emit(
        state.copyWith(
          downloadedIds: _downloadPaths.keys.toSet(),
          downloadProgress: progress,
        ),
      );
    } catch (e) {
      final progress = {...state.downloadProgress}..remove(song.id);
      // Partial file cleanup taaki khaali file download list me na dikhe.
      try {
        final dir = await store.musicDir();
        await for (final entity in dir.list()) {
          if (entity is File && entity.path.contains(song.id)) {
            await entity.delete();
          }
        }
      } catch (_) {}
      _emit(
        state.copyWith(
          downloadProgress: progress,
          error: 'Download nahi ho paya: ${_shortError(e)}',
        ),
      );
    }
  }

  /// Music band karke player poora clear — mini-player gayab ho jata hai.
  Future<void> stopAndClear() async {
    _sleepTimer?.cancel();
    _sleepTimer = null;
    _sleepMode = SleepTimerMode.off;
    _sleepEndsAt = null;
    _queue = [];
    _index = -1;
    _order = [];
    _shuffle = false;
    try {
      await player.stop();
    } catch (_) {}
    _emit(
      const MusicPlayerState().copyWith(
        downloadedIds: _downloadPaths.keys.toSet(),
        likedIds: {..._likedIds},
        sleepMode: SleepTimerMode.off,
        clearSleepEndsAt: true,
      ),
    );
  }

  Future<void> deleteDownload(String videoId) async {
    await _store?.removeDownload(videoId);
    _downloadPaths.remove(videoId);
    _emit(state.copyWith(downloadedIds: _downloadPaths.keys.toSet()));
  }

  // --------------------------------------------------------------- likes

  Future<bool> toggleLike(MusicSong song) async {
    final store = _store;
    if (store == null) return state.isLiked(song.id);
    final liked = await store.toggleLike(song);
    if (liked) {
      _likedIds.add(song.id);
    } else {
      _likedIds.remove(song.id);
    }
    _emit(state.copyWith(likedIds: {..._likedIds}));
    return liked;
  }

  Future<void> refreshLibrary() async {
    final store = _store;
    if (store == null) return;
    _likedIds = (await store.likedSongs()).map((s) => s.id).toSet();
    _downloadPaths.clear();
    for (final d in await store.downloads()) {
      _downloadPaths[d.song.id] = d.filePath;
    }
    _autoRadio = store.autoRadio;
    _quality = store.audioQuality;
    _emit(
      state.copyWith(
        downloadedIds: _downloadPaths.keys.toSet(),
        likedIds: {..._likedIds},
      ),
    );
  }
}
