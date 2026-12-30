import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../data/music_models.dart';
import '../data/music_player_service.dart';
import '../presentation/music_providers.dart';
import '../presentation/player_screen.dart';

/// Small always-visible player bar shown above the bottom navigation
/// while a song is loaded (Meld-style mini player).
class MusicMiniPlayer extends ConsumerWidget {
  const MusicMiniPlayer({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final listenable = ref.watch(musicStateListenableProvider);
    return ValueListenableBuilder<MusicPlayerState>(
      valueListenable: listenable,
      builder: (context, state, _) {
        final song = state.currentSong;
        if (song == null) return const SizedBox.shrink();
        final service = ref.read(musicPlayerServiceProvider);
        final duration = state.effectiveDuration;
        final progress = duration == Duration.zero
            ? 0.0
            : (state.position.inMilliseconds / duration.inMilliseconds).clamp(
                0.0,
                1.0,
              );

        return Container(
          decoration: const BoxDecoration(
            color: AppColors.darkCard,
            border: Border(top: BorderSide(color: AppColors.darkBorder)),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              LinearProgressIndicator(
                value: progress,
                minHeight: 2.5,
                backgroundColor: AppColors.darkBorder,
                valueColor: const AlwaysStoppedAnimation<Color>(
                  AppColors.primaryPurple,
                ),
              ),
              ListTile(
                dense: true,
                contentPadding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 2,
                ),
                leading: ClipRRect(
                  borderRadius: BorderRadius.circular(8),
                  child: song.thumbnailUrl == null
                      ? Container(
                          width: 44,
                          height: 44,
                          color: AppColors.darkCardElevated,
                          child: const Icon(
                            Icons.music_note_rounded,
                            color: AppColors.softBlue,
                          ),
                        )
                      : CachedNetworkImage(
                          imageUrl: song.thumbnailUrl!,
                          width: 44,
                          height: 44,
                          fit: BoxFit.cover,
                          placeholder: (_, _) => Container(
                            width: 44,
                            height: 44,
                            color: AppColors.darkCardElevated,
                          ),
                          errorWidget: (_, _, _) => Container(
                            width: 44,
                            height: 44,
                            color: AppColors.darkCardElevated,
                            child: const Icon(
                              Icons.music_note_rounded,
                              color: AppColors.softBlue,
                            ),
                          ),
                        ),
                ),
                title: Text(
                  song.title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: AppColors.darkTextPrimary,
                    fontWeight: FontWeight.w600,
                    fontSize: 14,
                  ),
                ),
                subtitle: Text(
                  song.artist,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: AppColors.darkTextSecondary,
                    fontSize: 12,
                  ),
                ),
                trailing: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    IconButton(
                      tooltip: state.isPlaying ? 'Pause' : 'Play',
                      onPressed: state.isLoadingSong
                          ? null
                          : () => service.togglePlay(),
                      icon: state.isLoadingSong || state.isBuffering
                          ? const SizedBox(
                              width: 24,
                              height: 24,
                              child: CircularProgressIndicator(
                                strokeWidth: 2.4,
                                color: AppColors.softBlue,
                              ),
                            )
                          : Icon(
                              state.isPlaying
                                  ? Icons.pause_circle_filled_rounded
                                  : Icons.play_circle_fill_rounded,
                              size: 34,
                              color: AppColors.primaryPurple,
                            ),
                    ),
                    IconButton(
                      tooltip: 'Next',
                      onPressed: () => service.next(),
                      icon: const Icon(
                        Icons.skip_next_rounded,
                        color: AppColors.darkTextPrimary,
                      ),
                    ),
                    IconButton(
                      tooltip: 'Music band karo',
                      onPressed: () => service.stopAndClear(),
                      icon: const Icon(
                        Icons.close_rounded,
                        color: AppColors.darkTextSecondary,
                      ),
                    ),
                  ],
                ),
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder: (_) => const PlayerScreen(),
                    ),
                  );
                },
              ),
            ],
          ),
        );
      },
    );
  }
}

/// One song row used in search results, shelves, downloads and queue.
class SongTile extends ConsumerWidget {
  const SongTile({
    super.key,
    required this.song,
    this.onTap,
    this.trailing,
    this.subtitle,
    this.showDownloadState = true,
  });

  final MusicSong song;
  final VoidCallback? onTap;
  final Widget? trailing;
  final String? subtitle;
  final bool showDownloadState;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final listenable = ref.watch(musicStateListenableProvider);
    return ValueListenableBuilder<MusicPlayerState>(
      valueListenable: listenable,
      builder: (context, state, _) {
        final isCurrent = state.currentSong?.id == song.id;
        final isDownloaded = state.isDownloaded(song.id);
        final progress = state.downloadProgress[song.id];
        final downloading = state.downloadProgress.containsKey(song.id);

        return ListTile(
          contentPadding: const EdgeInsets.symmetric(
            horizontal: 16,
            vertical: 2,
          ),
          leading: ClipRRect(
            borderRadius: BorderRadius.circular(10),
            child: song.thumbnailUrl == null
                ? Container(
                    width: 50,
                    height: 50,
                    color: AppColors.darkCardElevated,
                    child: const Icon(
                      Icons.music_note_rounded,
                      color: AppColors.softBlue,
                    ),
                  )
                : CachedNetworkImage(
                    imageUrl: song.thumbnailUrl!,
                    width: 50,
                    height: 50,
                    fit: BoxFit.cover,
                    placeholder: (_, _) => Container(
                      width: 50,
                      height: 50,
                      color: AppColors.darkCardElevated,
                    ),
                    errorWidget: (_, _, _) => Container(
                      width: 50,
                      height: 50,
                      color: AppColors.darkCardElevated,
                      child: const Icon(
                        Icons.music_note_rounded,
                        color: AppColors.softBlue,
                      ),
                    ),
                  ),
          ),
          title: Text(
            song.title,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              color: isCurrent ? AppColors.softBlue : AppColors.darkTextPrimary,
              fontWeight: FontWeight.w600,
              fontSize: 14.5,
            ),
          ),
          subtitle: Text(
            subtitle ??
                [
                  if (song.artist.isNotEmpty) song.artist,
                  if (song.durationLabel.isNotEmpty) song.durationLabel,
                ].join(' • '),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
              color: AppColors.darkTextSecondary,
              fontSize: 12.5,
            ),
          ),
          trailing:
              trailing ??
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (downloading)
                    SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(
                        strokeWidth: 2.2,
                        value: progress,
                        color: AppColors.softBlue,
                      ),
                    )
                  else if (showDownloadState && isDownloaded)
                    const Icon(
                      Icons.download_done_rounded,
                      size: 20,
                      color: AppColors.onlineGreen,
                    ),
                  if (isCurrent && (state.isPlaying || state.isBuffering))
                    const Padding(
                      padding: EdgeInsets.only(left: 8),
                      child: Icon(
                        Icons.equalizer_rounded,
                        size: 20,
                        color: AppColors.primaryPurple,
                      ),
                    ),
                ],
              ),
          onTap: onTap,
        );
      },
    );
  }
}
