import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:just_audio/just_audio.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../data/lyrics_service.dart';
import '../data/music_models.dart';
import '../data/music_player_service.dart';
import '../widgets/music_mini_player.dart';
import 'music_providers.dart';
import 'music_settings_screen.dart';

/// Full-screen player (Meld-style): artwork, seek, controls, like,
/// download, synced lyrics, Up-Next queue and sleep timer.
class PlayerScreen extends ConsumerStatefulWidget {
  const PlayerScreen({super.key});

  @override
  ConsumerState<PlayerScreen> createState() => _PlayerScreenState();
}

class _PlayerScreenState extends ConsumerState<PlayerScreen> {
  bool _showLyrics = false;
  bool _showQueue = false;
  String? _lyricsForId;
  String? _lyrics;
  bool _lyricsLoading = false;

  MusicPlayerService get _service => ref.read(musicPlayerServiceProvider);

  @override
  Widget build(BuildContext context) {
    final listenable = ref.watch(musicStateListenableProvider);
    return Scaffold(
      backgroundColor: AppColors.darkBackground,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.keyboard_arrow_down_rounded, size: 30),
          onPressed: () => Navigator.of(context).maybePop(),
        ),
        title: const Text(
          'Now Playing',
          style: TextStyle(
            color: AppColors.darkTextPrimary,
            fontWeight: FontWeight.w600,
          ),
        ),
        actions: [
          IconButton(
            tooltip: 'Music band karo',
            onPressed: () async {
              await _service.stopAndClear();
              if (context.mounted) Navigator.of(context).maybePop();
            },
            icon: const Icon(Icons.close_rounded),
          ),
          IconButton(
            tooltip: 'Lyrics',
            onPressed: () => _toggleLyrics(listenable.value.currentSong),
            icon: Icon(
              Icons.lyrics_rounded,
              color: _showLyrics
                  ? AppColors.primaryPurple
                  : AppColors.darkTextPrimary,
            ),
          ),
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
      body: ValueListenableBuilder<MusicPlayerState>(
        valueListenable: listenable,
        builder: (context, state, _) {
          final song = state.currentSong;
          if (song == null) {
            return const Center(
              child: Text(
                'Koi gaana nahi chal raha',
                style: TextStyle(color: AppColors.darkTextMuted),
              ),
            );
          }
          if (_lyricsForId != song.id) {
            _lyricsForId = song.id;
            _lyrics = null;
            if (_showLyrics) _loadLyrics(song);
          }
          return SafeArea(
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(24, 8, 24, 32),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (!_showLyrics)
                    _artwork(song, state)
                  else
                    _lyricsPane(song, state),
                  const SizedBox(height: 22),
                  Text(
                    song.title,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      color: AppColors.darkTextPrimary,
                      fontSize: 22,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    song.artist,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      color: AppColors.darkTextSecondary,
                      fontSize: 15,
                    ),
                  ),
                  const SizedBox(height: 18),
                  _seekBar(state),
                  const SizedBox(height: 6),
                  _controls(state),
                  const SizedBox(height: 14),
                  _actionsRow(song, state),
                  if (state.error != null) ...[
                    const SizedBox(height: 14),
                    Text(
                      state.error!,
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        color: AppColors.errorRed,
                        fontSize: 13,
                      ),
                    ),
                  ],
                  const SizedBox(height: 18),
                  _queueSection(state),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _artwork(MusicSong song, MusicPlayerState state) {
    final url = song.largeThumbnail ?? song.thumbnailUrl;
    return AspectRatio(
      aspectRatio: 1,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(24),
        child: url == null
            ? Container(
                color: AppColors.darkCardElevated,
                child: const Icon(
                  Icons.music_note_rounded,
                  size: 90,
                  color: AppColors.softBlue,
                ),
              )
            : CachedNetworkImage(
                imageUrl: url,
                fit: BoxFit.cover,
                placeholder: (_, _) =>
                    Container(color: AppColors.darkCardElevated),
                errorWidget: (_, _, _) => Container(
                  color: AppColors.darkCardElevated,
                  child: const Icon(
                    Icons.music_note_rounded,
                    size: 90,
                    color: AppColors.softBlue,
                  ),
                ),
              ),
      ),
    );
  }

  Widget _lyricsPane(MusicSong song, MusicPlayerState state) {
    if (_lyricsLoading) {
      return const SizedBox(
        height: 320,
        child: Center(child: CircularProgressIndicator()),
      );
    }
    if (_lyrics == null || _lyrics!.isEmpty) {
      return SizedBox(
        height: 320,
        child: Center(
          child: Text(
            'Is gaane ke lyrics nahi mile',
            style: const TextStyle(color: AppColors.darkTextMuted),
          ),
        ),
      );
    }
    final lines = parseLyrics(_lyrics!);
    final hasTiming = lines.any((l) => l.time != null);
    final position = state.position;
    var activeIndex = -1;
    if (hasTiming) {
      for (var i = 0; i < lines.length; i++) {
        final t = lines[i].time;
        if (t != null && t <= position) activeIndex = i;
      }
    }
    return Container(
      height: 340,
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 12),
      decoration: BoxDecoration(
        color: AppColors.darkCard,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppColors.darkBorder),
      ),
      child: ListView.builder(
        itemCount: lines.length,
        itemBuilder: (context, index) {
          final line = lines[index];
          final active = index == activeIndex;
          return Padding(
            padding: const EdgeInsets.symmetric(vertical: 5, horizontal: 10),
            child: Text(
              line.text.isEmpty ? '♪' : line.text,
              style: TextStyle(
                color: active
                    ? AppColors.softBlue
                    : AppColors.darkTextSecondary,
                fontSize: active ? 18 : 15,
                fontWeight: active ? FontWeight.w800 : FontWeight.w500,
                height: 1.35,
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _seekBar(MusicPlayerState state) {
    final duration = state.effectiveDuration;
    final position = state.position;
    final maxMs = duration.inMilliseconds.toDouble();
    final value = position.inMilliseconds.clamp(0, maxMs).toDouble();
    return Column(
      children: [
        SliderTheme(
          data: SliderTheme.of(context).copyWith(
            trackHeight: 4,
            thumbShape: const RoundSliderThumbShape(enabledThumbRadius: 7),
            overlayShape: const RoundSliderOverlayShape(overlayRadius: 14),
            activeTrackColor: AppColors.primaryPurple,
            inactiveTrackColor: AppColors.darkBorder,
            thumbColor: AppColors.primaryPurple,
          ),
          child: Slider(
            value: maxMs <= 0 ? 0 : value,
            max: maxMs <= 0 ? 1 : maxMs,
            onChanged: maxMs <= 0
                ? null
                : (v) => _service.seek(Duration(milliseconds: v.toInt())),
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 4),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                _formatDuration(position),
                style: const TextStyle(
                  color: AppColors.darkTextSecondary,
                  fontSize: 12,
                ),
              ),
              Text(
                _formatDuration(duration),
                style: const TextStyle(
                  color: AppColors.darkTextSecondary,
                  fontSize: 12,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _controls(MusicPlayerState state) {
    final loading = state.isLoadingSong || state.isBuffering;
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceEvenly,
      children: [
        IconButton(
          tooltip: 'Shuffle',
          onPressed: () => _service.setShuffle(!state.shuffleEnabled),
          icon: Icon(
            Icons.shuffle_rounded,
            color: state.shuffleEnabled
                ? AppColors.primaryPurple
                : AppColors.darkTextSecondary,
          ),
        ),
        IconButton(
          tooltip: 'Previous',
          onPressed: _service.previous,
          icon: const Icon(
            Icons.skip_previous_rounded,
            size: 38,
            color: AppColors.darkTextPrimary,
          ),
        ),
        IconButton(
          tooltip: state.isPlaying ? 'Pause' : 'Play',
          onPressed: loading ? null : _service.togglePlay,
          icon: loading
              ? const SizedBox(
                  width: 44,
                  height: 44,
                  child: CircularProgressIndicator(strokeWidth: 3),
                )
              : Icon(
                  state.isPlaying
                      ? Icons.pause_circle_filled_rounded
                      : Icons.play_circle_fill_rounded,
                  size: 62,
                  color: AppColors.primaryPurple,
                ),
        ),
        IconButton(
          tooltip: 'Next',
          onPressed: () => _service.next(),
          icon: const Icon(
            Icons.skip_next_rounded,
            size: 38,
            color: AppColors.darkTextPrimary,
          ),
        ),
        IconButton(
          tooltip: 'Repeat',
          onPressed: _service.cycleRepeat,
          icon: Icon(
            state.repeatMode == LoopMode.one
                ? Icons.repeat_one_rounded
                : Icons.repeat_rounded,
            color: state.repeatMode == LoopMode.off
                ? AppColors.darkTextSecondary
                : AppColors.primaryPurple,
          ),
        ),
      ],
    );
  }

  Widget _actionsRow(MusicSong song, MusicPlayerState state) {
    final liked = state.isLiked(song.id);
    final downloaded = state.isDownloaded(song.id);
    final downloading = state.downloadProgress.containsKey(song.id);
    final progress = state.downloadProgress[song.id];

    final sleepLabel = switch (state.sleepMode) {
      SleepTimerMode.off => null,
      SleepTimerMode.minutes =>
        state.sleepEndsAt == null
            ? 'Timer'
            : '${state.sleepEndsAt!.difference(DateTime.now()).inMinutes + 1}m',
      SleepTimerMode.endOfTrack => 'End',
    };

    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceEvenly,
      children: [
        IconButton(
          tooltip: liked ? 'Liked se hatao' : 'Like karo',
          onPressed: () async {
            await _service.toggleLike(song);
            ref.invalidate(musicLikedProvider);
          },
          icon: Icon(
            liked ? Icons.favorite_rounded : Icons.favorite_border_rounded,
            color: liked ? AppColors.errorRed : AppColors.darkTextPrimary,
          ),
        ),
        IconButton(
          tooltip: downloaded
              ? 'Download ho chuka hai'
              : downloading
              ? 'Download ho raha hai...'
              : 'OXMI ke andar download karo',
          onPressed: downloaded || downloading
              ? null
              : () => _service.downloadSong(song),
          icon: downloading
              ? SizedBox(
                  width: 22,
                  height: 22,
                  child: CircularProgressIndicator(
                    strokeWidth: 2.4,
                    value: progress,
                    color: AppColors.softBlue,
                  ),
                )
              : Icon(
                  downloaded
                      ? Icons.download_done_rounded
                      : Icons.download_rounded,
                  color: downloaded
                      ? AppColors.onlineGreen
                      : AppColors.darkTextPrimary,
                ),
        ),
        TextButton.icon(
          onPressed: _showSleepSheet,
          icon: Icon(
            Icons.bedtime_rounded,
            color: state.sleepMode == SleepTimerMode.off
                ? AppColors.darkTextPrimary
                : AppColors.primaryPurple,
          ),
          label: Text(
            sleepLabel ?? 'Sleep',
            style: TextStyle(
              color: state.sleepMode == SleepTimerMode.off
                  ? AppColors.darkTextPrimary
                  : AppColors.primaryPurple,
              fontWeight: FontWeight.w600,
            ),
          ),
        ),
        IconButton(
          tooltip: 'Queue / Up Next',
          onPressed: () => setState(() => _showQueue = !_showQueue),
          icon: Icon(
            Icons.queue_music_rounded,
            color: _showQueue
                ? AppColors.primaryPurple
                : AppColors.darkTextPrimary,
          ),
        ),
      ],
    );
  }

  Widget _queueSection(MusicPlayerState state) {
    if (!_showQueue) return const SizedBox.shrink();
    final queue = state.queue;
    if (queue.isEmpty) return const SizedBox.shrink();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Padding(
          padding: EdgeInsets.only(bottom: 8),
          child: Text(
            'Up Next (suggestions)',
            style: TextStyle(
              color: AppColors.darkTextPrimary,
              fontSize: 16,
              fontWeight: FontWeight.w700,
            ),
          ),
        ),
        Container(
          decoration: BoxDecoration(
            color: AppColors.darkCard,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: AppColors.darkBorder),
          ),
          child: Column(
            children: [
              for (var i = 0; i < queue.length; i++) ...[
                SongTile(song: queue[i], onTap: () => _service.seekToIndex(i)),
                if (i < queue.length - 1)
                  const Divider(
                    height: 1,
                    indent: 78,
                    color: AppColors.darkBorder,
                  ),
              ],
            ],
          ),
        ),
      ],
    );
  }

  void _toggleLyrics(MusicSong? song) {
    setState(() => _showLyrics = !_showLyrics);
    if (_showLyrics && song != null) _loadLyrics(song);
  }

  Future<void> _loadLyrics(MusicSong song) async {
    if (_lyricsForId == song.id && (_lyrics != null || _lyricsLoading)) return;
    setState(() {
      _lyricsForId = song.id;
      _lyricsLoading = true;
    });
    try {
      final service = ref.read(lyricsServiceProvider);
      final text = await service.lyricsFor(song);
      if (!mounted) return;
      setState(() {
        if (_lyricsForId == song.id) _lyrics = text;
        _lyricsLoading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() => _lyricsLoading = false);
    }
  }

  void _showSleepSheet() {
    final state = _service.state;
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: AppColors.darkCard,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(22)),
      ),
      builder: (sheetContext) {
        Widget option({
          required IconData icon,
          required String title,
          required String subtitle,
          required bool selected,
          required VoidCallback onTap,
        }) {
          return ListTile(
            leading: Icon(
              icon,
              color: selected
                  ? AppColors.primaryPurple
                  : AppColors.darkTextSecondary,
            ),
            title: Text(
              title,
              style: const TextStyle(
                color: AppColors.darkTextPrimary,
                fontWeight: FontWeight.w600,
              ),
            ),
            subtitle: Text(
              subtitle,
              style: const TextStyle(color: AppColors.darkTextMuted),
            ),
            trailing: selected
                ? const Icon(
                    Icons.check_circle_rounded,
                    color: AppColors.primaryPurple,
                  )
                : null,
            onTap: onTap,
          );
        }

        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 18, 16, 24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Sleep timer',
                  style: TextStyle(
                    color: AppColors.darkTextPrimary,
                    fontSize: 18,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 4),
                const Text(
                  'Timer khatam hone par music band ho jayega.',
                  style: TextStyle(color: AppColors.darkTextMuted),
                ),
                const SizedBox(height: 10),
                option(
                  icon: Icons.timer_off_rounded,
                  title: 'Off',
                  subtitle: 'Sleep timer band',
                  selected: state.sleepMode == SleepTimerMode.off,
                  onTap: () {
                    _service.setSleepTimer(SleepTimerMode.off);
                    Navigator.pop(sheetContext);
                  },
                ),
                for (final minutes in [15, 30, 45, 60])
                  option(
                    icon: Icons.bedtime_rounded,
                    title: '$minutes minutes',
                    subtitle: '$minutes minute baad band hoga',
                    selected:
                        state.sleepMode == SleepTimerMode.minutes &&
                        state.sleepEndsAt != null &&
                        state.sleepEndsAt!
                                .difference(DateTime.now())
                                .inMinutes >=
                            minutes - 1,
                    onTap: () {
                      _service.setSleepTimer(
                        SleepTimerMode.minutes,
                        minutes: minutes,
                      );
                      Navigator.pop(sheetContext);
                    },
                  ),
                option(
                  icon: Icons.music_note_rounded,
                  title: 'End of track',
                  subtitle: 'Ye gaana khatam hote hi band hoga',
                  selected: state.sleepMode == SleepTimerMode.endOfTrack,
                  onTap: () {
                    _service.setSleepTimer(SleepTimerMode.endOfTrack);
                    Navigator.pop(sheetContext);
                  },
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  String _formatDuration(Duration d) {
    final m = d.inMinutes;
    final s = (d.inSeconds % 60).toString().padLeft(2, '0');
    return '$m:$s';
  }
}
