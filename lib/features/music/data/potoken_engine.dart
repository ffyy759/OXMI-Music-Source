import 'dart:async';
import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:http/http.dart' as http;
import 'package:material_ui/material_ui.dart';
import 'package:webview_flutter/webview_flutter.dart';

/// Meld-style PO-token engine (BotGuard via hidden WebView).
///
/// YouTube ab player endpoint par bina poToken ke audio streams nahi deta
/// ("Sign in to confirm you're not a bot"). Meld ise ek hidden WebView me
/// Google BotGuard chala kar solve karta hai. Ye usi ka Flutter port hai:
///
///   1. POST https://www.youtube.com/api/jnn/v1/Create  -> challenge
///   2. Hidden WebView me BotGuard run                   -> snapshot
///   3. POST .../GenerateIT                             -> integrity token
///   4. createPoTokenMinter() ek baar, phir har identifier par token mint.
///
/// Bridge note: Flutter ka JavaScriptChannel sirf `postMessage` expose
/// karta hai (methods nahi). Isliye page load hone ke baad hum JS me ek
/// wrapper inject karte hain jo Meld ke `PoTokenBridge.xxx()` calls ko
/// postMessage("xxx\nargs...") me badal deta hai. Dart side usi protocol
/// par messages sunta hai.
class PoTokenEngine {
  PoTokenEngine({http.Client? client}) : _client = client ?? http.Client();

