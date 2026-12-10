import 'package:material_ui/material_ui.dart';
import '../models/hostel_models.dart';
import '../services/api_client.dart';
import '../theme/thuyil_theme.dart';

Future<void> showBedActionSheet({
  required BuildContext context,
  required ThuyilApiClient api,
  required BedSnapshot bedSnapshot,
  required HostelSnapshot snapshot,
  required String selectedDate,
  VoidCallback? onOpenBookingStudio,
}) {
  return showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    backgroundColor: ThuyilPalette.tealPanel,
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.zero,
      side: BorderSide(color: ThuyilPalette.gold, width: 1),
    ),
    builder: (ctx) => _BedActionSheetBody(
      api: api,
      bedSnapshot: bedSnapshot,
      snapshot: snapshot,
      selectedDate: selectedDate,
      onOpenBookingStudio: onOpenBookingStudio,
    ),
  );
}

class _BedActionSheetBody extends StatefulWidget {
  final ThuyilApiClient api;
  final BedSnapshot bedSnapshot;
  final HostelSnapshot snapshot;
  final String selectedDate;
  final VoidCallback? onOpenBookingStudio;

  const _BedActionSheetBody({
    required this.api,
    required this.bedSnapshot,
    required this.snapshot,
    required this.selectedDate,
    this.onOpenBookingStudio,
  });

  @override
  State<_BedActionSheetBody> createState() => _BedActionSheetBodyState();
}

class _BedActionSheetBodyState extends State<_BedActionSheetBody> {
  String _reallocateTo = '';
  final String _reallocateReason = 'Guest comfort swap';
  String _extendUntil = '';
  String _maintCategory = 'Electrical';
  String _maintSeverity = 'MEDIUM';
  final TextEditingController _maintDesc = TextEditingController(text: 'Reading lamp socket check');
  String _paymentMode = 'UPI';
  bool _submitting = false;

  @override
  void initState() {
    super.initState();
    final booking = widget.bedSnapshot.booking;
    if (booking != null) {
      final dt = DateTime.tryParse(booking.checkOutDate);
      if (dt != null) {
        final next = dt.add(const Duration(days: 1));
        _extendUntil =
            '${next.year.toString().padLeft(4, '0')}-${next.month.toString().padLeft(2, '0')}-${next.day.toString().padLeft(2, '0')}';
      }
    }
    final avail = widget.snapshot.beds
        .where((b) => b.bed.bedCode != widget.bedSnapshot.bed.bedCode)
        .map((b) => b.bed.bedCode)
        .toList();
    if (avail.isNotEmpty) _reallocateTo = avail.first;
  }

  @override
  void dispose() {
    _maintDesc.dispose();
    super.dispose();
  }

  Future<void> _runBedAction(Map<String, dynamic> payload, String toast) async {
    setState(() => _submitting = true);
    final res = await widget.api.postJson(
      '/api/beds/actions',
      {...payload, 'targetDate': widget.selectedDate},
      successToast: toast,
    );
    if (!mounted) return;
    setState(() => _submitting = false);
    if (res != null) {
      Navigator.of(context).pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    final bs = widget.bedSnapshot;
    final booking = bs.booking;
    final guest = bs.guest;
    final role = widget.api.session?.roleName ?? 'RECEPTION';
    final isHousekeeping = role == 'HOUSEKEEPING';
    final color = ThuyilPalette.statusColor(bs.visualStatus);

    final altBeds = widget.snapshot.beds
        .where((b) =>
            b.bed.bedCode != bs.bed.bedCode &&
            (b.visualStatus == 'AVAILABLE' || b.visualStatus == 'INSPECTION_PENDING'))
        .map((b) => b.bed.bedCode)
        .toList();
    if (altBeds.isNotEmpty && !altBeds.contains(_reallocateTo)) {
      _reallocateTo = altBeds.first;
    }

    return Padding(
      padding: EdgeInsets.only(
        bottom: MediaQuery.of(context).viewInsets.bottom + 20,
        left: 16,
        right: 16,
        top: 16,
      ),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                  color: color,
                  child: Text(
                    bs.bed.bedCode,
                    style: const TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w800,
                      color: ThuyilPalette.white,
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '${bs.bed.cabinCode == 'C1' ? 'Cabin 1' : 'Cabin 2'} • ${bs.bed.level} BUNK ${bs.bed.bunkNumber}',
                        style: const TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                          color: ThuyilPalette.goldSoft,
                          letterSpacing: 1.0,
                        ),
                      ),
                      Text(
                        '${ThuyilPalette.statusLabel(bs.visualStatus)} • ₹${bs.bed.baseTariff.toStringAsFixed(0)}/night',
                        style: const TextStyle(fontSize: 11, color: ThuyilPalette.white80),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  onPressed: () => Navigator.of(context).pop(),
                  icon: const Icon(Icons.close, color: ThuyilPalette.white65),
                ),
              ],
            ),
            const Divider(height: 22),

