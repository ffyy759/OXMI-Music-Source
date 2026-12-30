import 'dart:async';
import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:http/http.dart' as http;
import 'package:material_ui/material_ui.dart';
import 'package:webview_flutter/webview_flutter.dart';

/// Meld/innertubex-style cipher solver (yt-dlp EJS `jsc` contract).
///
/// WEB_REMIX player kabhi-kabhi sirf `signatureCipher` formats deta hai.
/// Har format ka `url` param me `n=` challenge aur `signatureCipher`
/// string me `s=` (encrypted signature) + `sp=` (param naam, aksar "sig")
/// hota hai. Dono ko YouTube ke player JS se solve karna padta hai.
///
/// Meld innertubex me QuickJS engine me EJS solver chalata hai:
///   jsc({type:'player', player:<playerJS>, output_preprocessed:true})
///     -> {type:'result', responses:[...], preprocessed_player:<string>}
///   jsc({type:'preprocessed_player', preprocessed_player:<cached>,
///        requests:[{type:'n', challenges:[...]}, {type:'sig', challenges:[...]}]})
///     -> responses me har challenge ka solved value (data map).
///
/// Flutter me wahi solver bundle (assets/solver/: meriyah + astring +
/// yt.solver.core.js jo global `jsc` deta hai) ek hidden WebView me
/// chalaya jata hai. Player JS embed page se milta hai.
class CipherSolver {
  CipherSolver({http.Client? client}) : _client = client ?? http.Client();

