import 'package:material_ui/material_ui.dart';
import '../services/api_client.dart';
import '../theme/thuyil_theme.dart';
import '../widgets/santal_lattice_painter.dart';
import '../widgets/ui_kit.dart';

class LoginShowcaseScreen extends StatefulWidget {
  final ThuyilApiClient api;

  const LoginShowcaseScreen({super.key, required this.api});

  @override
  State<LoginShowcaseScreen> createState() => _LoginShowcaseScreenState();
}

class _LoginShowcaseScreenState extends State<LoginShowcaseScreen> {
  final TextEditingController _emailCtrl = TextEditingController();
  final TextEditingController _passCtrl = TextEditingController();
  late final TextEditingController _serverCtrl;
  bool _obscurePass = true;
  bool _showServerConfig = false;

  @override
  void initState() {
    super.initState();
    _serverCtrl = TextEditingController(text: widget.api.serverUrl);
  }

  @override
  void dispose() {
    _emailCtrl.dispose();
    _passCtrl.dispose();
    _serverCtrl.dispose();
    super.dispose();
  }

  Future<void> _submitLogin() async {
    if (_emailCtrl.text.trim().isEmpty || _passCtrl.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Enter staff email and passcode')),
      );
      return;
    }
    await widget.api.login(_emailCtrl.text, _passCtrl.text);
  }

  Future<void> _saveServerEndpoint() async {
    await widget.api.setServerUrl(_serverCtrl.text);
    if (!mounted) return;
    setState(() => _showServerConfig = false);
  }

  @override
  Widget build(BuildContext context) {
    final health = widget.api.health;
    final dbLabel = health == null
        ? 'CHECKING SERVER...'
        : '${health.database.toUpperCase()} • ${health.totalBeds} BEDS';

    return Scaffold(
      backgroundColor: ThuyilPalette.tealDeep,
      body: SafeArea(
        child: CustomScrollView(
          slivers: [
            // Sticky Architectural Top Bar
            SliverAppBar(
              pinned: true,
              backgroundColor: ThuyilPalette.tealPanel,
              titleSpacing: 16,
              title: Row(
                children: const [
                  Text(
                    'THUYIL',
                    style: TextStyle(
                      fontSize: 17,
                      fontWeight: FontWeight.w700,
                      letterSpacing: 4.5,
                      color: ThuyilPalette.gold,
                    ),
                  ),
                  SizedBox(width: 10),
                  Text(
                    'KOODAL • MADURAI',
                    style: TextStyle(
                      fontSize: 9.5,
                      letterSpacing: 1.5,
                      color: ThuyilPalette.white65,
                    ),
                  ),
                ],
              ),
              actions: [
                InkWell(
                  onTap: () => setState(() => _showServerConfig = !_showServerConfig),
                  child: Container(
                    margin: const EdgeInsets.symmetric(vertical: 10, horizontal: 12),
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: ThuyilPalette.tealSurface,
                      border: Border.all(
                        color: health?.ok == true
                            ? ThuyilPalette.bedAvailable
                            : ThuyilPalette.gold,
                      ),
                    ),
                    child: Row(
                      children: [
                        Container(
                          width: 6,
                          height: 6,
                          color: health?.ok == true
                              ? ThuyilPalette.bedAvailable
                              : ThuyilPalette.bedReserved,
                        ),
                        const SizedBox(width: 6),
                        Text(
                          dbLabel,
                          style: const TextStyle(
                            fontSize: 9,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.9,
                            color: ThuyilPalette.white,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),

            SliverPadding(
              padding: const EdgeInsets.all(16),
              sliver: SliverList(
                delegate: SliverChildListDelegate([
                  // Expandable Shared DB / Server Endpoint Configuration
                  if (_showServerConfig) ...[
                    Container(
                      padding: const EdgeInsets.all(14),
                      margin: const EdgeInsets.only(bottom: 16),
                      decoration: BoxDecoration(
                        color: ThuyilPalette.tealPanel,
                        border: Border.all(color: ThuyilPalette.gold),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          const Text(
                            'HOSTED SERVER & POSTGRESQL BRIDGE',
                            style: TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.w700,
                              letterSpacing: 1.4,
                              color: ThuyilPalette.goldSoft,
                            ),
                          ),
                          const SizedBox(height: 6),
                          const Text(
                            'Android Emulator uses http://10.0.2.2:3000; physical devices & production builds connect to your LAN/HTTPS domain sharing the same PostgreSQL DB as Web.',
                            style: TextStyle(fontSize: 11, color: ThuyilPalette.white65),
                          ),
                          const SizedBox(height: 10),
                          TextField(
                            controller: _serverCtrl,
                            decoration: const InputDecoration(
                              labelText: 'Server Base URL',
                              hintText: 'http://10.0.2.2:3000',
                            ),
                          ),
                          const SizedBox(height: 10),
                          Row(
                            children: [
                              Expanded(
                                child: ElevatedButton(
                                  onPressed: _saveServerEndpoint,
                                  child: const Text('CONNECT & PING /API/HEALTH'),
                                ),
                              ),
                              const SizedBox(width: 8),
                              OutlinedButton(
                                onPressed: () {
                                  _serverCtrl.text = 'http://10.0.2.2:3000';
                                },
                                child: const Text('EMU'),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ],

                  // 01 HERO + SANTAL ANIMATED WIREFRAME CUBE LATTICE
                  Container(
                    padding: const EdgeInsets.all(18),
                    decoration: BoxDecoration(
                      color: ThuyilPalette.tealPanel,
                      border: Border.all(color: ThuyilPalette.tealHairline),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'CHAPTER 01 • ARCHITECTURAL OPERATING SYSTEM',
                          style: TextStyle(
                            fontSize: 9.5,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 1.8,
                            color: ThuyilPalette.gold,
                          ),
                        ),
                        const SizedBox(height: 10),
                        const Text(
                          'A Sanctuary Built on Spatial Clarity.',
                          style: TextStyle(
                            fontSize: 28,
                            height: 1.15,
                            fontWeight: FontWeight.w300,
                            color: ThuyilPalette.white,
                          ),
                        ),
                        const SizedBox(height: 10),
                        const Text(
                          'Thuyil Inn Koodal mobile console — live-synced with Web & PostgreSQL for 16-bunk spatial occupancy, one-time QR check-ins, GST invoicing, and statutory police registers.',
                          style: TextStyle(
                            fontSize: 12.5,
                            height: 1.45,
                            color: ThuyilPalette.white80,
                          ),
                        ),
                        const SizedBox(height: 16),
                        const Center(child: SantalLatticeWidget(size: 225)),
                      ],
                    ),
                  ),

                  const SizedBox(height: 14),

                  // 02 THREE ARCHITECTURAL PRINCIPLES (Matching Santal Web Scroll)
                  SizedBox(
                    height: 112,
                    child: ListView(
                      scrollDirection: Axis.horizontal,
                      children: [
                        _principleTile(
                          '01 / 03',
                          'Bold.',
                          'Unapologetically structural 3D spatial oversight across Cabin 1 & Cabin 2.',
                        ),
                        _principleTile(
                          '02 / 03',
                          'Confident.',
                          'Atomic PostgreSQL bunk locks, immutable GST ledgers, and AES-256 ID vault.',
                        ),
                        _principleTile(
                          '03 / 03',
                          'Quiet.',
                          '60% Dark Teal sanctuary chrome paired with 30% Gold and 10% White.',
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(height: 16),

                  // 03 STAFF PORTAL AUTHENTICATION
                  Container(
                    padding: const EdgeInsets.all(18),
                    decoration: BoxDecoration(
                      color: ThuyilPalette.tealSurface,
                      border: Border.all(color: ThuyilPalette.gold, width: 1.2),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        const Text(
                          'STAFF ACCESS GATE',
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 1.8,
                            color: ThuyilPalette.gold,
                          ),
                        ),
                        const SizedBox(height: 4),
                        const Text(
                          'Sign in with Role Credentials',
                          style: TextStyle(
                            fontSize: 19,
                            fontWeight: FontWeight.w400,
                            color: ThuyilPalette.white,
                          ),
                        ),
                        const SizedBox(height: 14),
                        TextField(
                          controller: _emailCtrl,
                          keyboardType: TextInputType.emailAddress,
                          decoration: const InputDecoration(
                            labelText: 'Staff Email',
                            hintText: 'admin091183@thuyilinnkoodal.in',
                            prefixIcon: Icon(Icons.alternate_email,
                                size: 17, color: ThuyilPalette.gold),
                          ),
                        ),
                        const SizedBox(height: 12),
                        TextField(
                          controller: _passCtrl,
                          obscureText: _obscurePass,
                          onSubmitted: (_) => _submitLogin(),
                          decoration: InputDecoration(
                            labelText: 'Passcode',
                            hintText: 'Enter assigned staff passcode',
                            prefixIcon: const Icon(Icons.lock_outline,
                                size: 17, color: ThuyilPalette.gold),
                            suffixIcon: IconButton(
                              onPressed: () =>
                                  setState(() => _obscurePass = !_obscurePass),
                              icon: Icon(
                                _obscurePass
                                    ? Icons.visibility_outlined
                                    : Icons.visibility_off_outlined,
                                size: 18,
                                color: ThuyilPalette.white65,
                              ),
                            ),
                          ),
                        ),
                        if (widget.api.errorMessage != null) ...[
                          const SizedBox(height: 10),
                          Container(
                            padding: const EdgeInsets.all(10),
                            decoration: BoxDecoration(
                              color: ThuyilPalette.bedMaintenance.withValues(alpha: 0.16),
                              border: Border.all(color: ThuyilPalette.bedMaintenance),
                            ),
                            child: Text(
                              widget.api.errorMessage!,
                              style: const TextStyle(
                                fontSize: 11.5,
                                color: ThuyilPalette.white,
                              ),
                            ),
                          ),
                        ],
                        const SizedBox(height: 14),
                        ElevatedButton(
                          onPressed: widget.api.isBusy ? null : _submitLogin,
                          child: Text(
                            widget.api.isBusy
                                ? 'AUTHENTICATING...'
                                : 'ENTER OPERATIONAL STUDIO',
                          ),
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(height: 16),

                  // 04 ROLE ACCESS MATRIX OVERVIEW (No exposed passwords!)
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: ThuyilPalette.tealPanel,
                      border: Border.all(color: ThuyilPalette.tealHairline),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'ROLE-SCOPED ACCESS MATRIX',
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 1.5,
                            color: ThuyilPalette.gold,
                          ),
                        ),
                        const SizedBox(height: 10),
                        _roleRow(
                          'OWNER / ADMIN',
                          '18 Studios • Admin Credentials Vault, RBAC & Voids',
                          'admin091183@thuyilinnkoodal.in',
                        ),
                        const Divider(height: 16),
                        _roleRow(
                          'RECEPTION DESK',
                          '17 Studios • Bookings, 3D Bunks, QR Passes, GST & Police',
                          'neha.desk@thuyilinnkoodal.in',
                        ),
                        const Divider(height: 16),
                        _roleRow(
                          'HOUSEKEEPING',
                          '5 Studios • Live Spatial Map, Turnover Kanban & Blocks',
                          'ramesh.hk@thuyilinnkoodal.in',
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(height: 20),

                  // 05 CLEAN ARCHITECTURAL FOOTER + LEGAL LINKS
                  Container(
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    decoration: const BoxDecoration(
                      border: Border(top: BorderSide(color: ThuyilPalette.tealHairline)),
                    ),
                    child: Column(
                      children: [
                        const Text(
                          'THUYIL INN KOODAL • KOODAL NAGAR, MADURAI',
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 1.4,
                            color: ThuyilPalette.goldSoft,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Wrap(
                          spacing: 14,
                          children: [
                            _legalBtn(context, 'Privacy Policy', 'PRIVACY'),
                            _legalBtn(context, 'Terms & Conditions', 'TERMS'),
                            _legalBtn(context, 'Refund Policy', 'REFUND'),
                          ],
                        ),
                      ],
                    ),
                  ),
                ]),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _principleTile(String numLabel, String title, String desc) {
    return Container(
      width: 225,
      margin: const EdgeInsets.only(right: 10),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: ThuyilPalette.tealSurface,
        border: Border.all(color: ThuyilPalette.tealHairline),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            '$numLabel  •  $title',
            style: const TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: ThuyilPalette.goldLight,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            desc,
            maxLines: 3,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
              fontSize: 11,
              height: 1.35,
              color: ThuyilPalette.white80,
            ),
          ),
        ],
      ),
    );
  }

  Widget _roleRow(String title, String scope, String emailHint) {
    return InkWell(
      onTap: () => _emailCtrl.text = emailHint,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                title,
                style: const TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 1.1,
                  color: ThuyilPalette.goldLight,
                ),
              ),
              const Text(
                'TAP TO FILL EMAIL',
                style: TextStyle(fontSize: 9, color: ThuyilPalette.white45),
              ),
            ],
          ),
          const SizedBox(height: 3),
          Text(
            scope,
            style: const TextStyle(fontSize: 11.5, color: ThuyilPalette.white80),
          ),
          const SizedBox(height: 2),
          Text(
            emailHint,
            style: const TextStyle(fontSize: 10.5, color: ThuyilPalette.gold),
          ),
        ],
      ),
    );
  }

  Widget _legalBtn(BuildContext context, String label, String kind) {
    return TextButton(
      onPressed: () => showLegalDocumentSheet(context, kind),
      child: Text(
        label,
        style: const TextStyle(fontSize: 11, color: ThuyilPalette.white65),
      ),
    );
  }
}
