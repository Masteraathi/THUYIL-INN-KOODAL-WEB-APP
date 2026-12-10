import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import '../models/hostel_models.dart';
import '../services/api_client.dart';
import '../theme/thuyil_theme.dart';
import '../widgets/ui_kit.dart';

/// Studios 09–18: Payments, Receipts, Tax Invoices & Credit Notes, Reconciliation,
/// Housekeeping Kanban, Maintenance, Notifications, Reports, Admin Vault & Police Register.
class FinanceAndComplianceStudiosView extends StatefulWidget {
  final String chapterKey;
  final ThuyilApiClient api;
  final HostelSnapshot snapshot;

  const FinanceAndComplianceStudiosView({
    super.key,
    required this.chapterKey,
    required this.api,
    required this.snapshot,
  });

  @override
  State<FinanceAndComplianceStudiosView> createState() =>
      _FinanceAndComplianceStudiosViewState();
}

class _FinanceAndComplianceStudiosViewState
    extends State<FinanceAndComplianceStudiosView> {
  // Payment capture form state
  String _payBookingId = '';
  final TextEditingController _payAmtCtrl = TextEditingController(text: '699');
  String _payType = 'BALANCE';
  String _payMode = 'UPI';

  // Expense form state
  final TextEditingController _expDescCtrl = TextEditingController(text: 'Laundry detergent refill');
  final TextEditingController _expAmtCtrl = TextEditingController(text: '350');
  String _expMode = 'Cash';

  // Maintenance create form state
  String _maintBedCode = 'C1-U1';
  String _maintCat = 'Electrical';
  String _maintSev = 'MEDIUM';
  final TextEditingController _maintDescCtrl = TextEditingController();

  // Police report generation state
  String _policeRange = 'WEEKLY';
  final TextEditingController _policeStartCtrl = TextEditingController(text: '2026-04-06');
  final TextEditingController _policeEndCtrl = TextEditingController(text: '2026-04-12');

  // Admin-Only Vault state
  bool _adminVerified = false;
  final TextEditingController _adminEmailCtrl =
      TextEditingController(text: 'admin091183@thuyilinnkoodal.in');
  final TextEditingController _adminPassCtrl = TextEditingController();
  final TextEditingController _newStaffName = TextEditingController();
  final TextEditingController _newStaffEmail = TextEditingController();
  final TextEditingController _newStaffPhone = TextEditingController();
  final TextEditingController _newStaffPass = TextEditingController();
  String _newStaffRole = 'RECEPTION';

  @override
  void initState() {
    super.initState();
    _syncDefaults();
  }

  @override
  void didUpdateWidget(covariant FinanceAndComplianceStudiosView oldWidget) {
    super.didUpdateWidget(oldWidget);
    _syncDefaults();
  }

  void _syncDefaults() {
    if (_payBookingId.isEmpty && widget.snapshot.bookings.isNotEmpty) {
      _payBookingId = widget.snapshot.bookings.first.id;
    }
    if (widget.api.session != null && _adminEmailCtrl.text.isEmpty) {
      _adminEmailCtrl.text = widget.api.session!.email;
    }
  }

  @override
  void dispose() {
    _payAmtCtrl.dispose();
    _expDescCtrl.dispose();
    _expAmtCtrl.dispose();
    _maintDescCtrl.dispose();
    _policeStartCtrl.dispose();
    _policeEndCtrl.dispose();
    _adminEmailCtrl.dispose();
    _adminPassCtrl.dispose();
    _newStaffName.dispose();
    _newStaffEmail.dispose();
    _newStaffPhone.dispose();
    _newStaffPass.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    switch (widget.chapterKey) {
      case 'payments':
        return _buildPayments();
      case 'receipts':
        return _buildReceipts();
      case 'invoices':
        return _buildInvoices();
      case 'reconciliation':
        return _buildReconciliation();
      case 'housekeeping':
        return _buildHousekeeping();
      case 'maintenance':
        return _buildMaintenance();
      case 'notifications':
        return _buildNotifications();
      case 'reports':
        return _buildReports();
      case 'staff_rbac':
        return _buildAdminVaultAndRbac();
      case 'police':
        return _buildPoliceRegister();
      default:
        return _buildPayments();
    }
  }

  Widget _buildPayments() {
    final propSum = widget.snapshot.payments
        .where((p) => p.collectionBucket == 'PROPERTY_COLLECTION' && p.status == 'CAPTURED')
        .fold<double>(0, (s, p) => s + p.amount);
    final otaSum = widget.snapshot.payments
        .where((p) => p.collectionBucket == 'OTA_SETTLEMENT' && p.status == 'CAPTURED')
        .fold<double>(0, (s, p) => s + p.amount);
    final bookings = widget.snapshot.bookings;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const ThuyilSectionHeader(
          chapter: '09 • PAYMENT ENGINE',
          title: 'Property vs OTA Settlement Ledger',
        ),
        Row(
          children: [
            Expanded(
              child: ThuyilKpiCard(
                label: 'Property Collections',
                value: '₹${propSum.toStringAsFixed(0)}',
                footnote: 'Cash / UPI / Bank',
                accent: ThuyilPalette.bedAvailable,
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: ThuyilKpiCard(
                label: 'OTA Settlements',
                value: '₹${otaSum.toStringAsFixed(0)}',
                footnote: 'MMT / Goibibo',
                accent: ThuyilPalette.gold,
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        if (bookings.isNotEmpty)
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: ThuyilPalette.tealSurface,
              border: Border.all(color: ThuyilPalette.gold),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                DropdownButtonFormField<String>(
                  initialValue: bookings.any((b) => b.id == _payBookingId)
                      ? _payBookingId
                      : bookings.first.id,
                  decoration: const InputDecoration(labelText: 'Booking'),
                  items: bookings
                      .map((b) => DropdownMenuItem(
                            value: b.id,
                            child: Text('${b.bookingCode} • Due ₹${b.balanceAmount.toStringAsFixed(0)}'),
                          ))
                      .toList(),
                  onChanged: (v) => setState(() => _payBookingId = v ?? ''),
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _payAmtCtrl,
                        keyboardType: TextInputType.number,
                        decoration: const InputDecoration(labelText: 'Amount (₹)'),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        initialValue: _payMode,
                        decoration: const InputDecoration(labelText: 'Mode'),
                        items: const [
                          'UPI',
                          'Cash',
                          'Bank Transfer',
                          'Payment Gateway',
                          'OTA Prepaid',
                          'OTA Pay-at-Property',
                        ]
                            .map((m) => DropdownMenuItem(value: m, child: Text(m)))
                            .toList(),
                        onChanged: (v) => setState(() => _payMode = v ?? 'UPI'),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        initialValue: _payType,
                        decoration: const InputDecoration(labelText: 'Type'),
                        items: const ['ADVANCE', 'BALANCE', 'EXTENSION', 'SUPPLEMENTARY']
                            .map((t) => DropdownMenuItem(value: t, child: Text(t)))
                            .toList(),
                        onChanged: (v) => setState(() => _payType = v ?? 'BALANCE'),
                      ),
                    ),
                    const SizedBox(width: 8),
                    ElevatedButton(
                      onPressed: () {
                        final amt = double.tryParse(_payAmtCtrl.text.trim()) ?? 0;
                        if (amt <= 0 || _payBookingId.isEmpty) return;
                        widget.api.postJson(
                          '/api/payments',
                          {
                            'action': 'RECORD_PAYMENT',
                            'bookingId': _payBookingId,
                            'amount': amt,
                            'paymentType': _payType,
                            'paymentMode': _payMode,
                          },
                          successToast: 'Recorded ₹${amt.toStringAsFixed(0)} ($_payMode)',
                        );
                      },
                      child: const Text('CAPTURE'),
                    ),
                  ],
                ),
              ],
            ),
          ),
        const SizedBox(height: 12),
        for (final p in widget.snapshot.payments)
          Container(
            margin: const EdgeInsets.only(bottom: 8),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: ThuyilPalette.tealPanel,
              border: Border.all(color: ThuyilPalette.tealHairline),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '${p.bookingCode} • ${p.paymentType} (${p.paymentMode})',
                      style: const TextStyle(
                          fontSize: 12, fontWeight: FontWeight.w700, color: ThuyilPalette.white),
                    ),
                    Text(
                      '${p.collectionBucket} • ${p.receivedBy}',
                      style: const TextStyle(fontSize: 10.5, color: ThuyilPalette.white65),
                    ),
                  ],
                ),
                Text(
                  '₹${p.amount.toStringAsFixed(0)}',
                  style: const TextStyle(
                      fontSize: 14, fontWeight: FontWeight.w800, color: ThuyilPalette.goldLight),
                ),
              ],
            ),
          ),
      ],
    );
  }

  Widget _buildReceipts() {
    final isAdmin = widget.api.session?.roleName == 'OWNER_ADMIN';
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const ThuyilSectionHeader(
          chapter: '10 • ADVANCE & PAYMENT RECEIPTS',
          title: 'Auto-Numbered ADV / PAY Receipts',
        ),
        for (final r in widget.snapshot.receipts)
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
                      r.receiptNumber,
                      style: const TextStyle(
                          fontSize: 13.5, fontWeight: FontWeight.w800, color: ThuyilPalette.goldLight),
                    ),
                    ThuyilBadge(
                      r.status,
                      color: r.status == 'ISSUED'
                          ? ThuyilPalette.bedAvailable
                          : ThuyilPalette.bedMaintenance,
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  '${r.guestName} • ${r.bookingCode} • ₹${r.amount.toStringAsFixed(0)} (${r.paymentMode})',
                  style: const TextStyle(fontSize: 12, color: ThuyilPalette.white80),
                ),
                if (isAdmin && r.status == 'ISSUED') ...[
                  const SizedBox(height: 8),
                  OutlinedButton(
                    onPressed: () => widget.api.postJson(
                      '/api/payments',
                      {
                        'action': 'VOID_RECEIPT',
                        'receiptId': r.id,
                        'reason': 'Admin desk voided from Mobile App',
                      },
                      successToast: 'Voided receipt ${r.receiptNumber}',
                    ),
                    child: const Text('VOID RECEIPT (ADMIN)'),
                  ),
                ],
              ],
            ),
          ),
      ],
    );
  }

  Widget _buildInvoices() {
    final isAdmin = widget.api.session?.roleName == 'OWNER_ADMIN';
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const ThuyilSectionHeader(
          chapter: '11 • GST INVOICES & CREDIT NOTES',
          title: 'Immutable Tax Invoices & CN / REF',
          subtitle: 'GSTIN verified immutable billing records; refunds issue paired CN & REF',
        ),
        for (final inv in widget.snapshot.invoices)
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
                      inv.invoiceNumber,
                      style: const TextStyle(
                          fontSize: 13.5, fontWeight: FontWeight.w800, color: ThuyilPalette.goldLight),
                    ),
                    ThuyilBadge('${inv.status} • IMMUTABLE'),
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  '${inv.guestName} (${inv.bookingCode})',
                  style: const TextStyle(fontSize: 12.5, color: ThuyilPalette.white),
                ),
                Text(
                  'Sub ₹${inv.subTotal.toStringAsFixed(0)} + CGST ₹${inv.cgstAmount.toStringAsFixed(0)} + SGST ₹${inv.sgstAmount.toStringAsFixed(0)} = Grand Total ₹${inv.grandTotal.toStringAsFixed(0)}',
                  style: const TextStyle(fontSize: 11, color: ThuyilPalette.goldSoft),
                ),
                if (isAdmin && inv.status == 'ISSUED') ...[
                  const SizedBox(height: 8),
                  OutlinedButton(
                    onPressed: () => widget.api.postJson(
                      '/api/payments',
                      {
                        'action': 'ISSUE_CREDIT_NOTE',
                        'invoiceId': inv.id,
                        'amount': (inv.grandTotal * 0.25).roundToDouble(),
                        'reason': 'Partial refund / tariff adjustment',
                        'refundMode': 'UPI',
                      },
                      successToast: 'Issued Credit Note & Refund on ${inv.invoiceNumber}',
                    ),
                    child: const Text('ISSUE CREDIT NOTE & REFUND'),
                  ),
                ],
              ],
            ),
          ),
        if (widget.snapshot.creditNotes.isNotEmpty) ...[
          const SizedBox(height: 8),
          const Text(
            'CREDIT NOTES & REFUNDS',
            style: TextStyle(
                fontSize: 10, fontWeight: FontWeight.w700, letterSpacing: 1.3, color: ThuyilPalette.gold),
          ),
          const SizedBox(height: 6),
          for (final cn in widget.snapshot.creditNotes)
            Padding(
              padding: const EdgeInsets.only(bottom: 4),
              child: Text(
                '• ${cn.creditNoteNumber} (${cn.invoiceNumber}): ₹${cn.amount.toStringAsFixed(0)} — ${cn.reason}',
                style: const TextStyle(fontSize: 11.5, color: ThuyilPalette.white80),
              ),
            ),
        ],
      ],
    );
  }

  Widget _buildReconciliation() {
    final r = widget.snapshot.reconciliation;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const ThuyilSectionHeader(
          chapter: '12 • ACCOUNTS & RECONCILIATION',
          title: 'Daily Shift Cash Register',
        ),
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          crossAxisSpacing: 8,
          mainAxisSpacing: 8,
          childAspectRatio: 1.85,
          children: [
            ThuyilKpiCard(
              label: 'Opening Cash',
              value: '₹${r.openingCash.toStringAsFixed(0)}',
              accent: ThuyilPalette.gold,
            ),
            ThuyilKpiCard(
              label: 'Cash + UPI Inflow',
              value: '₹${(r.cashInflow + r.upiInflow).toStringAsFixed(0)}',
              footnote: 'Cash ₹${r.cashInflow.toStringAsFixed(0)} • UPI ₹${r.upiInflow.toStringAsFixed(0)}',
              accent: ThuyilPalette.bedAvailable,
            ),
            ThuyilKpiCard(
              label: 'Expenses & Refunds',
              value: '₹${(r.expensesCash + r.refundsCash).toStringAsFixed(0)}',
              accent: ThuyilPalette.bedMaintenance,
            ),
            ThuyilKpiCard(
              label: 'Expected Closing',
              value: '₹${r.expectedClosingCash.toStringAsFixed(0)}',
              footnote: 'Diff ₹${r.discrepancy.toStringAsFixed(0)}',
              accent: ThuyilPalette.goldLight,
            ),
          ],
        ),
        const SizedBox(height: 12),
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
                'LOG PETTY EXPENSE',
                style: TextStyle(
                    fontSize: 10, fontWeight: FontWeight.w700, letterSpacing: 1.3, color: ThuyilPalette.gold),
              ),
              const SizedBox(height: 8),
              TextField(
                controller: _expDescCtrl,
                decoration: const InputDecoration(labelText: 'Expense Description'),
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _expAmtCtrl,
                      keyboardType: TextInputType.number,
                      decoration: const InputDecoration(labelText: 'Amount (₹)'),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: DropdownButtonFormField<String>(
                      initialValue: _expMode,
                      decoration: const InputDecoration(labelText: 'Mode'),
                      items: const ['Cash', 'UPI', 'Bank Transfer']
                          .map((m) => DropdownMenuItem(value: m, child: Text(m)))
                          .toList(),
                      onChanged: (v) => setState(() => _expMode = v ?? 'Cash'),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              ElevatedButton(
                onPressed: () {
                  final amt = double.tryParse(_expAmtCtrl.text.trim()) ?? 0;
                  if (amt <= 0 || _expDescCtrl.text.trim().isEmpty) return;
                  widget.api.postJson(
                    '/api/payments',
                    {
                      'action': 'ADD_EXPENSE',
                      'category': 'Hostel Supplies',
                      'description': _expDescCtrl.text.trim(),
                      'amount': amt,
                      'paymentMode': _expMode,
                    },
                    successToast: 'Recorded expense ₹${amt.toStringAsFixed(0)}',
                  );
                },
                child: const Text('RECORD EXPENSE'),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildHousekeeping() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const ThuyilSectionHeader(
          chapter: '13 • HOUSEKEEPING KANBAN',
          title: 'Bed Turnover & Cleanliness Verification',
        ),
        for (final t in widget.snapshot.housekeepingTasks)
          Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: ThuyilPalette.tealSurface,
              border: Border.all(color: ThuyilPalette.tealHairline),
            ),
            child: Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(10),
                  color: ThuyilPalette.statusColor(
                    t.status == 'CLEAN_READY' ? 'AVAILABLE' : t.status,
                  ),
                  child: Text(
                    t.bedCode,
                    style: const TextStyle(
                        fontSize: 12, fontWeight: FontWeight.w800, color: ThuyilPalette.white),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '${t.taskType} • ${t.status}',
                        style: const TextStyle(
                            fontSize: 12, fontWeight: FontWeight.w700, color: ThuyilPalette.white),
                      ),
                      Text(
                        'Assigned: ${t.assignedTo ?? 'Unassigned'}',
                        style: const TextStyle(fontSize: 11, color: ThuyilPalette.white65),
                      ),
                    ],
                  ),
                ),
                if (t.status != 'CLEAN_READY')
                  OutlinedButton(
                    onPressed: () {
                      final next = t.status == 'CLEANING_PENDING'
                          ? 'CLEANING_IN_PROGRESS'
                          : t.status == 'CLEANING_IN_PROGRESS'
                              ? 'INSPECTION_PENDING'
                              : 'CLEAN_READY';
                      widget.api.postJson(
                        '/api/beds/actions',
                        {
                          'action': 'HOUSEKEEPING_ADVANCE',
                          'taskId': t.id,
                          'nextStatus': next,
                        },
                        successToast: 'Advanced ${t.bedCode} → $next',
                      );
                    },
                    child: const Text('ADVANCE'),
                  ),
              ],
            ),
          ),
      ],
    );
  }

  Widget _buildMaintenance() {
    final isHk = widget.api.session?.roleName == 'HOUSEKEEPING';
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const ThuyilSectionHeader(
          chapter: '14 • MAINTENANCE BLOCKS',
          title: 'Issue Tickets & 3D Bunk Lockout',
        ),
        Container(
          padding: const EdgeInsets.all(14),
          margin: const EdgeInsets.only(bottom: 12),
          decoration: BoxDecoration(
            color: ThuyilPalette.tealSurface,
            border: Border.all(color: ThuyilPalette.gold),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Expanded(
                    child: DropdownButtonFormField<String>(
                      initialValue: _maintBedCode,
                      decoration: const InputDecoration(labelText: 'Bunk'),
                      items: widget.snapshot.beds
                          .map((b) => DropdownMenuItem(
                              value: b.bed.bedCode, child: Text(b.bed.bedCode)))
                          .toList(),
                      onChanged: (v) => setState(() => _maintBedCode = v ?? 'C1-U1'),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: DropdownButtonFormField<String>(
                      initialValue: _maintCat,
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
                      onChanged: (v) => setState(() => _maintCat = v ?? 'Electrical'),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  SizedBox(
                    width: 110,
                    child: DropdownButtonFormField<String>(
                      initialValue: _maintSev,
                      decoration: const InputDecoration(labelText: 'Severity'),
                      items: const ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
                          .map((s) => DropdownMenuItem(value: s, child: Text(s)))
                          .toList(),
                      onChanged: (v) => setState(() => _maintSev = v ?? 'MEDIUM'),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: TextField(
                      controller: _maintDescCtrl,
                      decoration: const InputDecoration(labelText: 'Issue Description'),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: ThuyilPalette.bedMaintenance,
                  foregroundColor: ThuyilPalette.white,
                ),
                onPressed: () {
                  if (_maintDescCtrl.text.trim().length < 2) return;
                  widget.api.postJson(
                    '/api/beds/actions',
                    {
                      'action': 'BLOCK_MAINTENANCE',
                      'bedCode': _maintBedCode,
                      'category': _maintCat,
                      'severity': _maintSev,
                      'description': _maintDescCtrl.text.trim(),
                      'blocksBed': true,
                    },
                    successToast: 'Blocked $_maintBedCode for maintenance',
                  );
                },
                child: const Text('LOG & BLOCK BUNK IN 3D'),
              ),
            ],
          ),
        ),
        for (final m in widget.snapshot.maintenanceRecords)
          Container(
            margin: const EdgeInsets.only(bottom: 8),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: ThuyilPalette.tealPanel,
              border: Border.all(color: ThuyilPalette.tealHairline),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '${m.ticketCode} • ${m.bedCode} (${m.category} / ${m.severity})',
                        style: const TextStyle(
                            fontSize: 12, fontWeight: FontWeight.w700, color: ThuyilPalette.white),
                      ),
                      Text(m.description,
                          style: const TextStyle(fontSize: 11, color: ThuyilPalette.white65)),
                    ],
                  ),
                ),
                if (m.status != 'RESOLVED' && !isHk)
                  OutlinedButton(
                    onPressed: () => widget.api.postJson(
                      '/api/beds/actions',
                      {'action': 'RESOLVE_MAINTENANCE', 'ticketId': m.id},
                      successToast: 'Released ${m.bedCode}',
                    ),
                    child: const Text('RELEASE'),
                  )
                else
                  ThuyilBadge(m.status),
              ],
            ),
          ),
      ],
    );
  }

  Widget _buildNotifications() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const ThuyilSectionHeader(
          chapter: '15 • DISPATCH CENTER',
          title: 'WhatsApp, SMS & Alert Logs',
        ),
        for (final n in widget.snapshot.notifications)
          Container(
            margin: const EdgeInsets.only(bottom: 8),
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
                    ThuyilBadge('${n.channel} • ${n.status}'),
                    Text(n.recipient,
                        style: const TextStyle(fontSize: 10.5, color: ThuyilPalette.goldSoft)),
                  ],
                ),
                const SizedBox(height: 6),
                Text(n.subject,
                    style: const TextStyle(
                        fontSize: 12.5, fontWeight: FontWeight.w700, color: ThuyilPalette.white)),
                const SizedBox(height: 3),
                Text(n.messageBody,
                    style: const TextStyle(fontSize: 11, color: ThuyilPalette.white80)),
              ],
            ),
          ),
      ],
    );
  }

  Widget _buildReports() {
    final totalRevenue = widget.snapshot.payments
        .where((p) => p.status == 'CAPTURED')
        .fold<double>(0, (s, p) => s + p.amount);
    final gstSum = widget.snapshot.invoices
        .fold<double>(0, (s, i) => s + i.cgstAmount + i.sgstAmount + i.igstAmount);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const ThuyilSectionHeader(
          chapter: '16 • ANALYTICS & CSV EXPORTS',
          title: 'Operational & Financial Intelligence',
        ),
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          crossAxisSpacing: 8,
          mainAxisSpacing: 8,
          childAspectRatio: 1.8,
          children: [
            ThuyilKpiCard(
              label: '12 Operational',
              value: '${widget.snapshot.bookings.length} Stays',
              footnote: '${widget.snapshot.guests.length} Registered Guests',
            ),
            ThuyilKpiCard(
              label: '10 Financial',
              value: '₹${totalRevenue.toStringAsFixed(0)}',
              footnote: 'GST Accrued: ₹${gstSum.toStringAsFixed(0)}',
            ),
          ],
        ),
        const SizedBox(height: 12),
        ElevatedButton.icon(
          onPressed: () {
            final csvLines = [
              'BookingCode,Guest,Source,CheckIn,CheckOut,Total,Balance,Status',
              ...widget.snapshot.bookings.map((b) =>
                  '${b.bookingCode},"${b.primaryGuestName}",${b.source},${b.checkInDate},${b.checkOutDate},${b.totalAmount},${b.balanceAmount},${b.status}'),
            ].join('\n');
            Clipboard.setData(ClipboardData(text: csvLines));
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(content: Text('Copied live CSV ledger to clipboard')),
            );
          },
          icon: const Icon(Icons.copy, size: 15),
          label: const Text('COPY BOOKINGS CSV LEDGER'),
        ),
      ],
    );
  }

  Widget _buildAdminVaultAndRbac() {
    if (widget.api.session?.roleName != 'OWNER_ADMIN') {
      return const Padding(
        padding: EdgeInsets.all(24),
        child: Text(
          'RESTRICTED: Admin Credentials Vault is restricted strictly to OWNER_ADMIN.',
          style: TextStyle(color: ThuyilPalette.bedMaintenance, fontWeight: FontWeight.w700),
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const ThuyilSectionHeader(
          chapter: '17 • ADMIN ONLY VAULT & RBAC',
          title: 'Staff Credentials & Permission Matrix',
          subtitle: 'Protected by Owner/Admin double-verification',
        ),

        if (!_adminVerified)
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: ThuyilPalette.tealSurface,
              border: Border.all(color: ThuyilPalette.gold),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text(
                  'UNLOCK ADMIN CREDENTIAL VAULT',
                  style: TextStyle(
                      fontSize: 10.5, fontWeight: FontWeight.w800, color: ThuyilPalette.goldLight),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: _adminEmailCtrl,
                  decoration: const InputDecoration(labelText: 'Admin Email'),
                ),
                const SizedBox(height: 8),
                TextField(
                  controller: _adminPassCtrl,
                  obscureText: true,
                  decoration: const InputDecoration(labelText: 'Admin Passcode'),
                ),
                const SizedBox(height: 10),
                ElevatedButton(
                  onPressed: () async {
                    final res = await widget.api.postJson(
                      '/api/staff/users',
                      {
                        'action': 'VERIFY_ADMIN',
                        'adminEmail': _adminEmailCtrl.text.trim(),
                        'adminPasscode': _adminPassCtrl.text.trim(),
                      },
                      autoRefresh: false,
                      successToast: 'Admin Vault Unlocked',
                    );
                    if (res != null && mounted) {
                      setState(() => _adminVerified = true);
                    }
                  },
                  child: const Text('VERIFY OWNER CREDENTIALS'),
                ),
              ],
            ),
          )
        else ...[
          for (final u in widget.snapshot.staffUsers)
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
                        Text('${u.fullName} (${u.staffCode})',
                            style: const TextStyle(
                                fontSize: 12.5,
                                fontWeight: FontWeight.w700,
                                color: ThuyilPalette.white)),
                        Text('${u.email} • ${u.roleName}',
                            style: const TextStyle(fontSize: 11, color: ThuyilPalette.goldSoft)),
                      ],
                    ),
                  ),
                  Switch(
                    value: u.isActive,
                    onChanged: (val) => widget.api.postJson(
                      '/api/staff/users',
                      {
                        'action': 'UPDATE_USER',
                        'adminEmail': _adminEmailCtrl.text.trim(),
                        'adminPasscode': _adminPassCtrl.text.trim(),
                        'userId': u.id,
                        'fullName': u.fullName,
                        'email': u.email,
                        'phone': u.phone,
                        'roleName': u.roleName,
                        'isActive': val,
                      },
                      successToast: 'Updated ${u.fullName} (${val ? 'Active' : 'Suspended'})',
                    ),
                  ),
                ],
              ),
            ),

          const SizedBox(height: 10),
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: ThuyilPalette.tealPanel,
              border: Border.all(color: ThuyilPalette.goldMuted),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text('CREATE NEW STAFF ACCOUNT',
                    style: TextStyle(
                        fontSize: 10, fontWeight: FontWeight.w700, color: ThuyilPalette.gold)),
                const SizedBox(height: 8),
                TextField(controller: _newStaffName, decoration: const InputDecoration(labelText: 'Full Name')),
                const SizedBox(height: 6),
                TextField(controller: _newStaffEmail, decoration: const InputDecoration(labelText: 'Email')),
                const SizedBox(height: 6),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _newStaffPhone,
                        decoration: const InputDecoration(labelText: 'Phone'),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        initialValue: _newStaffRole,
                        decoration: const InputDecoration(labelText: 'Role'),
                        items: const ['RECEPTION', 'HOUSEKEEPING', 'OWNER_ADMIN']
                            .map((r) => DropdownMenuItem(value: r, child: Text(r)))
                            .toList(),
                        onChanged: (v) => setState(() => _newStaffRole = v ?? 'RECEPTION'),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                TextField(
                  controller: _newStaffPass,
                  obscureText: true,
                  decoration: const InputDecoration(labelText: 'Initial Passcode'),
                ),
                const SizedBox(height: 8),
                ElevatedButton(
                  onPressed: () => widget.api.postJson(
                    '/api/staff/users',
                    {
                      'action': 'CREATE_USER',
                      'adminEmail': _adminEmailCtrl.text.trim(),
                      'adminPasscode': _adminPassCtrl.text.trim(),
                      'fullName': _newStaffName.text.trim(),
                      'email': _newStaffEmail.text.trim(),
                      'phone': _newStaffPhone.text.trim(),
                      'roleName': _newStaffRole,
                      'passcode': _newStaffPass.text.trim(),
                    },
                    successToast: 'Created staff account ${_newStaffName.text.trim()}',
                  ),
                  child: const Text('CREATE ACCOUNT IN POSTGRESQL'),
                ),
              ],
            ),
          ),
        ],

        const SizedBox(height: 16),
        const Text(
          'IMMUTABLE AUDIT TRAIL (LATEST)',
          style: TextStyle(
              fontSize: 10, fontWeight: FontWeight.w700, letterSpacing: 1.3, color: ThuyilPalette.gold),
        ),
        const SizedBox(height: 8),
        for (final log in widget.snapshot.auditLogs.take(8))
          Padding(
            padding: const EdgeInsets.only(bottom: 5),
            child: Text(
              '• [${log.actorRole}] ${log.actorName}: ${log.action} on ${log.entityType} (${log.entityId})',
              style: const TextStyle(fontSize: 11, color: ThuyilPalette.white80),
            ),
          ),
      ],
    );
  }

  Widget _buildPoliceRegister() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const ThuyilSectionHeader(
          chapter: '18 • POLICE GUEST REGISTRATION',
          title: 'Statutory Madurai Register (Versioned)',
          subtitle: 'Date-overlap query: actual_checkin < (End+1) AND (actual_checkout > Start OR NULL)',
        ),
        Container(
          padding: const EdgeInsets.all(14),
          margin: const EdgeInsets.only(bottom: 12),
          decoration: BoxDecoration(
            color: ThuyilPalette.tealSurface,
            border: Border.all(color: ThuyilPalette.gold),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              DropdownButtonFormField<String>(
                initialValue: _policeRange,
                decoration: const InputDecoration(labelText: 'Register Range Type'),
                items: const ['DAILY', 'WEEKLY', '15_DAY', 'MONTHLY', 'CUSTOM']
                    .map((r) => DropdownMenuItem(value: r, child: Text(r)))
                    .toList(),
                onChanged: (v) => setState(() => _policeRange = v ?? 'WEEKLY'),
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _policeStartCtrl,
                      decoration: const InputDecoration(labelText: 'Start Date'),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: TextField(
                      controller: _policeEndCtrl,
                      decoration: const InputDecoration(labelText: 'End Date'),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              ElevatedButton(
                onPressed: () => widget.api.postJson(
                  '/api/police-reports',
                  {
                    'rangeType': _policeRange,
                    'startDate': _policeStartCtrl.text.trim(),
                    'endDate': _policeEndCtrl.text.trim(),
                  },
                  successToast: 'Generated versioned Police Register ($_policeRange)',
                ),
                child: const Text('GENERATE STATUTORY POLICE REGISTER'),
              ),
            ],
          ),
        ),
        for (final pr in widget.snapshot.policeReports)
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
                      '${pr.reportCode} (v${pr.versionNumber})',
                      style: const TextStyle(
                          fontSize: 13, fontWeight: FontWeight.w800, color: ThuyilPalette.goldLight),
                    ),
                    ThuyilBadge(pr.status),
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  '${pr.rangeType}: ${pr.startDate} → ${pr.endDate} • ${pr.totalGuests} Guests',
                  style: const TextStyle(fontSize: 11.5, color: ThuyilPalette.white80),
                ),
                const SizedBox(height: 6),
                for (final e in pr.entries.take(5))
                  Text(
                    '${e.serialNumber}. ${e.guestFullName} (${e.cabinBedLabel}) • ${e.idType} ${e.idNumberMasked}',
                    style: const TextStyle(fontSize: 10.5, color: ThuyilPalette.white65),
                  ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  children: [
                    if (pr.status != 'SUBMITTED')
                      OutlinedButton(
                        onPressed: () => widget.api.postJson(
                          '/api/police-reports',
                          {
                            'action': 'UPDATE_STATUS',
                            'reportId': pr.id,
                            'status': 'SUBMITTED',
                          },
                          successToast: 'Marked ${pr.reportCode} as SUBMITTED',
                        ),
                        child: const Text('MARK SUBMITTED'),
                      ),
                    OutlinedButton(
                      onPressed: () {
                        final txt = pr.entries
                            .map((e) =>
                                '${e.serialNumber},${e.guestFullName},${e.idType},${e.idNumberMasked},${e.cabinBedLabel},${e.mobile},${e.actualCheckin},${e.actualCheckout ?? "IN_HOUSE"}')
                            .join('\n');
                        Clipboard.setData(ClipboardData(text: txt));
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(content: Text('Copied Police Register CSV')),
                        );
                      },
                      child: const Text('COPY REGISTER CSV'),
                    ),
                  ],
                ),
              ],
            ),
          ),
      ],
    );
  }
}
