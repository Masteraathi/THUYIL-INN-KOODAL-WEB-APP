import 'package:material_ui/material_ui.dart';
import '../models/hostel_models.dart';
import '../services/api_client.dart';
import '../theme/thuyil_theme.dart';
import '../widgets/bed_action_sheet.dart';
import '../widgets/ui_kit.dart';
import 'modules_finance_compliance.dart';
import 'modules_operations.dart';

class StudioChapter {
  final String key;
  final String code;
  final String label;
  final List<String> roles;

  const StudioChapter({
    required this.key,
    required this.code,
    required this.label,
    required this.roles,
  });
}

const List<StudioChapter> kAllStudioChapters = [
  StudioChapter(key: 'dashboard', code: '01', label: 'Overview & Pulse', roles: ['OWNER_ADMIN', 'RECEPTION', 'HOUSEKEEPING']),
  StudioChapter(key: 'floorplan', code: '02', label: 'Spatial 3D Floorplan', roles: ['OWNER_ADMIN', 'RECEPTION', 'HOUSEKEEPING']),
  StudioChapter(key: 'bookings', code: '03', label: 'Reservation Ledger', roles: ['OWNER_ADMIN', 'RECEPTION']),
  StudioChapter(key: 'guests', code: '04', label: 'Guest Identity Vault', roles: ['OWNER_ADMIN', 'RECEPTION']),
  StudioChapter(key: 'portal_monitor', code: '05', label: 'Arrival Queue', roles: ['OWNER_ADMIN', 'RECEPTION']),
  StudioChapter(key: 'checkin_out', code: '06', label: 'Check-In / Out Desk', roles: ['OWNER_ADMIN', 'RECEPTION']),
  StudioChapter(key: 'qr_pass', code: '07', label: 'One-Time QR Desk', roles: ['OWNER_ADMIN', 'RECEPTION']),
  StudioChapter(key: 'extensions', code: '08', label: 'Extensions & 3D Arc', roles: ['OWNER_ADMIN', 'RECEPTION']),
  StudioChapter(key: 'payments', code: '09', label: 'Payment Engine', roles: ['OWNER_ADMIN', 'RECEPTION']),
  StudioChapter(key: 'receipts', code: '10', label: 'Advance & Receipts', roles: ['OWNER_ADMIN', 'RECEPTION']),
  StudioChapter(key: 'invoices', code: '11', label: 'GST Invoices & CN', roles: ['OWNER_ADMIN', 'RECEPTION']),
  StudioChapter(key: 'reconciliation', code: '12', label: 'Accounts & Shifts', roles: ['OWNER_ADMIN', 'RECEPTION']),
  StudioChapter(key: 'housekeeping', code: '13', label: 'Housekeeping Kanban', roles: ['OWNER_ADMIN', 'RECEPTION', 'HOUSEKEEPING']),
  StudioChapter(key: 'maintenance', code: '14', label: 'Maintenance Blocks', roles: ['OWNER_ADMIN', 'RECEPTION', 'HOUSEKEEPING']),
  StudioChapter(key: 'notifications', code: '15', label: 'Dispatch Center', roles: ['OWNER_ADMIN', 'RECEPTION', 'HOUSEKEEPING']),
  StudioChapter(key: 'reports', code: '16', label: 'Operational Reports', roles: ['OWNER_ADMIN', 'RECEPTION']),
  StudioChapter(key: 'staff_rbac', code: '17', label: 'Admin Vault & RBAC', roles: ['OWNER_ADMIN']),
  StudioChapter(key: 'police', code: '18', label: 'Police Registration', roles: ['OWNER_ADMIN', 'RECEPTION']),
];

class WorkspaceShellScreen extends StatefulWidget {
  final ThuyilApiClient api;

  const WorkspaceShellScreen({super.key, required this.api});

  @override
  State<WorkspaceShellScreen> createState() => _WorkspaceShellScreenState();
}

class _WorkspaceShellScreenState extends State<WorkspaceShellScreen> {
  String _activeKey = 'dashboard';

  static const _opsKeys = {
    'dashboard',
    'floorplan',
    'bookings',
    'guests',
    'portal_monitor',
    'checkin_out',
    'qr_pass',
    'extensions',
  };

