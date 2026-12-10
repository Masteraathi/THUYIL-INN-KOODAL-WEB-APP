import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:thuyil_hostel_mobile/main.dart';
import 'package:thuyil_hostel_mobile/models/hostel_models.dart';
import 'package:thuyil_hostel_mobile/services/api_client.dart';
import 'package:thuyil_hostel_mobile/widgets/spatial_dormitory_map.dart';

HostelSnapshot _sampleSnapshot() {
  return HostelSnapshot.fromJson({
    'targetDate': '2026-04-12',
    'hostel': {
      'id': 'h1',
      'code': 'THUYIL-MDU',
      'name': 'Thuyil Inn Koodal',
      'legalName': 'Thuyil Inn Koodal Hospitality LLP',
      'gstin': '33AABCT1234F1Z5',
      'pan': 'AABCT1234F',
      'address': '14, Sikkandar Chavadi',
      'city': 'Madurai',
      'district': 'Madurai',
      'state': 'Tamil Nadu',
      'pinCode': '625018',
      'phone': '+91 98421 09118',
      'email': 'admin091183@thuyilinnkoodal.in',
      'policeStationName': 'Koodal Pudur Police Station',
      'policeJurisdiction': 'Madurai City',
      'checkInTime': '13:00',
      'checkOutTime': '11:00',
    },
    'cabins': [],
    'beds': [
      {
        'bed': {
          'id': 'b1',
          'cabinId': 'c1',
          'cabinCode': 'C1',
          'bedCode': 'C1-U1',
          'bunkNumber': 1,
          'level': 'UPPER',
          'baseTariff': 699,
          'operationalState': 'READY',
        },
        'visualStatus': 'AVAILABLE',
        'transferHistory': [],
        'extensionHistory': [],
      },
      {
        'bed': {
          'id': 'b2',
          'cabinId': 'c2',
          'cabinCode': 'C2',
          'bedCode': 'C2-L1',
          'bunkNumber': 1,
          'level': 'LOWER',
          'baseTariff': 749,
          'operationalState': 'READY',
        },
        'visualStatus': 'OCCUPIED_MALE',
        'transferHistory': [],
        'extensionHistory': [],
      },
    ],
    'bookings': [],
    'guests': [],
    'allocations': [],
    'extensions': [],
    'transfers': [],
    'checkins': [],
    'payments': [],
    'receipts': [],
    'invoices': [],
    'creditNotes': [],
    'refunds': [],
    'housekeepingTasks': [],
    'maintenanceRecords': [],
    'notifications': [],
    'policeReports': [],
    'staffUsers': [],
    'permissions': [],
    'auditLogs': [],
    'expenses': [],
    'reconciliation': {
      'shiftDate': '2026-04-12',
      'staffName': 'Logesh G',
      'openingCash': 2000,
      'cashInflow': 1500,
      'upiInflow': 2400,
      'bankInflow': 0,
      'gatewayInflow': 0,
      'otaPrepaidTracked': 0,
      'otaPayAtProperty': 0,
      'refundsCash': 0,
      'expensesCash': 200,
      'expectedClosingCash': 3300,
      'actualCountedCash': 3300,
      'discrepancy': 0,
    },
    'qrPasses': [],
  });
}

void main() {
  testWidgets('Thuyil Mobile App boots to Santal Architectural Login Showcase',
      (WidgetTester tester) async {
    final mockClient = ThuyilApiClient();
    await tester.pumpWidget(ThuyilMobileApp(apiClient: mockClient));
    await tester.pump(const Duration(milliseconds: 100));

    expect(find.text('THUYIL'), findsOneWidget);
    expect(find.text('A Sanctuary Built on Spatial Clarity.'), findsOneWidget);

    await tester.scrollUntilVisible(
      find.text('Sign in with Role Credentials'),
      240,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('Sign in with Role Credentials'), findsOneWidget);
    expect(find.text('ENTER OPERATIONAL STUDIO'), findsOneWidget);
  });

  testWidgets('SpatialDormitoryMap renders 3D cutaway & switches to 2D matrix',
      (WidgetTester tester) async {
    final snap = _sampleSnapshot();
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: SingleChildScrollView(
            child: SpatialDormitoryMap(
              snapshot: snap,
              selectedDate: '2026-04-12',
              onDateChange: (_) {},
              onBedTap: (_) {},
            ),
          ),
        ),
      ),
    );
    await tester.pump(const Duration(milliseconds: 100));

    expect(
      find.text('SPATIAL 3D CUTAWAY  •  DRAG TO ORBIT  •  TAP BUNK'),
      findsOneWidget,
    );
    await tester.tap(find.text('2D MATRIX'));
    await tester.pump();
    expect(find.text('C1-U1'), findsOneWidget);
    expect(find.text('C2-L1'), findsOneWidget);
  });

  test('HostelSnapshot.fromJson parses server snapshot cleanly', () {
    final snap = _sampleSnapshot();
    expect(snap.targetDate, '2026-04-12');
    expect(snap.hostel.name, 'Thuyil Inn Koodal');
    expect(snap.beds.length, 2);
    expect(snap.beds.first.bed.bedCode, 'C1-U1');
    expect(snap.reconciliation.expectedClosingCash, 3300);
  });
}
