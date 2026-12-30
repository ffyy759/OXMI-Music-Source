import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../data/cipher_solver.dart';
import '../data/lyrics_service.dart';
import '../data/potoken_engine.dart';
import '../data/music_models.dart';
import '../data/music_player_service.dart';
import '../data/music_store.dart';
import '../data/youtube_music_api.dart';

/// Singleton engines — app root me hidden WebView hosts inhe use karte hain.
final poTokenEngineProvider = Provider<PoTokenEngine>((ref) => PoTokenEngine());
final cipherSolverProvider = Provider<CipherSolver>((ref) => CipherSolver());

final musicApiProvider = Provider<YoutubeMusicApi>(
  (ref) => YoutubeMusicApi(
    poTokenEngine: ref.watch(poTokenEngineProvider),
    cipherSolver: ref.watch(cipherSolverProvider),
  ),
);

final musicStoreProvider = FutureProvider<MusicStore>((ref) async {
  final prefs = await SharedPreferences.getInstance();
  return MusicStore(prefs);
});

final lyricsServiceProvider = Provider<LyricsService>((ref) {
  final store = ref.watch(musicStoreProvider).asData?.value;
  return LyricsService(
    api: ref.watch(musicApiProvider),
    store: store ?? MusicStore(_NeverPrefs()),
  );
});

/// Empty fallback so LyricsService can be built before prefs finish
/// loading. Every getter returns null/false, every setter is a no-op,
/// and the real store replaces it as soon as preferences are ready.
class _NeverPrefs implements SharedPreferences {
  _NeverPrefs();

  @override
  dynamic noSuchMethod(Invocation invocation) => null;
}

final musicPlayerServiceProvider = Provider<MusicPlayerService>((ref) {
  final service = MusicPlayerService(api: ref.watch(musicApiProvider));
  ref.onDispose(service.dispose);
  final storeAsync = ref.watch(musicStoreProvider);
  final store = storeAsync.asData?.value;
  if (store != null) {
    service.init(store);
  } else {
    ref.listen<AsyncValue<MusicStore>>(musicStoreProvider, (_, next) {
      final value = next.asData?.value;
      if (value != null) service.init(value);
    });
  }
  return service;
});

/// Live player state (current song, queue, position, sleep timer...).
final musicStateProvider = Provider<MusicPlayerState>((ref) {
  final service = ref.watch(musicPlayerServiceProvider);
  return service.state;
});

final musicStateListenableProvider =
    Provider<ValueListenable<MusicPlayerState>>(
      (ref) => ref.watch(musicPlayerServiceProvider).stateNotifier,
    );

final musicHomeSectionsProvider = FutureProvider<List<MusicSection>>((ref) {
  return ref.watch(musicApiProvider).homeSections();
});

final musicSearchProvider = FutureProvider.family<List<MusicSong>, String>(
  (ref, query) => ref.watch(musicApiProvider).searchSongs(query),
);

final musicSuggestionsProvider = FutureProvider.family<List<String>, String>(
  (ref, input) => ref.watch(musicApiProvider).searchSuggestions(input),
);

final musicDownloadsProvider = FutureProvider<List<DownloadedSong>>((
  ref,
) async {
  final store = await ref.read(musicStoreProvider.future);
  return store.downloads();
});

final musicLikedProvider = FutureProvider<List<MusicSong>>((ref) async {
  final store = await ref.read(musicStoreProvider.future);
  return store.likedSongs();
});

final musicRecentsProvider = FutureProvider<List<MusicSong>>((ref) async {
  final store = await ref.read(musicStoreProvider.future);
  return store.recentSongs();
});

final musicLyricsProvider = FutureProvider.family<String?, String>((
  ref,
  videoId,
) async {
  final service = ref.watch(lyricsServiceProvider);
  // The caller passes just the id; the full song is resolved from the
  // player queue / search cache when available.
  final player = ref.watch(musicPlayerServiceProvider);
  final song = player.state.currentSong?.id == videoId
      ? player.state.currentSong!
      : MusicSong(id: videoId, title: '', artist: '');
  return service.lyricsFor(song);
});

final musicRadioProvider = FutureProvider.family<List<MusicSong>, String>(
  (ref, videoId) => ref.watch(musicApiProvider).radioFor(videoId),
);