  static const String _apiKey = 'AIzaSyDyT5W0Jh49F30Pqqtyfdf7pDLFKLJoAnw';
  static const String _requestKey = 'O43z0dpjhgX20SCx4KAo';
  static const String _userAgent =
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) '
      'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.3';
  static const Duration _initTimeout = Duration(seconds: 45);
  static const Duration _generateTimeout = Duration(seconds: 15);

  final http.Client _client;

  WebViewController? _controller;
  Completer<void>? _readyCompleter;
  bool _ready = false;
  bool _dead = false;
  bool _initializing = false;
  DateTime _expiresAt = DateTime.fromMillisecondsSinceEpoch(0);
  final Map<String, Completer<String>> _pending = {};
  int _counter = 0;
  Future<void>? _initFuture;

  bool get isReady => _ready && !_dead && DateTime.now().isBefore(_expiresAt);

  /// Called by [PoTokenHost] once its WebViewController exists.
  void attach(WebViewController controller) {
    _controller = controller;
  }

  Future<void> _ensureReady() async {
    if (isReady) return;
    _initFuture ??= _init().whenComplete(() => _initFuture = null);
    await _initFuture!.timeout(_initTimeout);
    if (!isReady) throw StateError('PO token engine not ready');
  }

  /// JS wrapper jo Meld ke PoTokenBridge method calls ko postMessage
  /// protocol me badalta hai. Ye har page load ke baad inject hota hai,
  /// kyunki Flutter channel object par sirf postMessage hota hai.
  static const String _bridgeWrapper = '''
(function() {
  var ch = window.PoTokenBridge;
  if (ch && ch.postMessage && !ch.__wrapped) {
    var origPost = ch.postMessage.bind(ch);
    var wrapped = {
      __wrapped: true,
      postMessage: function(m) { return origPost(m); },
      downloadAndRunBotguard: function() { origPost('downloadAndRunBotguard'); },
      onRunBotguardResult: function(r) { origPost('onRunBotguardResult\\n' + r); },
      onMinterCreated: function() { origPost('onMinterCreated'); },
      onJsInitializationError: function(e) { origPost('onJsInitializationError\\n' + e); },
      onObtainPoTokenResult: function(k, v) { origPost('onObtainPoTokenResult\\n' + k + '\\n' + v); },
      onObtainPoTokenError: function(k, e) { origPost('onObtainPoTokenError\\n' + k + '\\n' + e); }
    };
    try { window.PoTokenBridge = wrapped; } catch (e) {}
  }
})();
''';

  Future<void> _init() async {
    if (_initializing) return;
    _initializing = true;
    try {
      final controller = _controller;
      if (controller == null) {
        throw StateError('PO token WebView not attached');
      }
      final html = await rootBundle.loadString('assets/po_token.html');
      final data = html.replaceFirst(
        '</script>',
        '\nwindow.PoTokenBridge && window.PoTokenBridge.downloadAndRunBotguard && window.PoTokenBridge.downloadAndRunBotguard()</script>',
      );
      _readyCompleter = Completer<void>();
      await controller.loadHtmlString(data, baseUrl: 'https://www.youtube.com');
      // Page load ke baad bridge wrapper inject karo (BotGuard functions
      // global hain, wrapper unhe nahi badalta — sirf bridge ko).
      await controller.runJavaScript(_bridgeWrapper);
      await _readyCompleter!.future.timeout(_initTimeout);
      _ready = true;
      _dead = false;
    } catch (_) {
      _ready = false;
      _dead = true;
      rethrow;
    } finally {
      _initializing = false;
    }
  }

  /// Mint a poToken bound to [identifier] (visitorData ya videoId).
  Future<String> tokenFor(String identifier) async {
    await _ensureReady();
    final controller = _controller;
    if (controller == null) throw StateError('PO token WebView gone');
    final key = '$identifier#${++_counter}';
    final completer = Completer<String>();
    _pending[key] = completer;
    final idBytes = utf8.encode(identifier);
    try {
      await controller.runJavaScript('''
(function() {
  var requestKey = ${jsonEncode(key)};
  try {
    var u8Identifier = new Uint8Array($idBytes);
    obtainPoToken(u8Identifier).then(function(poTokenU8) {
      window.PoTokenBridge.onObtainPoTokenResult(requestKey, poTokenU8.join(","));
    }).catch(function(error) {
      window.PoTokenBridge.onObtainPoTokenError(requestKey, String(error) + "\\n" + (error && error.stack || ""));
    });
  } catch (error) {
    window.PoTokenBridge.onObtainPoTokenError(requestKey, String(error) + "\\n" + (error && error.stack || ""));
  }
})()
''');
      final encoded = await completer.future.timeout(_generateTimeout);
      return _u8ToBase64(encoded);
    } catch (_) {
      _pending.remove(key);
      _dead = true;
      _ready = false;
      rethrow;
    }
  }

  // ------------------------------------------------- JS bridge callbacks

  Future<void> _downloadAndRunBotguard() async {
    try {
      final response = await _botguardRequest(
        'https://www.youtube.com/api/jnn/v1/Create',
        '["$_requestKey"]',
      );
      final challenge = _parseChallengeData(response);
      await _controller?.runJavaScript('''
try {
  data = $challenge;
  runBotGuard(data).then(function(result) {
    window.webPoSignalOutput = result.webPoSignalOutput;
    window.PoTokenBridge.onRunBotguardResult(result.botguardResponse);
  }, function(error) {
    window.PoTokenBridge.onJsInitializationError(String(error) + "\\n" + (error && error.stack || ""));
  });
} catch (error) {
  window.PoTokenBridge.onJsInitializationError(String(error) + "\\n" + (error && error.stack || ""));
}
''');
    } catch (e) {
      _failInit(e);
    }
  }

  Future<void> _onRunBotguardResult(String botguardResponse) async {
    try {
      final response = await _botguardRequest(
        'https://www.youtube.com/api/jnn/v1/GenerateIT',
        '["$_requestKey", ${jsonEncode(botguardResponse)}]',
      );
      final parsed = _parseIntegrityTokenData(response);
      final integrityTokenJs = parsed.$1;
      _expiresAt = DateTime.now()
          .add(Duration(seconds: parsed.$2))
          .subtract(const Duration(minutes: 10));
      await _controller?.runJavaScript('''
try {
  window.integrityToken = $integrityTokenJs;
  createPoTokenMinter(window.webPoSignalOutput, window.integrityToken).then(function() {
    window.PoTokenBridge.onMinterCreated();
  }).catch(function(error) {
    window.PoTokenBridge.onJsInitializationError(String(error) + "\\n" + (error && error.stack || ""));
  });
} catch (error) {
  window.PoTokenBridge.onJsInitializationError(String(error) + "\\n" + (error && error.stack || ""));
}
''');
    } catch (e) {
      _failInit(e);
    }
  }

  void _onMinterCreated() {
    final completer = _readyCompleter;
    if (completer != null && !completer.isCompleted) completer.complete();
  }

  void _failInit(Object error) {
    _dead = true;
    _ready = false;
    final completer = _readyCompleter;
    if (completer != null && !completer.isCompleted) {
      completer.completeError(error);
    }
    _failAllPending(error);
  }

  void _onObtainResult(String requestKey, String encoded) {
    final completer = _pending.remove(requestKey);
    if (completer != null && !completer.isCompleted) {
      completer.complete(encoded);
    }
  }

  void _onObtainError(String requestKey, String error) {
    final completer = _pending.remove(requestKey);
    if (completer != null && !completer.isCompleted) {
      completer.completeError(StateError(error));
    }
    _dead = true;
    _ready = false;
  }

  void _failAllPending(Object error) {
    for (final completer in _pending.values) {
      if (!completer.isCompleted) completer.completeError(error);
    }
    _pending.clear();
  }

  // ------------------------------------------------------------ network

  Future<String> _botguardRequest(String url, String body) async {
    final response = await _client.post(
      Uri.parse(url),
      headers: {
        'User-Agent': _userAgent,
        'Accept': 'application/json',
        'Content-Type': 'application/json+protobuf',
        'x-goog-api-key': _apiKey,
        'x-user-agent': 'grpc-web-javascript/0.1',
      },
      body: body,
    );
    if (response.statusCode != 200 || response.body.isEmpty) {
      throw StateError('BotGuard request failed (${response.statusCode})');
    }
    return response.body;
  }

  // ------------------------------------------------------------- parsing
  // Ported from Meld's JavaScriptUtil.kt.

  String _parseChallengeData(String raw) {
    final scrambled = jsonDecode(raw) as List;
    final List challengeData;
    if (scrambled.length > 1 && scrambled[1] is String) {
      final descrambled = _descramble(scrambled[1] as String);
      challengeData = jsonDecode(descrambled) as List;
    } else {
      challengeData = scrambled[0] as List;
    }

    String? optString(int index) {
      if (index >= challengeData.length) return null;
      final value = challengeData[index];
      return value is String ? value : null;
    }

    String? findString(int index) {
      if (index >= challengeData.length) return null;
      final value = challengeData[index];
      if (value is List) {
        for (final item in value) {
          if (item is String) return item;
        }
      }
      return null;
    }

    final obj = <String, dynamic>{
      'messageId': challengeData[0],
      'interpreterJavascript': {
        'privateDoNotAccessOrElseSafeScriptWrappedValue': findString(1),
        'privateDoNotAccessOrElseTrustedResourceUrlWrappedValue': findString(2),
      },
      'interpreterHash': optString(3),
      'program': optString(4),
      'globalName': optString(5),
      'clientExperimentsStateBlob': optString(7),
    };
    return jsonEncode(obj);
  }

  (String, int) _parseIntegrityTokenData(String raw) {
    final data = jsonDecode(raw) as List;
    final token = data[0] as String;
    final seconds = (data[1] as num).toInt();
    return (_base64ToU8(token), seconds);
  }

  String _descramble(String scrambled) {
    final bytes = _base64ToBytes(scrambled);
    final out = bytes.map((b) => (b + 97) & 0xFF).toList();
    return utf8.decode(out);
  }

  String _base64ToU8(String base64) {
    final bytes = _base64ToBytes(base64);
    return 'new Uint8Array([${bytes.join(',')}])';
  }

  List<int> _base64ToBytes(String base64) {
    var mod = base64.replaceAll('-', '+').replaceAll('_', '/');
    mod = mod.replaceAll('.', '=');
    final missing = mod.length % 4;
    if (missing != 0) mod = mod.padRight(mod.length + (4 - missing), '=');
    return base64Decode(mod);
  }

  String _u8ToBase64(String encoded) {
    if (encoded.trim().isEmpty) return '';
    final bytes = encoded
        .split(',')
        .map((part) => int.tryParse(part.trim()) ?? 0)
        .toList();
    return base64Url.encode(bytes).replaceAll('=', '');
  }
}

