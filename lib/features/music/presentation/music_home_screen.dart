import 'dart:async';

import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../data/music_models.dart';
import '../widgets/music_mini_player.dart';
import 'music_providers.dart';
import 'music_settings_screen.dart';
import 'player_screen.dart';

/// OXMI Music home: Meld-style search with live suggestions, suggested
/// shelves, recently played, liked and downloads (inside OXMI CHAT).
class MusicHomeScreen extends ConsumerStatefulWidget {
  const MusicHomeScreen({super.key});

  @override
  ConsumerState<MusicHomeScreen> createState() => _MusicHomeScreenState();
}

class _MusicHomeScreenState extends ConsumerState<MusicHomeScreen> {
  final TextEditingController _controller = TextEditingController();
  final FocusNode _focusNode = FocusNode();
  Timer? _debounce;
  String _submittedQuery = '';
  List<String> _suggestions = const [];

  @override
  void dispose() {
    _debounce?.cancel();
    _controller.dispose();
    _focusNode.dispose();
    super.dispose();
  }

  void _onChanged(String value) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 350), () async {
      final input = value.trim();
      if (input.isEmpty) {
        if (mounted) setState(() => _suggestions = const []);
        return;
      }
      try {
        final result = await ref
            .read(musicApiProvider)
            .searchSuggestions(input);
        if (!mounted) return;
        setState(() => _suggestions = result);
      } catch (_) {}
    });
  }

  void _submit(String query) {
    final q = query.trim();
    if (q.isEmpty) return;
    _focusNode.unfocus();
    setState(() {
      _submittedQuery = q;
      _suggestions = const [];
    });
  }

  void _playFrom(List<MusicSong> songs, int index) {
    final service = ref.read(musicPlayerServiceProvider);
    service.playQueue(songs, index);
    Navigator.of(context)
        .push(MaterialPageRoute<void>(builder: (_) => const PlayerScreen()));
  }

  @override
  Widget build(BuildContext context) {
    final showResults = _submittedQuery.isNotEmpty;
    final showSuggestions =
        _suggestions.isNotEmpty && _focusNode.hasFocus ||
        _suggestions.isNotEmpty;

    return Scaffold(
      backgroundColor: AppColors.darkBackground,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        title: const Text(
          'OXMI Music',
          style: TextStyle(
            color: AppColors.darkTextPrimary,
            fontWeight: FontWeight.w800,
          ),
        ),
        actions: [
          IconButton(
            tooltip: 'Music settings',
            onPressed: () => Navigator.of(context).push(
              MaterialPageRoute<void>(
                builder: (_) => const MusicSettingsScreen(),
              ),
            ),
            icon: const Icon(Icons.settings_rounded),
          ),
        ],
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 12),
            child: TextField(
              controller: _controller,
              focusNode: _focusNode,
              style: const TextStyle(color: AppColors.darkTextPrimary),
              decoration: InputDecoration(
                hintText: 'Gaana, artist ya album search karo...',
                hintStyle: const TextStyle(color: AppColors.darkTextMuted),
                prefixIcon: const Icon(
                  Icons.search_rounded,
                  color: AppColors.darkTextMuted,
                ),
                filled: true,
                fillColor: AppColors.darkCard,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(16),
                  borderSide: const BorderSide(color: AppColors.darkBorder),
                ),
                enabledBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(16),
                  borderSide: const BorderSide(color: AppColors.darkBorder),
                ),
                focusedBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(16),
                  borderSide: const BorderSide(color: AppColors.primaryPurple),
                ),
                suffixIcon: _controller.text.isEmpty
                    ? null
                    : IconButton(
                        icon: const Icon(Icons.clear_rounded),
                        onPressed: () {
                          _controller.clear();
                          setState(() {
                            _submittedQuery = '';
                            _suggestions = const [];
                          });
                        },
                      ),
              ),
              onChanged: _onChanged,
              onSubmitted: _submit,
            ),
          ),
          if (showSuggestions && _submittedQuery.isEmpty)
            _suggestionsList()
          else
            Expanded(child: showResults ? _resultsView() : _homeView()),
        ],
      ),
    );
  }

  Widget _suggestionsList() {
    return Expanded(
      child: ListView.builder(
        itemCount: _suggestions.length,
        itemBuilder: (context, index) {
          final suggestion = _suggestions[index];
          return ListTile(
            leading: const Icon(
              Icons.search_rounded,
              color: AppColors.darkTextMuted,
            ),
            title: Text(
              suggestion,
              style: const TextStyle(color: AppColors.darkTextPrimary),
            ),
            onTap: () {
              _controller.text = suggestion;
              _submit(suggestion);
            },
          );
        },
      ),
    );
  }

  Widget _resultsView() {
    final async = ref.watch(musicSearchProvider(_submittedQuery));
    return async.when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (err, _) => Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Text(
            'Search nahi ho paya. Internet check karke dobara try karo.',
            textAlign: TextAlign.center,
            style: const TextStyle(color: AppColors.darkTextSecondary),
          ),
        ),
      ),
      data: (songs) {
        if (songs.isEmpty) {
          return const Center(
            child: Text(
              'Is naam ka koi gaana nahi mila',
              style: TextStyle(color: AppColors.darkTextMuted),
            ),
          );
        }
        return ListView.builder(
          padding: const EdgeInsets.only(bottom: 16),
          itemCount: songs.length,
          itemBuilder: (context, index) {
            final song = songs[index];
            return SongTile(song: song, onTap: () => _playFrom(songs, index));
          },
        );
      },
    );
  }

  Widget _homeView() {
    final sectionsAsync = ref.watch(musicHomeSectionsProvider);
    final downloadsAsync = ref.watch(musicDownloadsProvider);
    final likedAsync = ref.watch(musicLikedProvider);
    final recentsAsync = ref.watch(musicRecentsProvider);

    return RefreshIndicator(
      color: AppColors.softBlue,
      backgroundColor: AppColors.darkCard,
      onRefresh: () async {
        ref.invalidate(musicHomeSectionsProvider);
        ref.invalidate(musicDownloadsProvider);
        ref.invalidate(musicLikedProvider);
        ref.invalidate(musicRecentsProvider);
      },
      child: ListView(
        padding: const EdgeInsets.only(bottom: 24),
        children: [
          // Downloaded inside OXMI (always first when present)
          downloadsAsync.when(
            loading: () => const SizedBox.shrink(),
            error: (_, _) => const SizedBox.shrink(),
            data: (downloads) {
              if (downloads.isEmpty) return const SizedBox.shrink();
              final songs = downloads.map((d) => d.song).toList();
              return _listSection(
                title: 'Downloaded (OXMI ke andar)',
                icon: Icons.download_done_rounded,
                songs: songs,
              );
            },
          ),

          recentsAsync.when(
            loading: () => const SizedBox.shrink(),
            error: (_, _) => const SizedBox.shrink(),
            data: (songs) {
              if (songs.isEmpty) return const SizedBox.shrink();
              return _listSection(
                title: 'Recently played',
                icon: Icons.history_rounded,
                songs: songs,
              );
            },
          ),

          likedAsync.when(
            loading: () => const SizedBox.shrink(),
            error: (_, _) => const SizedBox.shrink(),
            data: (songs) {
              if (songs.isEmpty) return const SizedBox.shrink();
              return _listSection(
                title: 'Liked songs',
                icon: Icons.favorite_rounded,
                songs: songs,
              );
            },
          ),

          sectionsAsync.when(
            loading: () => const Padding(
              padding: EdgeInsets.symmetric(vertical: 40),
              child: Center(child: CircularProgressIndicator()),
            ),
            error: (_, _) => const Padding(
              padding: EdgeInsets.all(24),
              child: Text(
                'Suggestions load nahi hue. Internet on karke neeche kheench kar refresh karo.',
                textAlign: TextAlign.center,
                style: TextStyle(color: AppColors.darkTextMuted),
              ),
            ),
            data: (sections) {
              if (sections.isEmpty) {
                return const Padding(
                  padding: EdgeInsets.all(24),
                  child: Text(
                    'Upar search karke apna pehla gaana chalao — suggestions yahin dikhenge.',
                    textAlign: TextAlign.center,
                    style: TextStyle(color: AppColors.darkTextMuted),
                  ),
                );
              }
              return Column(
                children: [
                  for (final section in sections)
                    _shelfSection(section.title, section.songs),
                ],
              );
            },
          ),
        ],
      ),
    );
  }

  Widget _listSection({
    required String title,
    required IconData icon,
    required List<MusicSong> songs,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(18, 14, 18, 6),
          child: Row(
            children: [
              Icon(icon, size: 18, color: AppColors.primaryPurple),
              const SizedBox(width: 8),
              Text(
                title,
                style: const TextStyle(
                  color: AppColors.darkTextPrimary,
                  fontSize: 16.5,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),
        ),
        for (final song in songs.take(8))
          SongTile(
            song: song,
            onTap: () => _playFrom(songs, songs.indexOf(song)),
          ),
      ],
    );
  }

  Widget _shelfSection(String title, List<MusicSong> songs) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(18, 20, 18, 10),
          child: Text(
            title,
            style: const TextStyle(
              color: AppColors.darkTextPrimary,
              fontSize: 16.5,
              fontWeight: FontWeight.w700,
            ),
          ),
        ),
        SizedBox(
          height: 168,
          child: ListView.separated(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            scrollDirection: Axis.horizontal,
            itemCount: songs.length,
            separatorBuilder: (_, _) => const SizedBox(width: 12),
            itemBuilder: (context, index) {
              final song = songs[index];
              return GestureDetector(
                onTap: () => _playFrom(songs, index),
                child: SizedBox(
                  width: 128,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      ClipRRect(
                        borderRadius: BorderRadius.circular(16),
                        child: song.thumbnailUrl == null
                            ? Container(
                                width: 128,
                                height: 128,
                                color: AppColors.darkCardElevated,
                                child: const Icon(
                                  Icons.music_note_rounded,
                                  size: 44,
                                  color: AppColors.softBlue,
                                ),
                              )
                            : CachedNetworkImage(
                                imageUrl: song.thumbnailUrl!,
                                width: 128,
                                height: 128,
                                fit: BoxFit.cover,
                                placeholder: (_, _) => Container(
                                  width: 128,
                                  height: 128,
                                  color: AppColors.darkCardElevated,
                                ),
                                errorWidget: (_, _, _) => Container(
                                  width: 128,
                                  height: 128,
                                  color: AppColors.darkCardElevated,
                                  child: const Icon(
                                    Icons.music_note_rounded,
                                    size: 44,
                                    color: AppColors.softBlue,
                                  ),
                                ),
                              ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        song.title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          color: AppColors.darkTextPrimary,
                          fontWeight: FontWeight.w600,
                          fontSize: 13.5,
                        ),
                      ),
                      Text(
                        song.artist,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          color: AppColors.darkTextMuted,
                          fontSize: 12,
                        ),
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
        ),
      ],
    );
  }
}
