import 'package:material_ui/material_ui.dart';
import 'package:qr_flutter/qr_flutter.dart';
import '../models/hostel_models.dart';
import '../services/api_client.dart';
import '../theme/thuyil_theme.dart';
import '../widgets/spatial_dormitory_map.dart';
import '../widgets/ui_kit.dart';

/// Studios 01–08: Dashboard, Spatial Floorplan, Bookings, Guests,
/// Portal Monitor, Check-in/Out Desk, One-Time QR Pass, Extensions & Transfers.
class OperationsStudiosView extends StatefulWidget {
  final String chapterKey;
  final ThuyilApiClient api;
  final HostelSnapshot snapshot;
  final String selectedDate;
  final ValueChanged<String> onDateChange;
  final ValueChanged<BedSnapshot> onBedTap;
  final ValueChanged<String> onSwitchChapter;

  const OperationsStudiosView({
    super.key,
    required this.chapterKey,
    required this.api,
    required this.snapshot,
    required this.selectedDate,
    required this.onDateChange,
    required this.onBedTap,
    required this.onSwitchChapter,
  });

  @override
  State<OperationsStudiosView> createState() => _OperationsStudiosViewState();
}

class _OperationsStudiosViewState extends State<OperationsStudiosView> {
  String _bookingSearch = '';
  String _bookingStatusFilter = 'ALL';
  final Map<String, String> _decryptedIds = {};

  // Quick QR Scanner / Token Verifier state
  final TextEditingController _qrTokenInput = TextEditingController();
  QrPassToken? _scannedPass;
  String? _qrVerifyError;
  String? _qrVerifySuccess;
  String _qrPurpose = 'CHECKIN';
  String _qrBookingId = '';
  String _qrSettleMode = 'UPI';

  // Stay Extension & Reallocation state
  String _extBookingId = '';
  final TextEditingController _extDateCtrl = TextEditingController();
  String _extAltBed = '';

  @override
  void initState() {
    super.initState();
    _syncDefaults();
  }

  @override
  void didUpdateWidget(covariant OperationsStudiosView oldWidget) {
    super.didUpdateWidget(oldWidget);
    _syncDefaults();
  }

  void _syncDefaults() {
    if (_qrBookingId.isEmpty && widget.snapshot.bookings.isNotEmpty) {
      _qrBookingId = widget.snapshot.bookings.first.id;
    }
    if (_extBookingId.isEmpty && widget.snapshot.bookings.isNotEmpty) {
      final firstActive = widget.snapshot.bookings.firstWhere(
        (b) => b.status == 'Checked-in' || b.status == 'Confirmed',
        orElse: () => widget.snapshot.bookings.first,
      );
      _extBookingId = firstActive.id;
      final dt = DateTime.tryParse(firstActive.checkOutDate);
      if (dt != null && _extDateCtrl.text.isEmpty) {
        final next = dt.add(const Duration(days: 1));
        _extDateCtrl.text =
            '${next.year.toString().padLeft(4, '0')}-${next.month.toString().padLeft(2, '0')}-${next.day.toString().padLeft(2, '0')}';
      }
    }
  }

  @override
  void dispose() {
    _qrTokenInput.dispose();
    _extDateCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    switch (widget.chapterKey) {
      case 'dashboard':
        return _buildDashboard();
      case 'floorplan':
        return _buildFloorplan();
      case 'bookings':
        return _buildBookings();
      case 'guests':
        return _buildGuests();
      case 'portal_monitor':
        return _buildPortalMonitor();
      case 'checkin_out':
        return _buildCheckinDesk();
      case 'qr_pass':
        return _buildQrStudio();
      case 'extensions':
        return _buildExtensions();
      default:
        return _buildDashboard();
    }
  }

