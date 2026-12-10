import 'dart:async';
import 'dart:convert';
import 'package:flutter/foundation.dart' show ChangeNotifier, TargetPlatform, defaultTargetPlatform, kIsWeb;
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import '../models/hostel_models.dart';

class ThuyilApiClient extends ChangeNotifier {
  static const String _prefServerUrlKey = 'thuyil_server_url';
  static const String _prefTokenKey = 'thuyil_bearer_token';

  String _serverUrl = defaultServerUrl();
  String? _token;
  StaffSession? _session;
  HostelSnapshot? _snapshot;
  ServerHealth? _health;
  String _targetDate = '';
  bool _isBusy = false;
  bool _sseConnected = false;
  String? _errorMessage;
  String? _bannerMessage;

  http.Client? _sseClient;
  StreamSubscription<String>? _sseSub;
  Timer? _sseReconnectTimer;
  Timer? _debounceRefreshTimer;

  String get serverUrl => _serverUrl;
  String? get token => _token;
  StaffSession? get session => _session;
  HostelSnapshot? get snapshot => _snapshot;
  ServerHealth? get health => _health;
  String get targetDate => _targetDate.isNotEmpty ? _targetDate : (_snapshot?.targetDate ?? '');
  bool get isBusy => _isBusy;
  bool get sseConnected => _sseConnected;
  bool get isAuthenticated => _session != null && _token != null;
  String? get errorMessage => _errorMessage;
  String? get bannerMessage => _bannerMessage;

  static String defaultServerUrl() {
    if (kIsWeb) return 'http://127.0.0.1:3000';
    if (defaultTargetPlatform == TargetPlatform.android) {
      return 'http://10.0.2.2:3000';
    }
    return 'http://127.0.0.1:3000';
  }

  Map<String, String> _headers({bool jsonBody = true}) {
    final headers = <String, String>{};
    if (jsonBody) headers['Content-Type'] = 'application/json';
    if (_token != null && _token!.isNotEmpty) {
      headers['Authorization'] = 'Bearer $_token';
    }
    return headers;
  }

  String _cleanUrl(String raw) {
    var trimmed = raw.trim();
    if (trimmed.endsWith('/')) {
      trimmed = trimmed.substring(0, trimmed.length - 1);
    }
    return trimmed;
  }