  static const String _userAgent =
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) '
      'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.3';

  final http.Client _client;

  WebViewController? _controller;
  bool _ready = false;
  Future<void>? _bootFuture;
  final Map<String, Completer<String>> _pending = {};
  int _counter = 0;

  void attach(WebViewController controller) {
    _controller = controller;
  }

  /// Ek cipher format ka signature (`s`) solve karke pura descrambled
  /// URL wapas karta hai. `n` param bhi solve karke URL me replace hota
  /// hai. Agar format me cipher hi nahi hai to [plainUrl] wapas aata hai.
  Future<String> descrambleUrl({
    required String plainUrl,
    String? signatureCipher,
    required String videoId,
  }) async {
    // Parse signatureCipher: s=...&sp=...&url=...
    String? sigChallenge;
    String sp = 'sig';
    String? cipherUrl;
    if (signatureCipher != null && signatureCipher.isNotEmpty) {
      final params = Uri.splitQueryString(signatureCipher);
      sigChallenge = params['s'];
      sp = params['sp'] ?? 'sig';
      cipherUrl = params['url'];
    }
    final baseUrl = cipherUrl ?? plainUrl;
    final uri = Uri.tryParse(baseUrl);
    final nChallenge = uri?.queryParameters['n'];

    if ((sigChallenge == null || sigChallenge.isEmpty) &&
        (nChallenge == null || nChallenge.isEmpty)) {
      return baseUrl;
    }

    await _ensureReady(videoId);
    final controller = _controller;
    if (controller == null) throw StateError('Cipher WebView not ready');

    final key = 'solve#${++_counter}';
    final completer = Completer<String>();
    _pending[key] = completer;
    try {
      await controller.runJavaScript('''
(function() {
  var requestKey = ${jsonEncode(key)};
  try {
    var payload = ${jsonEncode(jsonEncode({
        'type': 'preprocessed_player',
        'preprocessed_player': '__PREPROCESSED__',
        'requests': [
          if (nChallenge != null && nChallenge.isNotEmpty) {
              'type': 'n',
              'challenges': [nChallenge],
            },
          if (sigChallenge != null && sigChallenge.isNotEmpty) {
              'type': 'sig',
              'challenges': [sigChallenge],
            },
        ],
      }))};
    var out = window.__solveWithJsc(payload);
    CipherBridge.onResult(requestKey, out);
  } catch (error) {
    CipherBridge.onError(requestKey, String(error) + "\\n" + (error && error.stack || ""));
  }
})()
''');
      final jsonResult = await completer.future.timeout(
        const Duration(seconds: 30),
      );
      final solved = jsonDecode(jsonResult) as Map<String, dynamic>;
      var resultUrl = baseUrl;
      final nSolved = solved['n'] as String?;
      if (nSolved != null && nSolved.isNotEmpty) {
        final u = Uri.parse(resultUrl);
        resultUrl = u
            .replace(queryParameters: {...u.queryParameters, 'n': nSolved})
            .toString();
      }
      final sigSolved = solved['sig'] as String?;
      if (sigSolved != null && sigSolved.isNotEmpty) {
        final sep = resultUrl.contains('?') ? '&' : '?';
        resultUrl = '$resultUrl$sep$sp=${Uri.encodeQueryComponent(sigSolved)}';
      }
      return resultUrl;
    } catch (_) {
      _pending.remove(key);
      _ready = false;
      rethrow;
    }
  }

  Future<void> _ensureReady(String videoId) async {
    if (_ready) return;
    _bootFuture ??= _boot(videoId).whenComplete(() => _bootFuture = null);
    await _bootFuture!;
  }

  Future<void> _boot(String videoId) async {
    final controller = _controller;
    if (controller == null) throw StateError('Cipher WebView not attached');

    // 1) Embed page -> player JS URL.
    final embedResponse = await _client.get(
      Uri.parse('https://www.youtube.com/embed/$videoId'),
      headers: {'User-Agent': _userAgent},
    );
    if (embedResponse.statusCode != 200) {
      throw StateError('Embed fetch failed (${embedResponse.statusCode})');
    }
    final html = embedResponse.body;
    final jsUrlMatch = RegExp(r'"jsUrl"\s*:\s*"([^"]+)"').firstMatch(html);
    final jsUrl = jsUrlMatch?.group(1)?.replaceAll(r'\/', '/');
    if (jsUrl == null) throw StateError('Player JS URL not found');

    // 2) Player JS.
    final playerUrl = jsUrl.startsWith('http')
        ? jsUrl
        : 'https://www.youtube.com$jsUrl';
    final playerResponse = await _client.get(
      Uri.parse(playerUrl),
      headers: {'User-Agent': _userAgent},
    );
    if (playerResponse.statusCode != 200) {
      throw StateError('Player JS fetch failed (${playerResponse.statusCode})');
    }
    final playerJs = playerResponse.body;

    // 3) Solver bundle (meriyah + astring + core) assets se.
    final meriyah = await rootBundle.loadString('assets/solver/meriyah.js');
    final astring = await rootBundle.loadString('assets/solver/astring.js');
    final core = await rootBundle.loadString('assets/solver/yt.solver.core.js');

    final ready = Completer<void>();
    _pending['__ready__'] = Completer<String>()
      ..future
          .then((_) {
            if (!ready.isCompleted) ready.complete();
          })
          .catchError((Object e) {
            if (!ready.isCompleted) ready.completeError(e);
          });

    await controller.loadHtmlString(
      '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body></body></html>',
      baseUrl: 'https://www.youtube.com',
    );
    await Future<void>.delayed(const Duration(milliseconds: 300));

    // jsc ko player JS ke saath preprocess karo aur preprocessed code
    // cache karo. Baad me har solve ke liye cached code use hoga
    // (Meld/EjsChallengeSolver bhi yahi karta hai).
    final bootJs =
        '''
$meriyah
$astring
$core
try {
  var __preprocessed = null;
  window.__solveWithJsc = function(payloadJson) {
    var payload = JSON.parse(payloadJson);
    if (payload.type === 'preprocessed_player') {
      payload.preprocessed_player = __preprocessed;
    }
    var r = jsc(payload);
    if (!r) throw new Error('jsc returned null');
    if (r.type === 'error') throw new Error(String(r.error || 'jsc error'));
    if (r.type !== 'result') throw new Error('unexpected jsc type: ' + r.type);
    if (typeof r.preprocessed_player === 'string' && r.preprocessed_player.length > 0) {
      __preprocessed = r.preprocessed_player;
    }
    var out = {};
    var resps = r.responses || [];
    for (var i = 0; i < resps.length; i++) {
      var resp = resps[i];
      if (resp.type === 'result' && resp.data) {
        for (var k in resp.data) { out[k] = resp.data[k]; }
      }
    }
    return JSON.stringify(out);
  };
  var first = jsc({type: 'player', player: ${jsonEncode(playerJs)}, output_preprocessed: true});
  if (first && first.type === 'result' && typeof first.preprocessed_player === 'string') {
    __preprocessed = first.preprocessed_player;
  }
  CipherBridge.onReady();
} catch (error) {
  CipherBridge.onError('__ready__', String(error) + "\\n" + (error && error.stack || ""));
}
''';
    await controller.runJavaScript(bootJs);
    await ready.future.timeout(const Duration(seconds: 60));
    _ready = true;
  }

  void onReady() {
    final completer = _pending.remove('__ready__');
    if (completer != null && !completer.isCompleted) {
      completer.complete('ready');
    }
  }

  void onResult(String key, String url) {
    final completer = _pending.remove(key);
    if (completer != null && !completer.isCompleted) completer.complete(url);
  }

  void onError(String key, String error) {
    final completer = _pending.remove(key);
    if (completer != null && !completer.isCompleted) {
      completer.completeError(StateError(error));
    }
    if (key == '__ready__') _ready = false;
  }
}

/// Hidden WebView hosting the EJS cipher solver bundle.
class CipherHost extends StatefulWidget {
  const CipherHost({super.key, required this.solver});

  final CipherSolver solver;

  @override
  State<CipherHost> createState() => _CipherHostState();
}

class _CipherHostState extends State<CipherHost> {
  late final WebViewController _controller;

  @override
  void initState() {
    super.initState();
    _controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setUserAgent(CipherSolver._userAgent)
      ..setNavigationDelegate(
        NavigationDelegate(onWebResourceError: (_) {}, onHttpError: (_) {}),
      )
      ..addJavaScriptChannel(
        'CipherBridge',
        onMessageReceived: (message) {
          final parts = message.message.split('\n');
          final head = parts.first;
          switch (head) {
            case 'ready':
              widget.solver.onReady();
            case 'result':
              if (parts.length >= 3) {
                widget.solver.onResult(parts[1], parts[2]);
              }
            case 'error':
              if (parts.length >= 2) {
                widget.solver.onError(
                  parts[1],
                  parts.length > 2 ? parts.sublist(2).join('\n') : 'error',
                );
              }
          }
        },
      );
    widget.solver.attach(_controller);
  }

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 1,
      height: 1,
      child: WebViewWidget(controller: _controller),
    );
  }
}
