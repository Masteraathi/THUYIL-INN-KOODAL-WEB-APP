import 'package:material_ui/material_ui.dart';
import 'screens/login_showcase_screen.dart';
import 'screens/workspace_shell.dart';
import 'services/api_client.dart';
import 'theme/thuyil_theme.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const ThuyilMobileApp());
}

class ThuyilMobileApp extends StatefulWidget {
  final ThuyilApiClient? apiClient;

  const ThuyilMobileApp({super.key, this.apiClient});

  @override
  State<ThuyilMobileApp> createState() => _ThuyilMobileAppState();
}

class _ThuyilMobileAppState extends State<ThuyilMobileApp> {
  late final ThuyilApiClient _api;
  late final bool _ownsClient;

  @override
  void initState() {
    super.initState();
    _ownsClient = widget.apiClient == null;
    _api = widget.apiClient ?? ThuyilApiClient();
    if (_ownsClient) {
      _api.init();
    }
  }

  @override
  void dispose() {
    if (_ownsClient) {
      _api.dispose();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Thuyil Inn Koodal',
      debugShowCheckedModeBanner: false,
      theme: buildThuyilTheme(),
      home: AnimatedBuilder(
        animation: _api,
        builder: (_, _) {
          if (_api.isAuthenticated) {
            return WorkspaceShellScreen(api: _api);
          }
          return LoginShowcaseScreen(api: _api);
        },
      ),
    );
  }
}