/// Hidden WebView that hosts the BotGuard minter. Mount once in the app
/// root (see app.dart). Zero-size and non-interactive.
class PoTokenHost extends StatefulWidget {
  const PoTokenHost({super.key, required this.engine});

  final PoTokenEngine engine;

  @override
  State<PoTokenHost> createState() => _PoTokenHostState();
}

class _PoTokenHostState extends State<PoTokenHost> {
  late final WebViewController _controller;

  @override
  void initState() {
    super.initState();
    _controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setUserAgent(PoTokenEngine._userAgent)
      ..setNavigationDelegate(
        NavigationDelegate(
          onWebResourceError: (_) {},
          onHttpError: (_) {},
          onPageFinished: (_) {
            // Har load ke baad wrapper dobara inject karo taaki Meld ke
            // PoTokenBridge.xxx() calls postMessage me badalte rahein.
            _controller.runJavaScript(PoTokenEngine._bridgeWrapper);
          },
        ),
      )
      ..addJavaScriptChannel(
        'PoTokenBridge',
        onMessageReceived: (message) {
          final parts = message.message.split('\n');
          final head = parts.first;
          switch (head) {
            case 'downloadAndRunBotguard':
              widget.engine._downloadAndRunBotguard();
            case 'onRunBotguardResult':
              widget.engine._onRunBotguardResult(
                parts.length > 1 ? parts.sublist(1).join('\n') : '',
              );
            case 'onMinterCreated':
              widget.engine._onMinterCreated();
            case 'onJsInitializationError':
              widget.engine._failInit(message.message);
            case 'onObtainPoTokenResult':
              if (parts.length >= 3) {
                widget.engine._onObtainResult(parts[1], parts[2]);
              }
            case 'onObtainPoTokenError':
              if (parts.length >= 3) {
                widget.engine._onObtainError(
                  parts[1],
                  parts.sublist(2).join('\n'),
                );
              }
          }
        },
      );
    widget.engine.attach(_controller);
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