  @override
  Widget build(BuildContext context) {
    final session = widget.api.session;
    final snap = widget.api.snapshot;
    final role = session?.roleName ?? 'RECEPTION';
    final allowedChapters =
        kAllStudioChapters.where((c) => c.roles.contains(role)).toList();

    if (!allowedChapters.any((c) => c.key == _activeKey)) {
      _activeKey = allowedChapters.first.key;
    }

    final currentChapter =
        allowedChapters.firstWhere((c) => c.key == _activeKey);
    final health = widget.api.health;
    final syncLabel = widget.api.sseConnected
        ? '${health?.database.toUpperCase() ?? 'DB'} LIVE'
        : '${health?.database.toUpperCase() ?? 'DB'} SYNC';

    return Scaffold(
      backgroundColor: ThuyilPalette.tealDeep,
      appBar: AppBar(
        backgroundColor: ThuyilPalette.tealPanel,
        titleSpacing: 14,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Text(
                  'THUYIL',
                  style: TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 4.0,
                    color: ThuyilPalette.gold,
                  ),
                ),
                const SizedBox(width: 8),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                  decoration: BoxDecoration(
                    border: Border.all(
                      color: widget.api.sseConnected
                          ? ThuyilPalette.bedAvailable
                          : ThuyilPalette.goldMuted,
                    ),
                  ),
                  child: Text(
                    syncLabel,
                    style: TextStyle(
                      fontSize: 8.5,
                      fontWeight: FontWeight.w700,
                      color: widget.api.sseConnected
                          ? ThuyilPalette.bedAvailable
                          : ThuyilPalette.goldSoft,
                    ),
                  ),
                ),
              ],
            ),
            if (session != null)
              Text(
                '${session.fullName} • ${session.roleName}',
                style: const TextStyle(fontSize: 10, color: ThuyilPalette.white65),
              ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'Sync Now',
            onPressed: () => widget.api.loadSnapshot(),
            icon: const Icon(Icons.sync, size: 19, color: ThuyilPalette.goldLight),
          ),
          IconButton(
            tooltip: 'Sign Out',
            onPressed: () => widget.api.logout(),
            icon: const Icon(Icons.logout, size: 19, color: ThuyilPalette.white80),
          ),
        ],
      ),
      body: snap == null
          ? const Center(
              child: CircularProgressIndicator(color: ThuyilPalette.gold),
            )
          : Column(
              children: [
                // Studio Switcher Dropdown Strip (Matching Web Sidebar-Free Dropdown Nav)
                Container(
                  color: ThuyilPalette.tealSurface,
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                  decoration: const BoxDecoration(
                    border: Border(
                      bottom: BorderSide(color: ThuyilPalette.tealHairline),
                    ),
                  ),
                  child: Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
                        color: ThuyilPalette.gold,
                        child: Text(
                          currentChapter.code,
                          style: const TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                            color: ThuyilPalette.tealDeep,
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: DropdownButtonHideUnderline(
                          child: DropdownButton<String>(
                            value: _activeKey,
                            isExpanded: true,
                            dropdownColor: ThuyilPalette.tealPanel,
                            icon: const Icon(Icons.expand_more, color: ThuyilPalette.gold),
                            style: const TextStyle(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w600,
                              color: ThuyilPalette.white,
                            ),
                            items: allowedChapters
                                .map((ch) => DropdownMenuItem(
                                      value: ch.key,
                                      child: Text('${ch.code}  •  ${ch.label}'),
                                    ))
                                .toList(),
                            onChanged: (val) {
                              if (val != null) {
                                setState(() => _activeKey = val);
                              }
                            },
                          ),
                        ),
                      ),
                    ],
                  ),
                ),

                // Inline Toast / Error Feedback Bar
                if (widget.api.errorMessage != null || widget.api.bannerMessage != null)
                  Container(
                    width: double.infinity,
                    color: widget.api.errorMessage != null
                        ? ThuyilPalette.bedMaintenance.withValues(alpha: 0.22)
                        : ThuyilPalette.bedAvailable.withValues(alpha: 0.18),
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                    child: Row(
                      children: [
                        Expanded(
                          child: Text(
                            widget.api.errorMessage ?? widget.api.bannerMessage!,
                            style: const TextStyle(fontSize: 11.5, color: ThuyilPalette.white),
                          ),
                        ),
                        InkWell(
                          onTap: widget.api.clearNotifications,
                          child: const Icon(Icons.close, size: 15, color: ThuyilPalette.white65),
                        ),
                      ],
                    ),
                  ),

                // Active Studio Content with Architectural Transition
                Expanded(
                  child: RefreshIndicator(
                    color: ThuyilPalette.gold,
                    backgroundColor: ThuyilPalette.tealPanel,
                    onRefresh: () => widget.api.loadSnapshot(),
                    child: SingleChildScrollView(
                      physics: const AlwaysScrollableScrollPhysics(),
                      padding: const EdgeInsets.all(14),
                      child: AnimatedSwitcher(
                        duration: const Duration(milliseconds: 320),
                        switchInCurve: Curves.easeOutCubic,
                        transitionBuilder: (child, anim) => FadeTransition(
                          opacity: anim,
                          child: SlideTransition(
                            position: Tween<Offset>(
                              begin: const Offset(0, 0.03),
                              end: Offset.zero,
                            ).animate(anim),
                            child: child,
                          ),
                        ),
                        child: KeyedSubtree(
                          key: ValueKey(_activeKey),
                          child: _opsKeys.contains(_activeKey)
                              ? OperationsStudiosView(
                                  chapterKey: _activeKey,
                                  api: widget.api,
                                  snapshot: snap,
                                  selectedDate: widget.api.targetDate,
                                  onDateChange: widget.api.setTargetDate,
                                  onSwitchChapter: (k) => setState(() => _activeKey = k),
                                  onBedTap: (bedSnap) => _openBedDrawer(context, bedSnap, snap),
                                )
                              : FinanceAndComplianceStudiosView(
                                  chapterKey: _activeKey,
                                  api: widget.api,
                                  snapshot: snap,
                                ),
                        ),
                      ),
                    ),
                  ),
                ),

                // Quick Prev / Next Studio Architectural Stepper Strip
                Container(
                  color: ThuyilPalette.tealPanel,
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  decoration: const BoxDecoration(
                    border: Border(top: BorderSide(color: ThuyilPalette.tealHairline)),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      _stepBtn(
                        'PREV',
                        allowedChapters.indexWhere((c) => c.key == _activeKey) > 0,
                        () {
                          final idx = allowedChapters.indexWhere((c) => c.key == _activeKey);
                          if (idx > 0) setState(() => _activeKey = allowedChapters[idx - 1].key);
                        },
                      ),
                      Wrap(
                        spacing: 10,
                        children: [
                          InkWell(
                            onTap: () => showLegalDocumentSheet(context, 'PRIVACY'),
                            child: const Text('Privacy',
                                style: TextStyle(fontSize: 10, color: ThuyilPalette.white45)),
                          ),
                          InkWell(
                            onTap: () => showLegalDocumentSheet(context, 'TERMS'),
                            child: const Text('Terms',
                                style: TextStyle(fontSize: 10, color: ThuyilPalette.white45)),
                          ),
                        ],
                      ),
                      _stepBtn(
                        'NEXT',
                        allowedChapters.indexWhere((c) => c.key == _activeKey) <
                            allowedChapters.length - 1,
                        () {
                          final idx = allowedChapters.indexWhere((c) => c.key == _activeKey);
                          if (idx < allowedChapters.length - 1) {
                            setState(() => _activeKey = allowedChapters[idx + 1].key);
                          }
                        },
                      ),
                    ],
                  ),
                ),
              ],
            ),
    );
  }

  Widget _stepBtn(String label, bool enabled, VoidCallback onTap) {
    return InkWell(
      onTap: enabled ? onTap : null,
      child: Opacity(
        opacity: enabled ? 1.0 : 0.35,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
          decoration: BoxDecoration(
            border: Border.all(color: ThuyilPalette.goldMuted),
          ),
          child: Text(
            label,
            style: const TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w700,
              letterSpacing: 1.2,
              color: ThuyilPalette.goldLight,
            ),
          ),
        ),
      ),
    );
  }

  void _openBedDrawer(BuildContext context, BedSnapshot bs, HostelSnapshot snap) {
    showBedActionSheet(
      context: context,
      api: widget.api,
      bedSnapshot: bs,
      snapshot: snap,
      selectedDate: widget.api.targetDate,
      onOpenBookingStudio: () => setState(() => _activeKey = 'bookings'),
    );
  }
}
