import 'package:material_ui/material_ui.dart';
import '../theme/thuyil_theme.dart';

class ThuyilSectionHeader extends StatelessWidget {
  final String chapter;
  final String title;
  final String? subtitle;
  final Widget? trailing;

  const ThuyilSectionHeader({
    super.key,
    required this.chapter,
    required this.title,
    this.subtitle,
    this.trailing,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.only(bottom: 12),
      margin: const EdgeInsets.only(bottom: 14),
      decoration: const BoxDecoration(
        border: Border(bottom: BorderSide(color: ThuyilPalette.tealHairline)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  chapter.toUpperCase(),
                  style: const TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 1.8,
                    color: ThuyilPalette.gold,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  title,
                  style: const TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w400,
                    letterSpacing: 0.4,
                    color: ThuyilPalette.white,
                  ),
                ),
                if (subtitle != null) ...[
                  const SizedBox(height: 3),
                  Text(
                    subtitle!,
                    style: const TextStyle(fontSize: 11.5, color: ThuyilPalette.white65),
                  ),
                ],
              ],
            ),
          ),
          ?trailing,
        ],
      ),
    );
  }
}

class ThuyilKpiCard extends StatelessWidget {
  final String label;
  final String value;
  final String? footnote;
  final Color accent;

  const ThuyilKpiCard({
    super.key,
    required this.label,
    required this.value,
    this.footnote,
    this.accent = ThuyilPalette.gold,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: ThuyilPalette.tealSurface,
        border: Border.all(color: ThuyilPalette.tealHairline),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Row(
            children: [
              Container(width: 6, height: 6, color: accent),
              const SizedBox(width: 6),
              Expanded(
                child: Text(
                  label.toUpperCase(),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 9.5,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 1.1,
                    color: ThuyilPalette.white65,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text(
            value,
            style: const TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.w600,
              color: ThuyilPalette.white,
            ),
          ),
          if (footnote != null) ...[
            const SizedBox(height: 2),
            Text(
              footnote!,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 10, color: ThuyilPalette.goldSoft),
            ),
          ],
        ],
      ),
    );
  }
}

class ThuyilBadge extends StatelessWidget {
  final String text;
  final Color color;

  const ThuyilBadge(this.text, {super.key, this.color = ThuyilPalette.gold});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.14),
        border: Border.all(color: color.withValues(alpha: 0.6)),
      ),
      child: Text(
        text.toUpperCase(),
        style: TextStyle(
          fontSize: 9,
          fontWeight: FontWeight.w700,
          letterSpacing: 0.8,
          color: color == ThuyilPalette.gold ? ThuyilPalette.goldLight : color,
        ),
      ),
    );
  }
}

void showLegalDocumentSheet(BuildContext context, String kind) {
  String title;
  List<String> clauses;
  switch (kind) {
    case 'PRIVACY':
      title = 'Privacy Policy — Thuyil Inn Koodal';
      clauses = const [
        '1. Mandatory Guest Verification: Under Tamil Nadu Police compliance regulations for hostels and dormitories in Madurai, all guests furnish a valid Government Photo ID (Aadhaar, Passport, Voter ID, or Driving License) at check-in.',
        '2. AES-256-GCM Encryption at Rest: Identification numbers are masked in reception/housekeeping interfaces and encrypted server-side in PostgreSQL with full decryption restricted strictly to authorized Admin/Reception audit events.',
        '3. Data Retention & Purge: Guest stay records and statutory police registers are preserved strictly for regulatory compliance and accounting audits without third-party marketing sale.',
      ];
      break;
    case 'TERMS':
      title = 'Terms & Conditions — Thuyil Inn Koodal';
      clauses = const [
        '1. Check-In & Check-Out Schedule: Standard dormitory check-in begins at 13:00 IST and check-out is at 11:00 IST. One-time QR passes expire immediately upon scan confirmation.',
        '2. Bed Allocation & Transfers: Bunk assignments (Cabin 1 & Cabin 2) are locked exclusively in PostgreSQL during booking. Any stay extension or bed reallocation must be logged by desk staff.',
        '3. House Discipline: Quiet hours apply inside sleeper cabins from 22:30 to 07:00 IST. Smoking, alcohol, and unregistered visitors inside dorm wings are prohibited.',
      ];
      break;
    default:
      title = 'Refund & Cancellation Policy — Thuyil Inn Koodal';
      clauses = const [
        '1. Free Cancellation Window: Direct bookings cancelled at least 48 hours prior to check-in date qualify for 100% refund minus gateway charges.',
        '2. Credit Notes & GST Adjustments: Every post-invoice refund issues an immutable Credit Note (CN-YYYY-XXXX) paired with a Refund Voucher (REF-YYYY-XXXX) tracking Cash, UPI, or Bank Transfer payout.',
        '3. OTA Prepaid Bookings: Bookings prepaid via MakeMyTrip or Goibibo settle through OTA credit channels; on-property adjustments cover only add-ons or damages.',
      ];
      break;
  }

  showModalBottomSheet(
    context: context,
    backgroundColor: ThuyilPalette.tealPanel,
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.zero,
      side: BorderSide(color: ThuyilPalette.gold),
    ),
    builder: (ctx) => Padding(
      padding: const EdgeInsets.all(20),
      child: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              title,
              style: const TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w600,
                color: ThuyilPalette.goldLight,
              ),
            ),
            const Divider(height: 20),
            for (final c in clauses) ...[
              Text(
                c,
                style: const TextStyle(
                  fontSize: 12.5,
                  height: 1.5,
                  color: ThuyilPalette.white80,
                ),
              ),
              const SizedBox(height: 12),
            ],
            const SizedBox(height: 8),
            SizedBox(
              width: double.infinity,
              child: OutlinedButton(
                onPressed: () => Navigator.of(ctx).pop(),
                child: const Text('CLOSE POLICY'),
              ),
            ),
          ],
        ),
      ),
    ),
  );
}
