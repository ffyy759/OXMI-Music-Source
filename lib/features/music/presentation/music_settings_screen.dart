import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../data/music_store.dart';
import 'music_providers.dart';

/// ONLY the important music-player settings (no Meld clutter):
/// audio quality, automatic suggestions, sleep timer default,
/// download behaviour and lyrics toggle.
class MusicSettingsScreen extends ConsumerStatefulWidget {
  const MusicSettingsScreen({super.key});

  @override
  ConsumerState<MusicSettingsScreen> createState() =>
      _MusicSettingsScreenState();
}

class _MusicSettingsScreenState extends ConsumerState<MusicSettingsScreen> {
  String _quality = 'auto';
  bool _autoRadio = true;
  int _sleepMinutes = 30;
  bool _wifiOnly = false;
  bool _showLyrics = true;
  int _downloadBytes = 0;
  int _downloadCount = 0;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final store = await ref.read(musicStoreProvider.future);
    final downloads = await store.downloads();
    if (!mounted) return;
    setState(() {
      _quality = store.audioQuality;
      _autoRadio = store.autoRadio;
      _sleepMinutes = store.sleepMinutes;
      _wifiOnly = store.wifiOnlyDownload;
      _showLyrics = store.showLyrics;
      _downloadCount = downloads.length;
      _downloadBytes = downloads.fold<int>(
        0,
        (sum, d) => sum + (d.fileSizeBytes ?? 0),
      );
      _loading = false;
    });
  }

  Future<void> _save(Future<void> Function(MusicStore store) action) async {
    final store = await ref.read(musicStoreProvider.future);
    await action(store);
    await ref.read(musicPlayerServiceProvider).refreshLibrary();
  }

  String get _qualityLabel => switch (_quality) {
    'high' => 'High (sabse saaf awaaz, zyada data)',
    'low' => 'Low (kam data kharch)',
    _ => 'Auto (best available)',
  };

  String _formatSize(int bytes) {
    if (bytes <= 0) return '0 MB';
    final mb = bytes / (1024 * 1024);
    return mb >= 1024
        ? '${(mb / 1024).toStringAsFixed(1)} GB'
        : '${mb.toStringAsFixed(1)} MB';
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.darkBackground,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        title: const Text(
          'Music settings',
          style: TextStyle(
            color: AppColors.darkTextPrimary,
            fontWeight: FontWeight.w800,
          ),
        ),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : ListView(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 32),
              children: [
                _card([
                  _tile(
                    icon: Icons.high_quality_rounded,
                    title: 'Audio quality',
                    subtitle: _qualityLabel,
                    onTap: () async {
                      final picked = await showDialog<String>(
                        context: context,
                        builder: (dialogContext) => SimpleDialog(
                          backgroundColor: AppColors.darkCard,
                          title: const Text(
                            'Audio quality',
                            style: TextStyle(color: AppColors.darkTextPrimary),
                          ),
                          children: [
                            for (final option in ['auto', 'high', 'low'])
                              SimpleDialogOption(
                                onPressed: () =>
                                    Navigator.pop(dialogContext, option),
                                child: Text(
                                  switch (option) {
                                    'high' => 'High',
                                    'low' => 'Low',
                                    _ => 'Auto',
                                  },
                                  style: const TextStyle(
                                    color: AppColors.darkTextPrimary,
                                  ),
                                ),
                              ),
                          ],
                        ),
                      );
                      if (picked == null) return;
                      setState(() => _quality = picked);
                      await _save((s) => s.setAudioQuality(picked));
                    },
                  ),
                  _divider(),
                  _switchTile(
                    icon: Icons.auto_awesome_rounded,
                    title: 'Automatic suggestions',
                    subtitle:
                        'Gaana khatam hone par Meld jaisi radio suggestions',
                    value: _autoRadio,
                    onChanged: (value) async {
                      setState(() => _autoRadio = value);
                      await _save((s) => s.setAutoRadio(value));
                    },
                  ),
                  _divider(),
                  _switchTile(
                    icon: Icons.lyrics_rounded,
                    title: 'Lyrics',
                    subtitle: 'Player me lyrics button dikhao',
                    value: _showLyrics,
                    onChanged: (value) async {
                      setState(() => _showLyrics = value);
                      await _save((s) => s.setShowLyrics(value));
                    },
                  ),
                ]),
                const SizedBox(height: 16),
                _card([
                  _tile(
                    icon: Icons.bedtime_rounded,
                    title: 'Sleep timer (default)',
                    subtitle: '$_sleepMinutes minutes',
                    onTap: () async {
                      final picked = await showDialog<int>(
                        context: context,
                        builder: (dialogContext) => SimpleDialog(
                          backgroundColor: AppColors.darkCard,
                          title: const Text(
                            'Sleep timer default',
                            style: TextStyle(color: AppColors.darkTextPrimary),
                          ),
                          children: [
                            for (final minutes in [15, 30, 45, 60])
                              SimpleDialogOption(
                                onPressed: () =>
                                    Navigator.pop(dialogContext, minutes),
                                child: Text(
                                  '$minutes minutes',
                                  style: const TextStyle(
                                    color: AppColors.darkTextPrimary,
                                  ),
                                ),
                              ),
                          ],
                        ),
                      );
                      if (picked == null) return;
                      setState(() => _sleepMinutes = picked);
                      await _save((s) => s.setSleepMinutes(picked));
                    },
                  ),
                ]),
                const SizedBox(height: 16),
                _card([
                  _switchTile(
                    icon: Icons.wifi_rounded,
                    title: 'Download sirf Wi-Fi par',
                    subtitle: 'Mobile data par download ruko',
                    value: _wifiOnly,
                    onChanged: (value) async {
                      setState(() => _wifiOnly = value);
                      await _save((s) => s.setWifiOnlyDownload(value));
                    },
                  ),
                  _divider(),
                  _tile(
                    icon: Icons.folder_rounded,
                    title: 'Downloads (OXMI ke andar)',
                    subtitle:
                        '$_downloadCount gaane • ${_formatSize(_downloadBytes)}',
                    onTap: null,
                  ),
                  _divider(),
                  ListTile(
                    leading: const Icon(
                      Icons.delete_sweep_rounded,
                      color: AppColors.errorRed,
                    ),
                    title: const Text(
                      'Saare downloads hatao',
                      style: TextStyle(
                        color: AppColors.errorRed,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    subtitle: const Text(
                      'OXMI ke andar save gaane delete ho jayenge',
                      style: TextStyle(color: AppColors.darkTextMuted),
                    ),
                    enabled: _downloadCount > 0,
                    onTap: () async {
                      final confirmed = await showDialog<bool>(
                        context: context,
                        builder: (dialogContext) => AlertDialog(
                          backgroundColor: AppColors.darkCard,
                          title: const Text(
                            'Downloads hata dein?',
                            style: TextStyle(color: AppColors.darkTextPrimary),
                          ),
                          content: const Text(
                            'Saare downloaded gaane OXMI se delete ho jayenge.',
                            style: TextStyle(
                              color: AppColors.darkTextSecondary,
                            ),
                          ),
                          actions: [
                            TextButton(
                              onPressed: () =>
                                  Navigator.pop(dialogContext, false),
                              child: const Text('Cancel'),
                            ),
                            TextButton(
                              onPressed: () =>
                                  Navigator.pop(dialogContext, true),
                              child: const Text(
                                'Hatao',
                                style: TextStyle(color: AppColors.errorRed),
                              ),
                            ),
                          ],
                        ),
                      );
                      if (confirmed != true) return;
                      await _save((s) => s.clearDownloads());
                      ref.invalidate(musicDownloadsProvider);
                      if (!mounted) return;
                      setState(() {
                        _downloadCount = 0;
                        _downloadBytes = 0;
                      });
                    },
                  ),
                ]),
                const SizedBox(height: 16),
                const Padding(
                  padding: EdgeInsets.symmetric(horizontal: 8),
                  child: Text(
                    'Downloads OXMI CHAT ke apne andar save hote hain — gallery ya dusre apps me nahi dikhte.',
                    style: TextStyle(
                      color: AppColors.darkTextMuted,
                      fontSize: 12.5,
                    ),
                  ),
                ),
              ],
            ),
    );
  }

  Widget _card(List<Widget> children) {
    return Container(
      decoration: BoxDecoration(
        color: AppColors.darkCard,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: AppColors.darkBorder),
      ),
      child: Column(children: children),
    );
  }

  Widget _divider() => const Divider(
    height: 1,
    indent: 56,
    endIndent: 16,
    color: AppColors.darkBorder,
  );

  Widget _tile({
    required IconData icon,
    required String title,
    required String subtitle,
    required VoidCallback? onTap,
  }) {
    return ListTile(
      leading: Icon(icon, color: AppColors.primaryPurple),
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
      trailing: onTap == null
          ? null
          : const Icon(
              Icons.chevron_right_rounded,
              color: AppColors.darkTextMuted,
            ),
      onTap: onTap,
    );
  }

  Widget _switchTile({
    required IconData icon,
    required String title,
    required String subtitle,
    required bool value,
    required ValueChanged<bool> onChanged,
  }) {
    return ListTile(
      leading: Icon(icon, color: AppColors.primaryPurple),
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
      trailing: Switch(
        value: value,
        activeThumbColor: AppColors.primaryPurple,
        onChanged: onChanged,
      ),
      onTap: () => onChanged(!value),
    );
  }
}