            if (guest != null && booking != null) ...[
              Container(
                padding: const EdgeInsets.all(12),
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
                          guest.fullName,
                          style: const TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.w700,
                            color: ThuyilPalette.white,
                          ),
                        ),
                        Text(
                          booking.bookingCode,
                          style: const TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            color: ThuyilPalette.gold,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(
                      '${guest.gender} • ${guest.mobile} • ${booking.source}',
                      style: const TextStyle(fontSize: 11, color: ThuyilPalette.white80),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Stay: ${booking.checkInDate} → ${booking.checkOutDate} (${booking.nights}N)',
                      style: const TextStyle(fontSize: 11, color: ThuyilPalette.white65),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Status: ${booking.status} • Paid ₹${booking.paidAmount.toStringAsFixed(0)} • Balance Due ₹${booking.balanceAmount.toStringAsFixed(0)}',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        color: booking.balanceAmount > 0
                            ? ThuyilPalette.goldLight
                            : ThuyilPalette.bedAvailable,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),

              if (!isHousekeeping) ...[
                if (booking.status != 'Checked-in' && booking.status != 'Checked-out')
                  ElevatedButton.icon(
                    onPressed: _submitting
                        ? null
                        : () => _runBedAction(
                              {'action': 'CHECKIN', 'bookingId': booking.id},
                              'Checked in ${guest.fullName}',
                            ),
                    icon: const Icon(Icons.login, size: 16),
                    label: const Text('PHYSICAL CHECK-IN NOW'),
                  ),

                if (booking.status == 'Checked-in') ...[
                  Row(
                    children: [
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          initialValue: _paymentMode,
                          decoration: const InputDecoration(labelText: 'Settle Mode'),
                          items: const ['Cash', 'UPI', 'Bank Transfer', 'OTA Prepaid']
                              .map((m) => DropdownMenuItem(value: m, child: Text(m)))
                              .toList(),
                          onChanged: (v) => setState(() => _paymentMode = v ?? 'UPI'),
                        ),
                      ),
                      const SizedBox(width: 8),
                      ElevatedButton(
                        onPressed: _submitting
                            ? null
                            : () => _runBedAction(
                                  {
                                    'action': 'CHECKOUT',
                                    'bookingId': booking.id,
                                    'settleBalanceMode': _paymentMode,
                                  },
                                  'Checked out ${bs.bed.bedCode} & created GST Invoice',
                                ),
                        child: const Text('CHECKOUT'),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                ],

                // Reallocate (3D Arc Transfer)
                if (altBeds.isNotEmpty) ...[
                  Row(
                    children: [
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          initialValue: _reallocateTo.isEmpty ? altBeds.first : _reallocateTo,
                          decoration: const InputDecoration(labelText: 'Move to Bed'),
                          items: altBeds
                              .map((c) => DropdownMenuItem(value: c, child: Text(c)))
                              .toList(),
                          onChanged: (v) => setState(() => _reallocateTo = v ?? ''),
                        ),
                      ),
                      const SizedBox(width: 8),
                      OutlinedButton(
                        onPressed: _submitting
                            ? null
                            : () => _runBedAction(
                                  {
                                    'action': 'REALLOCATE',
                                    'bookingId': booking.id,
                                    'fromBedCode': bs.bed.bedCode,
                                    'toBedCode': _reallocateTo,
                                    'reason': _reallocateReason,
                                  },
                                  'Reallocated ${bs.bed.bedCode} → $_reallocateTo (3D Arc)',
                                ),
                        child: const Text('REALLOCATE'),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                ],

                // Extend Stay
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: _submitting || _extendUntil.isEmpty
                            ? null
                            : () => _runBedAction(
                                  {
                                    'action': 'EXTEND_STAY',
                                    'bookingId': booking.id,
                                    'requestedEndDate': _extendUntil,
                                    'approveImmediately': true,
                                  },
                                  'Extended stay to $_extendUntil',
                                ),
                        icon: const Icon(Icons.date_range, size: 15),
                        label: Text('EXTEND TO $_extendUntil'),
                      ),
                    ),
                    const SizedBox(width: 8),
                    OutlinedButton.icon(
                      onPressed: _submitting
                          ? null
                          : () async {
                              final purpose =
                                  booking.status == 'Checked-in' ? 'CHECKOUT' : 'CHECKIN';
                              final res = await widget.api.postJson(
                                '/api/qr-passes',
                                {
                                  'action': 'GENERATE',
                                  'bookingId': booking.id,
                                  'purpose': purpose,
                                },
                                successToast: 'Generated 1-time $purpose QR pass',
                              );
                              if (res != null && context.mounted) Navigator.of(context).pop();
                            },
                      icon: const Icon(Icons.qr_code_2, size: 15),
                      label: const Text('1-TIME QR'),
                    ),
                  ],
                ),
              ],
            ] else if (bs.visualStatus == 'AVAILABLE' && !isHousekeeping) ...[
              ElevatedButton.icon(
                onPressed: () {
                  Navigator.of(context).pop();
                  widget.onOpenBookingStudio?.call();
                },
                icon: const Icon(Icons.add_box_outlined, size: 16),
                label: Text('ALLOCATE / BOOK ${bs.bed.bedCode}'),
              ),
            ],

            // Housekeeping turnover advance
            if (bs.housekeepingTask != null) ...[
              const SizedBox(height: 10),
              ElevatedButton.icon(
                onPressed: _submitting
                    ? null
                    : () {
                        final cur = bs.housekeepingTask!.status;
                        final next = cur == 'CLEANING_PENDING'
                            ? 'CLEANING_IN_PROGRESS'
                            : cur == 'CLEANING_IN_PROGRESS'
                                ? 'INSPECTION_PENDING'
                                : 'CLEAN_READY';
                        _runBedAction(
                          {
                            'action': 'HOUSEKEEPING_ADVANCE',
                            'taskId': bs.housekeepingTask!.id,
                            'nextStatus': next,
                          },
                          'Updated ${bs.bed.bedCode} housekeeping → $next',
                        );
                      },
                icon: const Icon(Icons.cleaning_services, size: 16),
                label: Text('ADVANCE HOUSEKEEPING (${bs.housekeepingTask!.status})'),
              ),
            ],

            // Maintenance Block / Resolve
            const SizedBox(height: 12),
            if (bs.maintenanceRecord != null && bs.maintenanceRecord!.status != 'RESOLVED') ...[
              if (!isHousekeeping)
                ElevatedButton.icon(
                  onPressed: _submitting
                      ? null
                      : () => _runBedAction(
                            {
                              'action': 'RESOLVE_MAINTENANCE',
                              'ticketId': bs.maintenanceRecord!.id,
                            },
                            'Resolved ${bs.maintenanceRecord!.ticketCode} (${bs.bed.bedCode})',
                          ),
                  icon: const Icon(Icons.build_circle_outlined, size: 16),
                  label: Text('RELEASE MAINTENANCE (${bs.maintenanceRecord!.ticketCode})'),
                ),
            ] else ...[
              ExpansionTile(
                title: const Text(
                  'BLOCK BED FOR MAINTENANCE',
                  style: TextStyle(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 1.1,
                    color: ThuyilPalette.goldSoft,
                  ),
                ),
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          initialValue: _maintCategory,
                          decoration: const InputDecoration(labelText: 'Category'),
                          items: const [
                            'Bed damage',
                            'Mattress',
                            'Electrical',
                            'AC/Fan',
                            'Plumbing',
                            'Locks',
                          ]
                              .map((c) => DropdownMenuItem(value: c, child: Text(c)))
                              .toList(),
                          onChanged: (v) =>
                              setState(() => _maintCategory = v ?? 'Electrical'),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          initialValue: _maintSeverity,
                          decoration: const InputDecoration(labelText: 'Severity'),
                          items: const ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
                              .map((s) => DropdownMenuItem(value: s, child: Text(s)))
                              .toList(),
                          onChanged: (v) =>
                              setState(() => _maintSeverity = v ?? 'MEDIUM'),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: _maintDesc,
                    decoration: const InputDecoration(labelText: 'Issue Description'),
                  ),
                  const SizedBox(height: 8),
                  ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: ThuyilPalette.bedMaintenance,
                      foregroundColor: ThuyilPalette.white,
                    ),
                    onPressed: _submitting
                        ? null
                        : () => _runBedAction(
                              {
                                'action': 'BLOCK_MAINTENANCE',
                                'bedCode': bs.bed.bedCode,
                                'category': _maintCategory,
                                'severity': _maintSeverity,
                                'description': _maintDesc.text.trim(),
                                'blocksBed': true,
                              },
                              'Blocked ${bs.bed.bedCode} for maintenance',
                            ),
                    child: const Text('CONFIRM MAINTENANCE BLOCK'),
                  ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}