  Future<void> init() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final savedUrl = prefs.getString(_prefServerUrlKey);
      if (savedUrl != null && savedUrl.trim().isNotEmpty) {
        _serverUrl = _cleanUrl(savedUrl);
      }
      final savedToken = prefs.getString(_prefTokenKey);
      if (savedToken != null && savedToken.isNotEmpty) {
        _token = savedToken;
      }
    } catch (_) {
      // SharedPreferences unavailable in isolated unit tests
    }
    await checkHealth(silent: true);
    if (_token != null) {
      await restoreSession();
    }
    notifyListeners();
  }

  Future<void> setServerUrl(String url) async {
    final cleaned = _cleanUrl(url);
    if (cleaned.isEmpty) return;
    _serverUrl = cleaned;
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_prefServerUrlKey, cleaned);
    } catch (_) {}
    await checkHealth(silent: false);
    if (_token != null) {
      await restoreSession();
    }
    notifyListeners();
  }

  Future<bool> checkHealth({bool silent = true}) async {
    try {
      final resp = await http
          .get(Uri.parse('$_serverUrl/api/health'))
          .timeout(const Duration(seconds: 6));
      if (resp.statusCode == 200) {
        final data = jsonDecode(resp.body) as Map<String, dynamic>;
        _health = ServerHealth.fromJson(data);
        if (!silent) {
          _errorMessage = null;
          _bannerMessage =
              'Connected to ${_health!.property} (${_health!.database.toUpperCase()})';
        }
        notifyListeners();
        return true;
      }
    } catch (e) {
      if (!silent) {
        _errorMessage = 'Server unreachable at $_serverUrl';
      }
    }
    notifyListeners();
    return false;
  }

  Future<void> restoreSession() async {
    if (_token == null) return;
    try {
      final resp = await http
          .get(Uri.parse('$_serverUrl/api/auth/session'), headers: _headers(jsonBody: false))
          .timeout(const Duration(seconds: 6));
      if (resp.statusCode == 200) {
        final data = jsonDecode(resp.body) as Map<String, dynamic>;
        if (data['authenticated'] == true && data['session'] != null) {
          _session = StaffSession.fromJson(data['session'] as Map<String, dynamic>);
          await loadSnapshot();
          _connectSse();
          return;
        }
      }
      _token = null;
      _session = null;
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove(_prefTokenKey);
    } catch (_) {
      // Keep token on transient offline start; allow retry
    }
    notifyListeners();
  }

  Future<bool> login(String email, String passcode) async {
    _isBusy = true;
    _errorMessage = null;
    _bannerMessage = null;
    notifyListeners();

    try {
      final resp = await http
          .post(
            Uri.parse('$_serverUrl/api/auth/login'),
            headers: const {'Content-Type': 'application/json'},
            body: jsonEncode({'email': email.trim(), 'passcode': passcode.trim()}),
          )
          .timeout(const Duration(seconds: 10));

      final data = jsonDecode(resp.body) as Map<String, dynamic>;
      if (resp.statusCode != 200 || data['ok'] != true) {
        _errorMessage = (data['error'] ?? 'Invalid credentials').toString();
        _isBusy = false;
        notifyListeners();
        return false;
      }

      _token = (data['token'] ?? '').toString();
      _session = StaffSession.fromJson(data['session'] as Map<String, dynamic>);
      try {
        final prefs = await SharedPreferences.getInstance();
        await prefs.setString(_prefTokenKey, _token!);
      } catch (_) {}

      await checkHealth(silent: true);
      await loadSnapshot();
      _connectSse();
      _isBusy = false;
      notifyListeners();
      return true;
    } catch (e) {
      _errorMessage = 'Cannot reach server at $_serverUrl. Check Wi-Fi / host port 3000.';
      _isBusy = false;
      notifyListeners();
      return false;
    }
  }

  Future<void> logout() async {
    _closeSse();
    try {
      await http
          .post(Uri.parse('$_serverUrl/api/auth/logout'), headers: _headers())
          .timeout(const Duration(seconds: 4));
    } catch (_) {}
    _token = null;
    _session = null;
    _snapshot = null;
    _bannerMessage = null;
    _errorMessage = null;
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove(_prefTokenKey);
    } catch (_) {}
    notifyListeners();
  }

  Future<void> setTargetDate(String isoDate) async {
    _targetDate = isoDate;
    await loadSnapshot(isoDate);
  }

  Future<void> loadSnapshot([String? date]) async {
    final effectiveDate = date ?? _targetDate;
    final uri = effectiveDate.isNotEmpty
        ? Uri.parse('$_serverUrl/api/snapshot?date=$effectiveDate')
        : Uri.parse('$_serverUrl/api/snapshot');

    try {
      final resp = await http
          .get(uri, headers: _headers(jsonBody: false))
          .timeout(const Duration(seconds: 10));
      if (resp.statusCode == 200) {
        final data = jsonDecode(resp.body) as Map<String, dynamic>;
        _snapshot = HostelSnapshot.fromJson(data);
        if (_targetDate.isEmpty) {
          _targetDate = _snapshot!.targetDate;
        }
        _errorMessage = null;
        notifyListeners();
      }
    } catch (e) {
      _errorMessage = 'Sync failed: unable to fetch snapshot from $_serverUrl';
      notifyListeners();
    }
  }

  Future<Map<String, dynamic>?> postJson(
    String path,
    Map<String, dynamic> payload, {
    String? successToast,
    bool autoRefresh = true,
  }) async {
    _isBusy = true;
    _errorMessage = null;
    notifyListeners();
    try {
      final resp = await http
          .post(
            Uri.parse('$_serverUrl$path'),
            headers: _headers(),
            body: jsonEncode(payload),
          )
          .timeout(const Duration(seconds: 12));

      final data = jsonDecode(resp.body) as Map<String, dynamic>;
      if (resp.statusCode >= 400 || data['ok'] != true) {
        _errorMessage = (data['error'] ?? 'Request failed (${resp.statusCode})').toString();
        _isBusy = false;
        notifyListeners();
        return null;
      }

      if (data['snapshot'] != null) {
        _snapshot = HostelSnapshot.fromJson(data['snapshot'] as Map<String, dynamic>);
      } else if (autoRefresh) {
        await loadSnapshot();
      }

      if (successToast != null) {
        _bannerMessage = successToast;
      }
      _isBusy = false;
      notifyListeners();
      return data;
    } catch (e) {
      _errorMessage = 'Network error calling $path';
      _isBusy = false;
      notifyListeners();
      return null;
    }
  }

  Future<Map<String, dynamic>?> getJson(String path) async {
    try {
      final resp = await http
          .get(Uri.parse('$_serverUrl$path'), headers: _headers(jsonBody: false))
          .timeout(const Duration(seconds: 10));
      final data = jsonDecode(resp.body) as Map<String, dynamic>;
      if (resp.statusCode >= 400 || data['ok'] != true) {
        _errorMessage = (data['error'] ?? 'Request failed (${resp.statusCode})').toString();
        notifyListeners();
        return null;
      }
      return data;
    } catch (_) {
      _errorMessage = 'Network error reading $path';
      notifyListeners();
      return null;
    }
  }

  void clearNotifications() {
    _errorMessage = null;
    _bannerMessage = null;
    notifyListeners();
  }

  Future<void> _connectSse() async {
    _closeSse();
    if (_token == null) return;
    try {
      final client = http.Client();
      _sseClient = client;
      final req = http.Request('GET', Uri.parse('$_serverUrl/api/events'));
      if (_token != null) {
        req.headers['Authorization'] = 'Bearer $_token';
      }
      req.headers['Accept'] = 'text/event-stream';
      final response = await client.send(req).timeout(const Duration(seconds: 10));
      if (response.statusCode != 200) {
        _scheduleSseReconnect();
        return;
      }
      _sseConnected = true;
      notifyListeners();

      _sseSub = response.stream
          .transform(utf8.decoder)
          .transform(const LineSplitter())
          .listen(
        (line) {
          if (!line.startsWith('data:')) return;
          final rawJson = line.substring(5).trim();
          if (rawJson.isEmpty) return;
          try {
            final evt = jsonDecode(rawJson) as Map<String, dynamic>;
            final type = (evt['type'] ?? '').toString();
            if (type != 'HEARTBEAT' && type != 'SSE_CONNECTED') {
              _debounceRefreshTimer?.cancel();
              _debounceRefreshTimer = Timer(const Duration(milliseconds: 220), () {
                loadSnapshot();
              });
            }
          } catch (_) {}
        },
        onDone: () {
          _sseConnected = false;
          notifyListeners();
          _scheduleSseReconnect();
        },
        onError: (_) {
          _sseConnected = false;
          notifyListeners();
          _scheduleSseReconnect();
        },
      );
    } catch (_) {
      _sseConnected = false;
      _scheduleSseReconnect();
    }
  }

  void _scheduleSseReconnect() {
    if (_token == null) return;
    _sseReconnectTimer?.cancel();
    _sseReconnectTimer = Timer(const Duration(seconds: 6), () {
      _connectSse();
    });
  }

  void _closeSse() {
    _sseReconnectTimer?.cancel();
    _debounceRefreshTimer?.cancel();
    _sseSub?.cancel();
    _sseSub = null;
    _sseClient?.close();
    _sseClient = null;
    _sseConnected = false;
  }

  @override
  void dispose() {
    _closeSse();
    super.dispose();
  }
}