  Widget _buildDashboard() {
    final beds = widget.snapshot.beds;
    final occMale = beds.where((b) => b.visualStatus == 'OCCUPIED_MALE').length;
    final occFemale = beds.where((b) => b.visualStatus == 'OCCUPIED_FEMALE').length;
    final avail = beds.where((b) => b.visualStatus == 'AVAILABLE').length;
    final reserved = beds.where((b) => b.visualStatus == 'RESERVED').length;
    final cleaning = beds
        .where((b) =>
            b.visualStatus == 'CLEANING_PENDING' ||
            b.visualStatus == 'CLEANING_IN_PROGRESS' ||
            b.visualStatus == 'INSPECTION_PENDING')
        .length;
    final maint = beds.where((b) => b.visualStatus == 'MAINTENANCE_BLOCKED').length;
    final outstanding = widget.snapshot.bookings
        .where((b) => b.status != 'Cancelled')
        .fold<double>(0, (s, b) => s + b.balanceAmount);
    final totalCollected = widget.snapshot.payments
        .where((p) => p.status == 'CAPTURED')
        .fold<double>(0, (s, p) => s + p.amount);

    final isHk = widget.api.session?.roleName == 'HOUSEKEEPING';

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ThuyilSectionHeader(
          chapter: '01 • COMMAND OVERVIEW',
          title: 'Madurai Dormitory Pulse',
          subtitle: 'Live synced view across Web, Mobile & PostgreSQL',
          trailing: isHk
              ? null
              : ElevatedButton.icon(
                  onPressed: () => _openNewBookingDialog(context),
                  icon: const Icon(Icons.add, size: 15),
                  label: const Text('BOOK BUNK'),
                ),
        ),
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          crossAxisSpacing: 8,
          mainAxisSpacing: 8,
          childAspectRatio: 1.72,
          children: [
            ThuyilKpiCard(
              label: 'Occupied / 16 Bunks',
              value: '${occMale + occFemale} / ${beds.length}',
              footnote: '$occMale Male • $occFemale Female',
              accent: ThuyilPalette.bedMale,
            ),
            ThuyilKpiCard(
              label: 'Available & Reserved',
              value: '$avail Open',
              footnote: '$reserved Reserved bunks',
              accent: ThuyilPalette.bedAvailable,
            ),
            ThuyilKpiCard(
              label: 'Turnover & Blocks',
              value: '$cleaning Clean • $maint Maint',
              footnote: 'Linked to 3D bunk status',
              accent: ThuyilPalette.bedCleaning,
            ),
            ThuyilKpiCard(
              label: 'Captured Revenue',
              value: '₹${totalCollected.toStringAsFixed(0)}',
              footnote: 'Due: ₹${outstanding.toStringAsFixed(0)}',
              accent: ThuyilPalette.gold,
            ),
          ],
        ),
        const SizedBox(height: 16),
        SpatialDormitoryMap(
          snapshot: widget.snapshot,
          selectedDate: widget.selectedDate,
          onDateChange: widget.onDateChange,
          onBedTap: widget.onBedTap,
          compact: true,
        ),
      ],
    );
  }

  Widget _buildFloorplan() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const ThuyilSectionHeader(
          chapter: '02 • SPATIAL INVENTORY',
          title: '3D Cabin 1 & Cabin 2 Cutaway',
          subtitle: 'Pure #FFFFFF white architectural stage with live PostgreSQL lock state',
        ),
        SpatialDormitoryMap(
          snapshot: widget.snapshot,
          selectedDate: widget.selectedDate,
          onDateChange: widget.onDateChange,
          onBedTap: widget.onBedTap,
          compact: false,
        ),
      ],
    );
  }

  Widget _buildBookings() {
    final list = widget.snapshot.bookings.where((b) {
      final matchesSearch = _bookingSearch.isEmpty ||
          b.bookingCode.toLowerCase().contains(_bookingSearch.toLowerCase()) ||
          b.primaryGuestName.toLowerCase().contains(_bookingSearch.toLowerCase()) ||
          b.primaryMobile.contains(_bookingSearch);
      final matchesStatus =
          _bookingStatusFilter == 'ALL' || b.status == _bookingStatusFilter;
      return matchesSearch && matchesStatus;
    }).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ThuyilSectionHeader(
          chapter: '03 • RESERVATION LEDGER',
          title: 'Bookings & Multi-Bed Locks',
          trailing: ElevatedButton.icon(
            onPressed: () => _openNewBookingDialog(context),
            icon: const Icon(Icons.add, size: 15),
            label: const Text('NEW BOOKING'),
          ),
        ),
        Row(
          children: [
            Expanded(
              child: TextField(
                onChanged: (v) => setState(() => _bookingSearch = v),
                decoration: const InputDecoration(
                  labelText: 'Search code, guest or phone',
                  prefixIcon: Icon(Icons.search, size: 16, color: ThuyilPalette.gold),
                ),
              ),
            ),
            const SizedBox(width: 8),
            SizedBox(
              width: 135,
              child: DropdownButtonFormField<String>(
                initialValue: _bookingStatusFilter,
                decoration: const InputDecoration(labelText: 'Status'),
                items: const [
                  'ALL',
                  'Checked-in',
                  'Confirmed',
                  'Partially Paid',
                  'Pending Confirmation',
                  'Checked-out',
                ]
                    .map((s) => DropdownMenuItem(value: s, child: Text(s, overflow: TextOverflow.ellipsis)))
                    .toList(),
                onChanged: (v) => setState(() => _bookingStatusFilter = v ?? 'ALL'),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        for (final b in list)
          Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: ThuyilPalette.tealSurface,
              border: Border.all(color: ThuyilPalette.tealHairline),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      b.bookingCode,
                      style: const TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w800,
                        color: ThuyilPalette.goldLight,
                      ),
                    ),
                    ThuyilBadge(b.status, color: _bookingStatusColor(b.status)),
                  ],
                ),
                const SizedBox(height: 6),
                Text(
                  '${b.primaryGuestName}  •  ${b.primaryMobile}',
                  style: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                    color: ThuyilPalette.white,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  'Source: ${b.source}${b.otaReference != null ? ' (${b.otaReference})' : ''}  •  ${b.bedCount} Bunk(s)',
                  style: const TextStyle(fontSize: 11, color: ThuyilPalette.white65),
                ),
                const SizedBox(height: 4),
                Text(
                  'Dates: ${b.checkInDate} → ${b.checkOutDate} (${b.nights}N)  •  Total ₹${b.totalAmount.toStringAsFixed(0)} • Balance ₹${b.balanceAmount.toStringAsFixed(0)}',
                  style: const TextStyle(fontSize: 11.5, color: ThuyilPalette.goldSoft),
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 8,
                  runSpacing: 6,
                  children: [
                    if (b.status != 'Checked-in' && b.status != 'Checked-out')
                      OutlinedButton(
                        onPressed: () => widget.api.postJson(
                          '/api/beds/actions',
                          {'action': 'CHECKIN', 'bookingId': b.id},
                          successToast: 'Checked in ${b.bookingCode}',
                        ),
                        child: const Text('CHECK IN'),
                      ),
                    OutlinedButton(
                      onPressed: () {
                        setState(() {
                          _qrBookingId = b.id;
                          _qrPurpose = b.status == 'Checked-in' ? 'CHECKOUT' : 'CHECKIN';
                        });
                        widget.onSwitchChapter('qr_pass');
                      },
                      child: const Text('1-TIME QR PASS'),
                    ),
                  ],
                ),
              ],
            ),
          ),
      ],
    );
  }

  Widget _buildGuests() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const ThuyilSectionHeader(
          chapter: '04 • GUEST IDENTITY VAULT',
          title: 'Permanent Profiles & AES-256 Decrypt',
          subtitle: 'IDs are masked by default; decryption logs an immutable audit entry',
        ),
        for (final g in widget.snapshot.guests)
          Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: ThuyilPalette.tealSurface,
              border: Border.all(color: ThuyilPalette.tealHairline),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      '${g.permanentGuestCode} • ${g.fullName}',
                      style: const TextStyle(
                        fontSize: 13.5,
                        fontWeight: FontWeight.w700,
                        color: ThuyilPalette.white,
                      ),
                    ),
                    ThuyilBadge(
                      g.verificationStatus,
                      color: g.verificationStatus == 'VERIFIED'
                          ? ThuyilPalette.bedAvailable
                          : ThuyilPalette.bedReserved,
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Text(
                  '${g.gender} • ${g.nationality} • Mobile: ${g.mobile} • Stays: ${g.totalStays}',
                  style: const TextStyle(fontSize: 11.5, color: ThuyilPalette.white80),
                ),
                const SizedBox(height: 4),
                Text(
                  '${g.addressLine}, ${g.city}, ${g.district}, ${g.state} - ${g.pinCode}',
                  style: const TextStyle(fontSize: 11, color: ThuyilPalette.white65),
                ),
                const SizedBox(height: 8),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      '${g.idType}: ${_decryptedIds[g.id] ?? g.idNumberMasked}',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: _decryptedIds.containsKey(g.id)
                            ? ThuyilPalette.bedAvailable
                            : ThuyilPalette.goldLight,
                      ),
                    ),
                    OutlinedButton.icon(
                      onPressed: () async {
                        final res = await widget.api.postJson(
                          '/api/guests/decrypt',
                          {'guestId': g.id},
                          autoRefresh: false,
                        );
                        if (res != null && res['decryptedId'] != null && mounted) {
                          setState(() {
                            _decryptedIds[g.id] = res['decryptedId'].toString();
                          });
                        }
                      },
                      icon: const Icon(Icons.key, size: 14),
                      label: Text(_decryptedIds.containsKey(g.id) ? 'DECRYPTED' : 'DECRYPT ID'),
                    ),
                  ],
                ),
              ],
            ),
          ),
      ],
    );
  }

  Widget _buildPortalMonitor() {
    final queue = widget.snapshot.bookings
        .where((b) => b.status != 'Checked-out' && b.status != 'Cancelled')
        .toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const ThuyilSectionHeader(
          chapter: '05 • SELF-CHECK-IN MONITOR',
          title: 'Pre-Arrival Verification Queue',
          subtitle: 'Guest portal submissions awaiting reception desk verification',
        ),
        for (final b in queue)
          Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: ThuyilPalette.tealSurface,
              border: Border.all(color: ThuyilPalette.tealHairline),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      '${b.bookingCode} • ${b.primaryGuestName}',
                      style: const TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w700,
                        color: ThuyilPalette.white,
                      ),
                    ),
                    ThuyilBadge(b.selfCheckinStatus),
                  ],
                ),
                const SizedBox(height: 6),
                Text(
                  'Token: ${b.selfCheckinToken} • Signature: ${b.digitalSignature ?? 'Pending'}',
                  style: const TextStyle(fontSize: 11, color: ThuyilPalette.white65),
                ),
                const SizedBox(height: 10),
                if (b.status != 'Checked-in')
                  ElevatedButton(
                    onPressed: () => widget.api.postJson(
                      '/api/beds/actions',
                      {'action': 'CHECKIN', 'bookingId': b.id},
                      successToast: 'Verified & checked in ${b.primaryGuestName}',
                    ),
                    child: const Text('APPROVE PHYSICAL CHECK-IN'),
                  ),
              ],
            ),
          ),
      ],
    );
  }

  Widget _buildCheckinDesk() {
    final active = widget.snapshot.bookings
        .where((b) => b.status != 'Cancelled' && b.status != 'Checked-out')
        .toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const ThuyilSectionHeader(
          chapter: '06 • FRONT DESK ENGINE',
          title: 'Guided Check-In & Check-Out',
          subtitle: 'Checkout auto-settles balance, issues GST invoice & dispatches cleaning',
        ),
        for (final b in active)
          Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: ThuyilPalette.tealSurface,
              border: Border.all(color: ThuyilPalette.tealHairline),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '${b.bookingCode} • ${b.primaryGuestName}',
                        style: const TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w700,
                          color: ThuyilPalette.white,
                        ),
                      ),
                      const SizedBox(height: 3),
                      Text(
                        '${b.checkInDate} → ${b.checkOutDate} • Bal ₹${b.balanceAmount.toStringAsFixed(0)}',
                        style: const TextStyle(fontSize: 11, color: ThuyilPalette.goldSoft),
                      ),
                    ],
                  ),
                ),
                if (b.status == 'Checked-in')
                  ElevatedButton(
                    onPressed: () => widget.api.postJson(
                      '/api/beds/actions',
                      {
                        'action': 'CHECKOUT',
                        'bookingId': b.id,
                        'settleBalanceMode': 'UPI',
                      },
                      successToast: 'Checked out ${b.bookingCode} + Invoice generated',
                    ),
                    child: const Text('CHECK OUT'),
                  )
                else
                  OutlinedButton(
                    onPressed: () => widget.api.postJson(
                      '/api/beds/actions',
                      {'action': 'CHECKIN', 'bookingId': b.id},
                      successToast: 'Checked in ${b.bookingCode}',
                    ),
                    child: const Text('CHECK IN'),
                  ),
              ],
            ),
          ),
      ],
    );
  }

  Widget _buildQrStudio() {
    final bookings = widget.snapshot.bookings
        .where((b) => b.status != 'Cancelled')
        .toList();
    if (bookings.isNotEmpty && !bookings.any((b) => b.id == _qrBookingId)) {
      _qrBookingId = bookings.first.id;
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const ThuyilSectionHeader(
          chapter: '07 • ONE-TIME QR VERIFICATION',
          title: 'Unique Guest Pass Generator & Verifier',
          subtitle: 'Each token works once for Check-In or Check-Out across Web & Mobile',
        ),

        // Generator Panel
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: ThuyilPalette.tealSurface,
            border: Border.all(color: ThuyilPalette.gold),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text(
                'GENERATE SINGLE-USE QR PASS',
                style: TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 1.4,
                  color: ThuyilPalette.gold,
                ),
              ),
              const SizedBox(height: 10),
              if (bookings.isNotEmpty)
                DropdownButtonFormField<String>(
                  key: ValueKey('qr_b_$_qrBookingId'),
                  initialValue: _qrBookingId,
                  decoration: const InputDecoration(labelText: 'Guest Booking'),
                  items: bookings
                      .map((b) => DropdownMenuItem(
                            value: b.id,
                            child: Text('${b.bookingCode} • ${b.primaryGuestName}'),
                          ))
                      .toList(),
                  onChanged: (v) => setState(() => _qrBookingId = v ?? ''),
                ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: DropdownButtonFormField<String>(
                      key: ValueKey('qr_p_$_qrPurpose'),
                      initialValue: _qrPurpose,
                      decoration: const InputDecoration(labelText: 'Pass Purpose'),
                      items: const ['CHECKIN', 'CHECKOUT']
                          .map((p) => DropdownMenuItem(value: p, child: Text(p)))
                          .toList(),
                      onChanged: (v) => setState(() => _qrPurpose = v ?? 'CHECKIN'),
                    ),
                  ),
                  const SizedBox(width: 10),
                  ElevatedButton.icon(
                    onPressed: _qrBookingId.isEmpty
                        ? null
                        : () async {
                            final res = await widget.api.postJson(
                              '/api/qr-passes',
                              {
                                'action': 'GENERATE',
                                'bookingId': _qrBookingId,
                                'purpose': _qrPurpose,
                                'actorName': widget.api.session?.fullName ?? 'Reception',
                              },
                              successToast: 'Created single-use $_qrPurpose QR pass',
                            );
                            if (res != null && res['pass'] != null && mounted) {
                              final p = QrPassToken.fromJson(res['pass'] as Map<String, dynamic>);
                              setState(() {
                                _scannedPass = p;
                                _qrTokenInput.text = p.token;
                                _qrVerifyError = null;
                                _qrVerifySuccess = null;
                              });
                            }
                          },
                    icon: const Icon(Icons.qr_code_2, size: 16),
                    label: const Text('GENERATE'),
                  ),
                ],
              ),
            ],
          ),
        ),

        const SizedBox(height: 14),

        // Token Lookup / Guest Side Verification Simulator (Same as /qr/[token])
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: ThuyilPalette.tealPanel,
            border: Border.all(color: ThuyilPalette.tealHairline),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text(
                'VERIFY / SCAN ONE-TIME QR TOKEN',
                style: TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 1.4,
                  color: ThuyilPalette.goldSoft,
                ),
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _qrTokenInput,
                      decoration: const InputDecoration(
                        labelText: 'Token ID or /qr/ URL',
                        hintText: 'THUYIL-QR-...',
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  OutlinedButton(
                    onPressed: () async {
                      var tok = _qrTokenInput.text.trim();
                      if (tok.contains('/qr/')) {
                        tok = tok.split('/qr/').last.trim();
                      }
                      if (tok.isEmpty) return;
                      final res = await widget.api.getJson('/api/qr-passes?token=$tok');
                      if (!mounted) return;
                      if (res != null && res['pass'] != null) {
                        setState(() {
                          _scannedPass =
                              QrPassToken.fromJson(res['pass'] as Map<String, dynamic>);
                          _qrVerifyError = null;
                          _qrVerifySuccess = null;
                        });
                      } else {
                        setState(() {
                          _scannedPass = null;
                          _qrVerifyError = widget.api.errorMessage ?? 'Token invalid';
                        });
                      }
                    },
                    child: const Text('INSPECT'),
                  ),
                ],
              ),
              if (_qrVerifyError != null) ...[
                const SizedBox(height: 8),
                Text(_qrVerifyError!,
                    style: const TextStyle(fontSize: 11.5, color: ThuyilPalette.bedMaintenance)),
              ],
              if (_qrVerifySuccess != null) ...[
                const SizedBox(height: 8),
                Text(_qrVerifySuccess!,
                    style: const TextStyle(fontSize: 11.5, color: ThuyilPalette.bedAvailable)),
              ],
              if (_scannedPass != null) ...[
                const SizedBox(height: 12),
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: ThuyilPalette.tealSurface,
                    border: Border.all(
                      color: _scannedPass!.status == 'VERIFIED_USED'
                          ? ThuyilPalette.bedMaintenance
                          : ThuyilPalette.bedAvailable,
                    ),
                  ),
                  child: Column(
                    children: [
                      Row(
                        children: [
                          Container(
                            color: ThuyilPalette.white,
                            padding: const EdgeInsets.all(6),
                            child: QrImageView(
                              data: '${widget.api.serverUrl}/qr/${_scannedPass!.token}',
                              version: QrVersions.auto,
                              size: 110,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                ThuyilBadge(
                                  '${_scannedPass!.purpose} • ${_scannedPass!.status}',
                                  color: _scannedPass!.status == 'VERIFIED_USED'
                                      ? ThuyilPalette.bedMaintenance
                                      : ThuyilPalette.bedAvailable,
                                ),
                                const SizedBox(height: 6),
                                Text(
                                  _scannedPass!.guestName,
                                  style: const TextStyle(
                                    fontSize: 14,
                                    fontWeight: FontWeight.w700,
                                    color: ThuyilPalette.white,
                                  ),
                                ),
                                Text(
                                  'Booking: ${_scannedPass!.bookingCode}',
                                  style: const TextStyle(
                                      fontSize: 11, color: ThuyilPalette.goldSoft),
                                ),
                                Text(
                                  'Beds: ${_scannedPass!.bedCodes.join(", ")}',
                                  style: const TextStyle(
                                      fontSize: 11, color: ThuyilPalette.white80),
                                ),
                                Text(
                                  'Registered: ${_scannedPass!.registeredDate}\nBalance: ₹${_scannedPass!.balanceAmount.toStringAsFixed(0)}',
                                  style: const TextStyle(
                                      fontSize: 10.5, color: ThuyilPalette.white65),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      if (_scannedPass!.status == 'ACTIVE') ...[
                        if (_scannedPass!.purpose == 'CHECKOUT')
                          Padding(
                            padding: const EdgeInsets.only(bottom: 8),
                            child: DropdownButtonFormField<String>(
                              initialValue: _qrSettleMode,
                              decoration: const InputDecoration(labelText: 'Checkout Settlement Mode'),
                              items: const ['UPI', 'Cash', 'Bank Transfer', 'OTA Prepaid']
                                  .map((m) => DropdownMenuItem(value: m, child: Text(m)))
                                  .toList(),
                              onChanged: (v) => setState(() => _qrSettleMode = v ?? 'UPI'),
                            ),
                          ),
                        SizedBox(
                          width: double.infinity,
                          child: ElevatedButton(
                            onPressed: () async {
                              final res = await widget.api.postJson(
                                '/api/qr-passes',
                                {
                                  'action': 'CONFIRM',
                                  'token': _scannedPass!.token,
                                  'settleBalanceMode': _qrSettleMode,
                                },
                                successToast: 'QR pass verified & burned (single-use)',
                              );
                              if (!mounted) return;
                              if (res != null && res['pass'] != null) {
                                setState(() {
                                  _scannedPass = QrPassToken.fromJson(
                                      res['pass'] as Map<String, dynamic>);
                                  _qrVerifySuccess =
                                      'Confirmed ${_scannedPass!.purpose} for ${_scannedPass!.guestName}. Link permanently expired.';
                                  _qrVerifyError = null;
                                });
                              } else {
                                setState(() => _qrVerifyError = widget.api.errorMessage);
                              }
                            },
                            child: Text(
                              _scannedPass!.purpose == 'CHECKIN'
                                  ? 'GUEST CONFIRM CHECK-IN (BURNS QR)'
                                  : 'GUEST CONFIRM CHECK-OUT (BURNS QR)',
                            ),
                          ),
                        ),
                      ] else
                        const Text(
                          'VERIFIED & BURNED • Re-scanning returns HTTP 410 Gone',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            color: ThuyilPalette.bedMaintenance,
                          ),
                        ),
                    ],
                  ),
                ),
              ],
            ],
          ),
        ),

        const SizedBox(height: 14),
        const Text(
          'RECENT ISSUED QR PASSES',
          style: TextStyle(
            fontSize: 10,
            fontWeight: FontWeight.w700,
            letterSpacing: 1.4,
            color: ThuyilPalette.gold,
          ),
        ),
        const SizedBox(height: 8),
        for (final p in widget.snapshot.qrPasses)
          InkWell(
            onTap: () => setState(() {
              _scannedPass = p;
              _qrTokenInput.text = p.token;
              _qrVerifyError = null;
              _qrVerifySuccess = null;
            }),
            child: Container(
              margin: const EdgeInsets.only(bottom: 8),
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: ThuyilPalette.tealSurface,
                border: Border.all(color: ThuyilPalette.tealHairline),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '${p.bookingCode} • ${p.guestName}',
                          style: const TextStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w700,
                              color: ThuyilPalette.white),
                        ),
                        Text(
                          '${p.purpose} • ${p.token}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(fontSize: 10.5, color: ThuyilPalette.white65),
                        ),
                      ],
                    ),
                  ),
                  ThuyilBadge(
                    p.status == 'ACTIVE' ? 'ACTIVE' : 'USED',
                    color: p.status == 'ACTIVE'
                        ? ThuyilPalette.bedAvailable
                        : ThuyilPalette.bedMaintenance,
                  ),
                ],
              ),
            ),
          ),
      ],
    );
  }

  Widget _buildExtensions() {
    final activeBookings = widget.snapshot.bookings
        .where((b) => b.status != 'Cancelled' && b.status != 'Checked-out')
        .toList();
    final availBeds = widget.snapshot.beds
        .where((b) => b.visualStatus == 'AVAILABLE')
        .map((b) => b.bed.bedCode)
        .toList();
    if (_extAltBed.isEmpty && availBeds.isNotEmpty) {
      _extAltBed = availBeds.first;
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const ThuyilSectionHeader(
          chapter: '08 • EXTENSIONS & TRANSFERS',
          title: 'Stay Extension & 3D Bunk Reallocation',
          subtitle: 'Keeps original Booking ID while checking same-bed overlap constraints',
        ),
        if (activeBookings.isNotEmpty)
          Container(
            padding: const EdgeInsets.all(14),
            margin: const EdgeInsets.only(bottom: 14),
            decoration: BoxDecoration(
              color: ThuyilPalette.tealSurface,
              border: Border.all(color: ThuyilPalette.gold),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                DropdownButtonFormField<String>(
                  initialValue: activeBookings.any((b) => b.id == _extBookingId)
                      ? _extBookingId
                      : activeBookings.first.id,
                  decoration: const InputDecoration(labelText: 'Select Active Stay'),
                  items: activeBookings
                      .map((b) => DropdownMenuItem(
                            value: b.id,
                            child: Text('${b.bookingCode} • ${b.primaryGuestName}'),
                          ))
                      .toList(),
                  onChanged: (v) => setState(() => _extBookingId = v ?? ''),
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _extDateCtrl,
                        decoration: const InputDecoration(
                          labelText: 'New Checkout Date',
                          hintText: 'YYYY-MM-DD',
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    if (availBeds.isNotEmpty)
                      SizedBox(
                        width: 110,
                        child: DropdownButtonFormField<String>(
                          initialValue: availBeds.contains(_extAltBed) ? _extAltBed : availBeds.first,
                          decoration: const InputDecoration(labelText: 'Alt Bed'),
                          items: availBeds
                              .map((c) => DropdownMenuItem(value: c, child: Text(c)))
                              .toList(),
                          onChanged: (v) => setState(() => _extAltBed = v ?? ''),
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 10),
                ElevatedButton(
                  onPressed: () => widget.api.postJson(
                    '/api/beds/actions',
                    {
                      'action': 'EXTEND_STAY',
                      'bookingId': _extBookingId,
                      'requestedEndDate': _extDateCtrl.text.trim(),
                      if (_extAltBed.isNotEmpty) 'alternativeBedCode': _extAltBed,
                      'approveImmediately': true,
                    },
                    successToast: 'Processed stay extension on $_extBookingId',
                  ),
                  child: const Text('EXTEND STAY & CHECK AVAILABILITY'),
                ),
              ],
            ),
          ),

        const Text(
          'EXTENSION REQUESTS',
          style: TextStyle(
              fontSize: 10, fontWeight: FontWeight.w700, letterSpacing: 1.4, color: ThuyilPalette.gold),
        ),
        const SizedBox(height: 8),
        for (final ext in widget.snapshot.extensions)
          Container(
            margin: const EdgeInsets.only(bottom: 8),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: ThuyilPalette.tealSurface,
              border: Border.all(color: ThuyilPalette.tealHairline),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '${ext.bookingCode} • ${ext.guestName}',
                        style: const TextStyle(
                            fontSize: 12.5, fontWeight: FontWeight.w700, color: ThuyilPalette.white),
                      ),
                      Text(
                        '${ext.previousEndDate} → ${ext.requestedEndDate} (+${ext.extraNights}N • ₹${ext.extraCharge.toStringAsFixed(0)}) • Bed ${ext.assignedBedCode}',
                        style: const TextStyle(fontSize: 11, color: ThuyilPalette.white65),
                      ),
                    ],
                  ),
                ),
                if (ext.status == 'PENDING')
                  OutlinedButton(
                    onPressed: () => widget.api.postJson(
                      '/api/beds/actions',
                      {'action': 'APPROVE_EXTENSION', 'extensionId': ext.id},
                      successToast: 'Approved extension for ${ext.bookingCode}',
                    ),
                    child: const Text('APPROVE'),
                  )
                else
                  ThuyilBadge(ext.status),
              ],
            ),
          ),

        const SizedBox(height: 12),
        const Text(
          'BED TRANSFER LOGS',
          style: TextStyle(
              fontSize: 10, fontWeight: FontWeight.w700, letterSpacing: 1.4, color: ThuyilPalette.gold),
        ),
        const SizedBox(height: 8),
        for (final t in widget.snapshot.transfers)
          Container(
            margin: const EdgeInsets.only(bottom: 6),
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: ThuyilPalette.tealPanel,
              border: Border.all(color: ThuyilPalette.tealHairline),
            ),
            child: Text(
              '${t.transferDate}: ${t.guestName} moved ${t.fromBedCode} → ${t.toBedCode} (${t.reason})',
              style: const TextStyle(fontSize: 11.5, color: ThuyilPalette.white80),
            ),
          ),
      ],
    );
  }

  Color _bookingStatusColor(String status) {
    if (status == 'Checked-in') return ThuyilPalette.bedAvailable;
    if (status == 'Confirmed' || status == 'Partially Paid') return ThuyilPalette.bedReserved;
    if (status == 'Cancelled') return ThuyilPalette.bedMaintenance;
    return ThuyilPalette.gold;
  }

  void _openNewBookingDialog(BuildContext context) {
    final nameCtrl = TextEditingController();
    final phoneCtrl = TextEditingController(text: '+91 98421 ');
    final idNumCtrl = TextEditingController();
    final cityCtrl = TextEditingController(text: 'Madurai');
    final stateCtrl = TextEditingController(text: 'Tamil Nadu');
    final pinCtrl = TextEditingController(text: '625018');
    final addrCtrl = TextEditingController(text: '14 West Tower St');
    final advanceCtrl = TextEditingController(text: '500');

    final availBeds = widget.snapshot.beds
        .where((b) => b.visualStatus == 'AVAILABLE')
        .map((b) => b.bed.bedCode)
        .toList();
    String selectedBed = availBeds.isNotEmpty ? availBeds.first : 'C1-U4';
    String source = 'Walk-in';
    String gender = 'MALE';
    String idType = 'AADHAAR';
    String payMode = 'UPI';

    final inDate = widget.selectedDate;
    final dtOut = (DateTime.tryParse(inDate) ?? DateTime.now()).add(const Duration(days: 2));
    final outDate =
        '${dtOut.year.toString().padLeft(4, '0')}-${dtOut.month.toString().padLeft(2, '0')}-${dtOut.day.toString().padLeft(2, '0')}';

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: ThuyilPalette.tealPanel,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.zero,
        side: BorderSide(color: ThuyilPalette.gold),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => Padding(
          padding: EdgeInsets.only(
            bottom: MediaQuery.of(ctx).viewInsets.bottom + 20,
            left: 16,
            right: 16,
            top: 16,
          ),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text(
                  'NEW RESERVATION & BUNK LOCK',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 1.4,
                    color: ThuyilPalette.goldLight,
                  ),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: nameCtrl,
                  decoration: const InputDecoration(labelText: 'Guest Full Name'),
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        initialValue: selectedBed,
                        decoration: const InputDecoration(labelText: 'Bunk'),
                        items: widget.snapshot.beds
                            .map((b) => DropdownMenuItem(
                                  value: b.bed.bedCode,
                                  child: Text(b.bed.bedCode),
                                ))
                            .toList(),
                        onChanged: (v) => setModalState(() => selectedBed = v ?? selectedBed),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        initialValue: gender,
                        decoration: const InputDecoration(labelText: 'Gender'),
                        items: const ['MALE', 'FEMALE', 'OTHER']
                            .map((g) => DropdownMenuItem(value: g, child: Text(g)))
                            .toList(),
                        onChanged: (v) => setModalState(() => gender = v ?? 'MALE'),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        initialValue: source,
                        decoration: const InputDecoration(labelText: 'Channel'),
                        items: const [
                          'Walk-in',
                          'MakeMyTrip',
                          'Goibibo',
                          'Google/Direct',
                          'Website',
                          'WhatsApp',
                          'Phone',
                        ]
                            .map((s) => DropdownMenuItem(value: s, child: Text(s)))
                            .toList(),
                        onChanged: (v) => setModalState(() => source = v ?? 'Walk-in'),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: TextField(
                        controller: phoneCtrl,
                        decoration: const InputDecoration(labelText: 'Mobile'),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        initialValue: idType,
                        decoration: const InputDecoration(labelText: 'Gov ID Type'),
                        items: const ['AADHAAR', 'PASSPORT', 'VOTER_ID', 'DRIVING_LICENSE']
                            .map((t) => DropdownMenuItem(value: t, child: Text(t)))
                            .toList(),
                        onChanged: (v) => setModalState(() => idType = v ?? 'AADHAAR'),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: TextField(
                        controller: idNumCtrl,
                        decoration: const InputDecoration(labelText: 'ID Number'),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                TextField(
                  controller: addrCtrl,
                  decoration: const InputDecoration(labelText: 'Address Line'),
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: cityCtrl,
                        decoration: const InputDecoration(labelText: 'City / District'),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: TextField(
                        controller: pinCtrl,
                        decoration: const InputDecoration(labelText: 'PIN Code'),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: advanceCtrl,
                        keyboardType: TextInputType.number,
                        decoration: const InputDecoration(labelText: 'Advance (₹)'),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        initialValue: payMode,
                        decoration: const InputDecoration(labelText: 'Mode'),
                        items: const ['UPI', 'Cash', 'Bank Transfer', 'OTA Prepaid']
                            .map((m) => DropdownMenuItem(value: m, child: Text(m)))
                            .toList(),
                        onChanged: (v) => setModalState(() => payMode = v ?? 'UPI'),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                ElevatedButton(
                  onPressed: () async {
                    if (nameCtrl.text.trim().length < 2 || idNumCtrl.text.trim().length < 4) {
                      return;
                    }
                    final res = await widget.api.postJson(
                      '/api/bookings',
                      {
                        'source': source,
                        'checkInDate': inDate,
                        'checkOutDate': outDate,
                        'bedCodes': [selectedBed],
                        'advanceAmount': double.tryParse(advanceCtrl.text.trim()) ?? 0,
                        'paymentMode': payMode,
                        'otaCollectionMode':
                            payMode == 'OTA Prepaid' ? 'OTA_PREPAID' : 'PAY_AT_PROPERTY',
                        'guest': {
                          'fullName': nameCtrl.text.trim(),
                          'gender': gender,
                          'mobile': phoneCtrl.text.trim(),
                          'addressLine': addrCtrl.text.trim(),
                          'city': cityCtrl.text.trim(),
                          'district': cityCtrl.text.trim(),
                          'state': stateCtrl.text.trim(),
                          'pinCode': pinCtrl.text.trim(),
                          'idType': idType,
                          'idNumber': idNumCtrl.text.trim(),
                        },
                      },
                      successToast: 'Booked bunk $selectedBed ($inDate → $outDate)',
                    );
                    if (res != null && ctx.mounted) Navigator.of(ctx).pop();
                  },
                  child: Text('LOCK BUNK $selectedBed ($inDate → $outDate)'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
