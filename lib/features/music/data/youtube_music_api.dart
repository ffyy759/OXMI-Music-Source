import 'dart:convert';

import 'package:http/http.dart' as http;

import 'cipher_solver.dart';
import 'music_models.dart';
import 'native_stream_resolver.dart';
import 'potoken_engine.dart';

/// YouTube Music (Innertube) client — the same source Meld uses.
///
/// - Search + suggestions + home come from the WEB_REMIX client
///   (anonymous, no login needed).
/// - Audio streams Meld ke native engine (innertubex, Kotlin) se aate
///   hain — poToken + cipher + client fallback bilkul Meld jaisa.
///   Dart WebView chain sirf fallback hai.
/// - "Up Next / radio" comes from the `next` endpoint with a
///   `RDAMVM<videoId>` radio playlist — this is what powers
///   Meld-style automatic suggestions while a song plays.
class YoutubeMusicApi {
  YoutubeMusicApi({
    http.Client? client,
    this.poTokenEngine,
    this.cipherSolver,
    NativeStreamResolver? nativeResolver,
  }) : _client = client ?? http.Client(),
       _nativeResolver = nativeResolver ?? NativeStreamResolver();

  final http.Client _client;
  final NativeStreamResolver _nativeResolver;

  /// Meld-style poToken engine (hidden BotGuard WebView). Null ho to
  /// sirf purana direct client try hota hai (ab band hai, lekin fallback
  /// ke liye rakha hai).
  final PoTokenEngine? poTokenEngine;
  final CipherSolver? cipherSolver;

  String? _visitorData;

  static const String _apiKey = 'AIzaSyC9XL3ZjWddXya6X74dJoCTLtzo8qcPWY0';
  static const String _base = 'https://music.youtube.com/youtubei/v1';

