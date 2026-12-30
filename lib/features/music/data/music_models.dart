/// Models for the OXMI Music system (Meld-style, inside OXMI CHAT).
library;

/// A single playable song (YouTube Music video id based).
class MusicSong {
  const MusicSong({
    required this.id,
    required this.title,
    required this.artist,
    this.album,
    this.durationSeconds,
    this.thumbnailUrl,
    this.explicit = false,
  });

  /// YouTube video id.
  final String id;
  final String title;
  final String artist;
  final String? album;
  final int? durationSeconds;
  final String? thumbnailUrl;
  final bool explicit;

  /// High-res thumbnail (YouTube Music thumbnails support =w544-h544).
  String? get largeThumbnail {
    final url = thumbnailUrl;
    if (url == null || url.isEmpty) return null;
    return url
        .replaceAll(RegExp(r'=w\d+-h\d+'), '=w544-h544')
        .replaceAll(RegExp(r'=s\d+'), '=s544');
  }

  String get durationLabel {
    final d = durationSeconds;
    if (d == null || d <= 0) return '';
    final m = d ~/ 60;
    final s = (d % 60).toString().padLeft(2, '0');
    return '$m:$s';
  }

  MusicSong copyWith({
    String? title,
    String? artist,
    String? album,
    int? durationSeconds,
    String? thumbnailUrl,
  }) {
    return MusicSong(
      id: id,
      title: title ?? this.title,
      artist: artist ?? this.artist,
      album: album ?? this.album,
      durationSeconds: durationSeconds ?? this.durationSeconds,
      thumbnailUrl: thumbnailUrl ?? this.thumbnailUrl,
      explicit: explicit,
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'title': title,
    'artist': artist,
    'album': album,
    'durationSeconds': durationSeconds,
    'thumbnailUrl': thumbnailUrl,
    'explicit': explicit,
  };

  factory MusicSong.fromJson(Map<String, dynamic> json) => MusicSong(
    id: json['id'] as String,
    title: (json['title'] as String?) ?? '',
    artist: (json['artist'] as String?) ?? 'Unknown Artist',
    album: json['album'] as String?,
    durationSeconds: (json['durationSeconds'] as num?)?.toInt(),
    thumbnailUrl: json['thumbnailUrl'] as String?,
    explicit: (json['explicit'] as bool?) ?? false,
  );

  @override
  bool operator ==(Object other) => other is MusicSong && other.id == id;

  @override
  int get hashCode => id.hashCode;
}

/// A resolved audio stream for playback / download.
class MusicStream {
  const MusicStream({
    required this.url,
    required this.mimeType,
    this.bitrate,
    this.contentLength,
    this.expiresAt,
    this.headers = const {},
    this.requireBoundedRange = false,
    this.rangeChunkSizeBytes = 0,
    this.useRangeChunks = false,
  });

  final String url;
  final String mimeType;
  final int? bitrate;
  final int? contentLength;
  final DateTime? expiresAt;

  /// Stream fetch ke liye zaroori headers (User-Agent / Origin / Referer).
  /// YouTube ke tokenized URLs bina sahi UA ke 403 dete hain, isliye
  /// playback aur download dono me ye headers lagte hain.
  final Map<String, String> headers;

  /// Meld ki tarah bounded-range streams: URL sirf chhote bounded
  /// Range chunks me maanga ja sakta hai (poora ek saath nahi).
  final bool requireBoundedRange;
  final int rangeChunkSizeBytes;
  final bool useRangeChunks;

  bool get isExpired => expiresAt != null && DateTime.now().isAfter(expiresAt!);
}

/// A song downloaded inside OXMI CHAT (stored in app documents/music).
class DownloadedSong {
  const DownloadedSong({
    required this.song,
    required this.filePath,
    required this.downloadedAt,
    this.fileSizeBytes,
  });

  final MusicSong song;
  final String filePath;
  final DateTime downloadedAt;
  final int? fileSizeBytes;

  Map<String, dynamic> toJson() => {
    'song': song.toJson(),
    'filePath': filePath,
    'downloadedAt': downloadedAt.toIso8601String(),
    'fileSizeBytes': fileSizeBytes,
  };

  factory DownloadedSong.fromJson(Map<String, dynamic> json) => DownloadedSong(
    song: MusicSong.fromJson((json['song'] as Map).cast<String, dynamic>()),
    filePath: json['filePath'] as String,
    downloadedAt:
        DateTime.tryParse(json['downloadedAt'] as String? ?? '') ??
        DateTime.now(),
    fileSizeBytes: (json['fileSizeBytes'] as num?)?.toInt(),
  );
}

/// One home shelf/section on the Music home (Meld-style suggestions).
class MusicSection {
  const MusicSection({required this.title, required this.songs});

  final String title;
  final List<MusicSong> songs;
}

/// Sleep timer modes (Meld-style).
enum SleepTimerMode { off, minutes, endOfTrack }

extension SleepTimerModeLabel on SleepTimerMode {
  String get label => switch (this) {
    SleepTimerMode.off => 'Off',
    SleepTimerMode.minutes => 'Timer',
    SleepTimerMode.endOfTrack => 'End of track',
  };
}