  // Meld/innertubex ke exact clients (jar se verified).
  static const Map<String, dynamic> _webClient = {
    'clientName': 'WEB_REMIX',
    'clientVersion': '1.20260707.12.00',
    'hl': 'en',
    'gl': 'IN',
  };
  static const String _webUa =
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) '
      'Gecko/20100101 Firefox/140.0';
  static const String _webClientId = '67';

  static const Map<String, dynamic> _androidMusicClient = {
    'clientName': 'ANDROID_MUSIC',
    'clientVersion': '5.34.51',
    'hl': 'en',
    'gl': 'IN',
    'osName': 'Android',
    'osVersion': '11',
    'androidSdkVersion': 30,
  };
  static const String _androidMusicUa =
      'com.google.android.apps.youtube.music/5.34.51 (Linux; U; Android 11) gzip';
  static const String _androidMusicClientId = '21';

  static const Map<String, dynamic> _vrClient = {
    'clientName': 'ANDROID_VR',
    'clientVersion': '1.65.10',
    'deviceMake': 'Oculus',
    'deviceModel': 'Quest 3',
    'androidSdkVersion': 32,
    'osName': 'Android',
    'osVersion': '12L',
    'hl': 'en',
    'gl': 'IN',
  };
  static const String _vrUa =
      'com.google.android.apps.youtube.vr.oculus/1.65.10 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip';
  static const String _vrClientId = '28';

  /// Songs-only search filter (same params Meld uses).
  static const String _songsParams = 'EgWkaGF0b25nEAQAAAEAEAAQAxAA';

  Future<Map<String, dynamic>> _post(
    String path,
    Map<String, dynamic> body, {
    String userAgent = _webUa,
    String? clientId,
    String? clientVersion,
  }) async {
    final uri = Uri.parse('$_base/$path?key=$_apiKey&prettyPrint=false');
    final headers = <String, String>{
      'Content-Type': 'application/json',
      'User-Agent': userAgent,
      'Origin': 'https://music.youtube.com',
      'Referer': 'https://music.youtube.com/',
      'X-Origin': 'https://music.youtube.com',
    };
    if (clientId != null) headers['X-YouTube-Client-Name'] = clientId;
    if (clientVersion != null) {
      headers['X-YouTube-Client-Version'] = clientVersion;
    }
    // WEB_REMIX (loginSupported) ke liye Meld X-Goog-AuthUser: 0 bhejta hai.
    if (clientId == _webClientId) headers['X-Goog-AuthUser'] = '0';
    final response = await _client.post(
      uri,
      headers: headers,
      body: jsonEncode(body),
    );
    if (response.statusCode != 200) {
      throw Exception('YouTube Music request failed (${response.statusCode})');
    }
    return jsonDecode(response.body) as Map<String, dynamic>;
  }

  Map<String, dynamic> _context(Map<String, dynamic> client) => {
    'context': {'client': client},
  };

  // ---------------------------------------------------------------- search

  /// Search songs (Meld-style results).
  Future<List<MusicSong>> searchSongs(String query) async {
    final body = _context(_webClient)
      ..addAll({'query': query, 'params': _songsParams});
    final res = await _post('search', body);
    final songs = <MusicSong>[];
    final seen = <String>{};
    _walk(res, (node) {
      final renderer = node['musicResponsiveListItemRenderer'];
      if (renderer is Map) {
        final song = _songFromResponsive(renderer.cast<String, dynamic>());
        if (song != null && seen.add(song.id)) songs.add(song);
      }
    });
    return songs;
  }

  /// Live search suggestions while typing (Meld-style).
  Future<List<String>> searchSuggestions(String input) async {
    if (input.trim().isEmpty) return const [];
    final body = _context(_webClient)..addAll({'input': input});
    final res = await _post('music/get_search_suggestions', body);
    final out = <String>[];
    _walk(res, (node) {
      final renderer = node['searchSuggestionRenderer'];
      if (renderer is Map) {
        final runs = renderer['suggestion']?['runs'];
        if (runs is List && runs.isNotEmpty) {
          final text = runs
              .map((r) => (r as Map)['text']?.toString() ?? '')
              .join();
          if (text.trim().isNotEmpty && !out.contains(text)) out.add(text);
        }
      }
    });
    return out.take(10).toList();
  }

  // ------------------------------------------------------------------ home

  /// Music home shelves (Meld-style suggestions on the Music screen).
  Future<List<MusicSection>> homeSections() async {
    final body = _context(_webClient)..addAll({'browseId': 'FEmusic_home'});
    final res = await _post('browse', body);
    final sections = <MusicSection>[];

    // Carousel shelves carry a header title + mixed items.
    _walk(res, (node) {
      final shelf = node['musicCarouselShelfRenderer'];
      if (shelf is! Map) return;
      final shelfMap = shelf.cast<String, dynamic>();
      final title = _firstRunText(
        shelfMap['header']?['musicCarouselShelfBasicHeaderRenderer']?['title'],
      );
      if (title == null || title.isEmpty) return;
      final songs = <MusicSong>[];
      final seen = <String>{};
      final contents = shelfMap['contents'];
      if (contents is List) {
        for (final item in contents) {
          if (item is! Map) continue;
          final itemMap = item.cast<String, dynamic>();
          MusicSong? song;
          final twoRow = itemMap['musicTwoRowItemRenderer'];
          if (twoRow is Map) {
            song = _songFromTwoRow(twoRow.cast<String, dynamic>());
          }
          final responsive = itemMap['musicResponsiveListItemRenderer'];
          if (song == null && responsive is Map) {
            song = _songFromResponsive(responsive.cast<String, dynamic>());
          }
          if (song != null && seen.add(song.id)) songs.add(song);
        }
      }
      if (songs.isNotEmpty)
        sections.add(MusicSection(title: title, songs: songs));
    });

    if (sections.isEmpty) {
      // Fallback: one flat "Suggested for you" list from every song found.
      final all = <MusicSong>[];
      final seen = <String>{};
      _walk(res, (node) {
        final twoRow = node['musicTwoRowItemRenderer'];
        if (twoRow is Map) {
          final song = _songFromTwoRow(twoRow.cast<String, dynamic>());
          if (song != null && seen.add(song.id)) all.add(song);
        }
      });
      if (all.isNotEmpty) {
        sections.add(MusicSection(title: 'Suggested for you', songs: all));
      }
    }
    return sections.take(6).toList();
  }

  // ----------------------------------------------------------------- radio

  /// Automatic suggestions / radio for a song (Meld's Up Next).
  /// Returns similar songs to queue after the current one.
  Future<List<MusicSong>> radioFor(String videoId) async {
    final body = _context(_webClient)
      ..addAll({'videoId': videoId, 'playlistId': 'RDAMVM$videoId'});
    final res = await _post('next', body);
    final songs = <MusicSong>[];
    final seen = <String>{};
    _walk(res, (node) {
      final panel = node['playlistPanelVideoRenderer'];
      if (panel is Map) {
        final song = _songFromPanel(panel.cast<String, dynamic>());
        if (song != null && seen.add(song.id)) songs.add(song);
      }
    });
    // Drop the seed song itself from the front if present.
    songs.removeWhere((s) => s.id == videoId);
    return songs;
  }

  /// Lyrics browse endpoint for a song, if YouTube Music has one.
  ///
  /// Meld reads this from the watch-next tabs:
  /// `singleColumnMusicWatchNextResultsRenderer.tabbedRenderer
  /// .watchNextTabbedResultsRenderer.tabs[1].tabRenderer.endpoint
  /// .browseEndpoint` (tabs[2] is "related" — used for radio too).
  Future<String?> lyricsBrowseIdFor(String videoId) async {
    try {
      final body = _context(_webClient)..addAll({'videoId': videoId});
      final res = await _post('next', body);
      // Exact Meld path first.
      try {
        final tabs =
            res['contents']?['singleColumnMusicWatchNextResultsRenderer']?['tabbedRenderer']?['watchNextTabbedResultsRenderer']?['tabs'];
        if (tabs is List && tabs.length > 1) {
          final endpoint =
              tabs[1]['tabRenderer']?['endpoint']?['browseEndpoint'];
          final id = endpoint?['browseId']?.toString();
          if (id != null && id.isNotEmpty) return id;
        }
      } catch (_) {}
      // Fallback: any LYRICS browse endpoint anywhere in the response.
      String? found;
      _walk(res, (node) {
        if (found != null) return;
        final endpoint = node['browseEndpoint'];
        if (endpoint is Map) {
          final id = endpoint['browseId']?.toString() ?? '';
          if (id.contains('LYRICS')) found = id;
        }
      });
      return found;
    } catch (_) {
      return null;
    }
  }

  /// "Related" browse endpoint (Meld tabs[2]) — songs similar to this one.
  Future<String?> relatedBrowseIdFor(String videoId) async {
    try {
      final body = _context(_webClient)..addAll({'videoId': videoId});
      final res = await _post('next', body);
      final tabs =
          res['contents']?['singleColumnMusicWatchNextResultsRenderer']?['tabbedRenderer']?['watchNextTabbedResultsRenderer']?['tabs'];
      if (tabs is List && tabs.length > 2) {
        final endpoint = tabs[2]['tabRenderer']?['endpoint']?['browseEndpoint'];
        final id = endpoint?['browseId']?.toString();
        if (id != null && id.isNotEmpty) return id;
      }
    } catch (_) {}
    return null;
  }

  /// Browse a "related" page and collect every song in it.
  Future<List<MusicSong>> relatedSongs(String browseId) async {
    final body = _context(_webClient)..addAll({'browseId': browseId});
    final res = await _post('browse', body);
    final songs = <MusicSong>[];
    final seen = <String>{};
    _walk(res, (node) {
      final twoRow = node['musicTwoRowItemRenderer'];
      if (twoRow is Map) {
        final song = _songFromTwoRow(twoRow.cast<String, dynamic>());
        if (song != null && seen.add(song.id)) songs.add(song);
      }
      final responsive = node['musicResponsiveListItemRenderer'];
      if (responsive is Map) {
        final song = _songFromResponsive(responsive.cast<String, dynamic>());
        if (song != null && seen.add(song.id)) songs.add(song);
      }
    });
    return songs;
  }

  /// Plain (untimed) lyrics text for a browse id.
  Future<String?> lyricsFor(String browseId) async {
    final body = _context(_webClient)..addAll({'browseId': browseId});
    final res = await _post('browse', body);
    String? text;
    _walk(res, (node) {
      if (text != null) return;
      final shelf = node['musicDescriptionShelfRenderer'];
      if (shelf is Map) {
        final runs = shelf['description']?['runs'];
        if (runs is List && runs.isNotEmpty) {
          text = runs.map((r) => (r as Map)['text']?.toString() ?? '').join();
        }
      }
    });
    final trimmed = text?.trim();
    return (trimmed == null || trimmed.isEmpty) ? null : trimmed;
  }

  // ---------------------------------------------------------------- stream

  /// visitorData (poToken session binding ke liye). Browse response ke
  /// responseContext se milta hai; ek baar cache ho jata hai.
  Future<String?> _getVisitorData() async {
    final cached = _visitorData;
    if (cached != null && cached.isNotEmpty) return cached;
    try {
      final body = _context(_webClient)..addAll({'browseId': 'FEmusic_home'});
      final res = await _post(
        'browse',
        body,
        userAgent: _webUa,
        clientId: _webClientId,
        clientVersion: _webClient['clientVersion'] as String,
      );
      final vd = res['responseContext']?['visitorData']?.toString();
      if (vd != null && vd.isNotEmpty) {
        _visitorData = vd;
        return vd;
      }
    } catch (_) {}
    return null;
  }

  /// Ek player request. [poToken] null ho to bina token ke (fallback).
  Future<Map<String, dynamic>> _playerRequest({
    required String videoId,
    required Map<String, dynamic> client,
    required String userAgent,
    required String clientId,
    required String clientVersion,
    String? poToken,
  }) {
    final body = <String, dynamic>{
      'context': {'client': client},
      'videoId': videoId,
      'playbackContext': {
        'contentPlaybackContext': {'vis': 0, 'splay': false},
      },
      'racyCheckOk': true,
      'contentCheckOk': true,
    };
    if (poToken != null && poToken.isNotEmpty) {
      body['serviceIntegrityDimensions'] = {'poToken': poToken};
    }
    return _post(
      'player',
      body,
      userAgent: userAgent,
      clientId: clientId,
      clientVersion: clientVersion,
    );
  }

  /// Player response se playable audio format chunna + URL banana.
  /// - `url` wale formats seedha use hote hain (n param solve karke).
  /// - `signatureCipher` wale formats cipher solver se descramble hote hain.
  /// - Streaming token (videoId-bound) URL me `pot=` lagta hai.
  Future<MusicStream?> _streamFromPlayerResponse(
    Map<String, dynamic> res, {
    required String videoId,
    required String quality,
    required String userAgent,
    String? streamingToken,
  }) async {
    final status = res['playabilityStatus']?['status']?.toString();
    if (status != null && status != 'OK') return null;
    final streaming = res['streamingData'] as Map?;
    if (streaming == null) return null;

    final formats = <Map<String, dynamic>>[];
    void collect(dynamic list) {
      if (list is List) {
        for (final f in list) {
          if (f is Map) formats.add(f.cast<String, dynamic>());
        }
      }
    }

    collect(streaming['adaptiveFormats']);
    collect(streaming['formats']);
    var audios = formats
        .where((f) => (f['mimeType']?.toString() ?? '').startsWith('audio/'))
        .toList();
    if (audios.isEmpty) return null;
    int bitrateOf(Map<String, dynamic> f) =>
        (f['bitrate'] as num?)?.toInt() ?? 0;
    audios.sort((a, b) => bitrateOf(b).compareTo(bitrateOf(a)));

    final headers = <String, String>{
      'User-Agent': userAgent,
      'Origin': 'https://music.youtube.com',
      'Referer': 'https://music.youtube.com/',
    };
    final expiresSecs = (streaming['expiresInSeconds'] as num?)?.toInt();
    final expiresAt = expiresSecs == null
        ? null
        : DateTime.now().add(Duration(seconds: expiresSecs));

    // Best se worst try karo jab tak ek playable URL na ban jaye.
    final ordered = quality == 'low' ? audios.reversed.toList() : audios;
    for (final format in ordered) {
      String? url;
      final cipher = format['signatureCipher']?.toString();
      final plainUrl = format['url']?.toString();
      try {
        if (cipher != null && cipher.isNotEmpty && cipherSolver != null) {
          url = await cipherSolver!.descrambleUrl(
            plainUrl: plainUrl ?? '',
            signatureCipher: cipher,
            videoId: videoId,
          );
        } else if (plainUrl != null && plainUrl.isNotEmpty) {
          url = plainUrl;
          // n param hai to solver se solve karke replace karo.
          final nParam = Uri.tryParse(url)?.queryParameters['n'];
          if (nParam != null && nParam.isNotEmpty && cipherSolver != null) {
            url = await cipherSolver!.descrambleUrl(
              plainUrl: url,
              videoId: videoId,
            );
          }
        }
      } catch (_) {
        url = null;
      }
      if (url == null || url.isEmpty) continue;
      if (streamingToken != null &&
          streamingToken.isNotEmpty &&
          !url.contains('pot=')) {
        final sep = url.contains('?') ? '&' : '?';
        url = '$url${sep}pot=$streamingToken';
      }
      return MusicStream(
        url: url,
        mimeType: format['mimeType']?.toString() ?? 'audio/mp4',
        bitrate: bitrateOf(format),
        contentLength: (format['contentLength'] as num?)?.toInt(),
        expiresAt: expiresAt,
        headers: headers,
      );
    }
    return null;
  }

  /// Resolve a playable/downloadable audio stream URL for [videoId].
  ///
  /// Meld ki tarah chain:
  ///   1. WEB_REMIX + poToken (playerRequest token visitorData par,
  ///      streaming token videoId par `pot=` me).
  ///   2. ANDROID_MUSIC + poToken (fallback).
  ///   3. ANDROID_VR direct (purana fallback, ab aksar band rehta hai).
  ///
  /// [quality] honours the OXMI Music setting: 'low' picks the smallest
  /// audio format; 'auto'/'high' pick the best available bitrate.
  Future<MusicStream> streamFor(
    String videoId, {
    String quality = 'auto',
  }) async {
    // 0) Meld ka native engine pehle (Kotlin innertubex + BotGuard).
    // Native side stream ko asal me verify karke deta hai; fail ho to
    // asal error aata hai — Dart fallback try hota hai, aur agar wo bhi
    // fail ho to native ki asal wajah user ko dikhayi jati hai.
    String? nativeError;
    try {
      final native = await _nativeResolver.resolve(videoId, quality: quality);
      if (native != null) return native;
    } catch (e) {
      nativeError = e.toString();
    }

    final engine = poTokenEngine;
    if (engine != null) {
      final visitorData = await _getVisitorData();
      if (visitorData != null && visitorData.isNotEmpty) {
        // Streaming pot ek baar per session mint hota hai; player pot
        // har videoId par. Engine dono cache karta hai.
        String? playerRequestToken;
        String? streamingToken;
        try {
          playerRequestToken = await engine.tokenFor(visitorData);
          streamingToken = await engine.tokenFor(videoId);
        } catch (_) {
          playerRequestToken = null;
          streamingToken = null;
        }
        if (playerRequestToken != null && playerRequestToken.isNotEmpty) {
          // 1) WEB_REMIX + token
          try {
            final res = await _playerRequest(
              videoId: videoId,
              client: _webClient,
              userAgent: _webUa,
              clientId: _webClientId,
              clientVersion: _webClient['clientVersion'] as String,
              poToken: playerRequestToken,
            );
            final stream = await _streamFromPlayerResponse(
              res,
              videoId: videoId,
              quality: quality,
              userAgent: _webUa,
              streamingToken: streamingToken,
            );
            if (stream != null) return stream;
          } catch (_) {}
          // 2) ANDROID_MUSIC + token
          try {
            final res = await _playerRequest(
              videoId: videoId,
              client: _androidMusicClient,
              userAgent: _androidMusicUa,
              clientId: _androidMusicClientId,
              clientVersion: _androidMusicClient['clientVersion'] as String,
              poToken: playerRequestToken,
            );
            final stream = await _streamFromPlayerResponse(
              res,
              videoId: videoId,
              quality: quality,
              userAgent: _androidMusicUa,
              streamingToken: streamingToken,
            );
            if (stream != null) return stream;
          } catch (_) {}
        }
      }
    }

    // 3) Fallback: ANDROID_VR direct (bina token).
    final res = await _playerRequest(
      videoId: videoId,
      client: _vrClient,
      userAgent: _vrUa,
      clientId: _vrClientId,
      clientVersion: _vrClient['clientVersion'] as String,
    );
    final status = res['playabilityStatus']?['status']?.toString();
    final stream = await _streamFromPlayerResponse(
      res,
      videoId: videoId,
      quality: quality,
      userAgent: _vrUa,
    );
    if (stream != null) return stream;
    final reason =
        res['playabilityStatus']?['reason']?.toString() ??
        status ??
        'UNPLAYABLE';
    if (nativeError != null) {
      throw Exception('Song play nahi ho paya ($nativeError)');
    }
    throw Exception('This song cannot be played right now ($reason)');
  }

  // -------------------------------------------------------------- parsing

  void _walk(dynamic node, void Function(Map<String, dynamic>) visit) {
    if (node is Map) {
      visit(node.cast<String, dynamic>());
      for (final value in node.values) {
        _walk(value, visit);
      }
    } else if (node is List) {
      for (final value in node) {
        _walk(value, visit);
      }
    }
  }

  String? _firstRunText(dynamic textObj) {
    final runs = textObj?['runs'];
    if (runs is List && runs.isNotEmpty) {
      return runs.first['text']?.toString();
    }
    return textObj?['simpleText']?.toString();
  }

  String _allRunsText(dynamic textObj) {
    final runs = textObj?['runs'];
    if (runs is List) {
      return runs.map((r) => (r as Map)['text']?.toString() ?? '').join();
    }
    return textObj?['simpleText']?.toString() ?? '';
  }

  /// Artist names from runs, skipping separators (" • ", ", " etc.).
  String _artistsFromRuns(dynamic runsObj) {
    final runs = runsObj?['runs'];
    if (runs is! List) return '';
    final names = <String>[];
    for (final r in runs) {
      if (r is! Map) continue;
      final text = r['text']?.toString() ?? '';
      if (text.trim() == '•' || text.trim() == ',' || text.trim().isEmpty) {
        continue;
      }
      // Separator runs like " • " contain only punctuation/space.
      if (RegExp(r'^[\s•·,]+$').hasMatch(text)) continue;
      names.add(text.trim());
    }
    return names.join(', ');
  }

  String? _bestThumbnail(dynamic thumbnailObj) {
    String? best;
    var bestWidth = -1;
    void scan(dynamic node) {
      if (node is Map) {
        final url = node['url']?.toString();
        final width = (node['width'] as num?)?.toInt() ?? 0;
        if (url != null && width > bestWidth) {
          bestWidth = width;
          best = url;
        }
        node.values.forEach(scan);
      } else if (node is List) {
        node.forEach(scan);
      }
    }

    scan(thumbnailObj);
    return best;
  }

  int? _parseDurationText(String text) {
    final parts = text.trim().split(':');
    if (parts.length < 2 || parts.length > 3) return null;
    var total = 0;
    for (final p in parts) {
      final n = int.tryParse(p.trim());
      if (n == null) return null;
      total = total * 60 + n;
    }
    return total;
  }

  String? _videoIdFromEndpoint(dynamic endpoint) {
    if (endpoint is Map) {
      final direct = endpoint['watchEndpoint']?['videoId']?.toString();
      if (direct != null && direct.isNotEmpty) return direct;
      final play =
          endpoint['musicPlayButtonRenderer']?['playNavigationEndpoint']?['watchEndpoint']?['videoId']
              ?.toString();
      if (play != null && play.isNotEmpty) return play;
    }
    return null;
  }

  MusicSong? _songFromResponsive(Map<String, dynamic> renderer) {
    try {
      final flex = renderer['flexColumns'];
      if (flex is! List || flex.isEmpty) return null;

      String? videoId =
          renderer['playlistItemData']?['videoId']?.toString() ??
          _videoIdFromEndpoint(renderer['navigationEndpoint']) ??
          _videoIdFromEndpoint(renderer['overlay']);
      final titleCol =
          flex.first['musicResponsiveListItemFlexColumnRenderer']['text'];
      final title = _firstRunText(titleCol);
      videoId ??= _videoIdFromEndpoint(
        titleCol?['runs']?.first?['navigationEndpoint'],
      );
      if (videoId == null || videoId.isEmpty || title == null) return null;

      var artist = '';
      String? album;
      int? duration;
      if (flex.length > 1) {
        final second = flex[1]['musicResponsiveListItemFlexColumnRenderer'];
        final runs = second?['text']?['runs'];
        artist = _artistsFromRuns(second?['text']);
        if (runs is List) {
          for (final r in runs) {
            if (r is Map) {
              final text = r['text']?.toString() ?? '';
              final parsed = _parseDurationText(text);
              if (parsed != null) duration = parsed;
            }
          }
        }
        // Album run carries an album browse endpoint.
        if (runs is List) {
          for (final r in runs) {
            if (r is Map &&
                r['navigationEndpoint']?['browseEndpoint']?['browseId']
                        ?.toString()
                        .startsWith('MPREb_') ==
                    true) {
              album = r['text']?.toString();
            }
          }
        }
      }
      // Duration often sits in its own column.
      for (final col in flex) {
        final text = _allRunsText(
          col['musicResponsiveListItemFlexColumnRenderer']?['text'],
        );
        final parsed = _parseDurationText(text);
        if (parsed != null && text.trim().split(':').length >= 2) {
          duration ??= parsed;
        }
      }

      return MusicSong(
        id: videoId,
        title: title,
        artist: artist.isEmpty ? 'Unknown Artist' : artist,
        album: album,
        durationSeconds: duration,
        thumbnailUrl: _bestThumbnail(renderer['thumbnail']),
      );
    } catch (_) {
      return null;
    }
  }

  MusicSong? _songFromTwoRow(Map<String, dynamic> renderer) {
    try {
      final title = _firstRunText(renderer['title']);
      final videoId = _videoIdFromEndpoint(renderer['navigationEndpoint']);
      if (title == null || videoId == null) return null;
      final subtitle = renderer['subtitle'];
      final artist = _artistsFromRuns(subtitle);
      final albumText = _allRunsText(subtitle);
      return MusicSong(
        id: videoId,
        title: title,
        artist: artist.isEmpty ? 'Unknown Artist' : artist,
        album: albumText.isEmpty ? null : albumText,
        thumbnailUrl: _bestThumbnail(renderer['thumbnailRenderer']),
      );
    } catch (_) {
      return null;
    }
  }

  MusicSong? _songFromPanel(Map<String, dynamic> renderer) {
    try {
      final videoId =
          renderer['videoId']?.toString() ??
          _videoIdFromEndpoint(renderer['navigationEndpoint']);
      final title = _firstRunText(renderer['title']);
      if (videoId == null || title == null) return null;
      final artist = _artistsFromRuns(renderer['longBylineText']);
      final lengthText = _firstRunText(renderer['lengthText']);
      return MusicSong(
        id: videoId,
        title: title,
        artist: artist.isEmpty ? 'Unknown Artist' : artist,
        durationSeconds: lengthText == null
            ? null
            : _parseDurationText(lengthText),
        thumbnailUrl: _bestThumbnail(renderer['thumbnail']),
      );
    } catch (_) {
      return null;
    }
  }
}
