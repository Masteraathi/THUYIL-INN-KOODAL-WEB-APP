import 'package:material_ui/material_ui.dart';

/// Strict 60 / 30 / 10 Color Architecture for Thuyil Inn Koodal:
/// - 60% Dark Teal (#06201F, #0A2B29, #061A19, #0E3734)
/// - 30% Heritage Gold (#C9A45C, #DFC07C, #E5C785)
/// - 10% Crisp White (#FFFFFF)
/// Exception: The Interactive 3D/2.5D Dormitory Floorplan canvas renders on
/// a pure #FFFFFF white background to showcase Peps/Wakefit bunk statuses.
class ThuyilPalette {
  const ThuyilPalette._();

  // 60% Dark Teal
  static const Color tealDeep = Color(0xFF06201F);
  static const Color tealSurface = Color(0xFF0A2B29);
  static const Color tealPanel = Color(0xFF061A19);
  static const Color tealElevated = Color(0xFF0E3734);
  static const Color tealHairline = Color(0xFF14423F);

  // 30% Gold
  static const Color gold = Color(0xFFC9A45C);
  static const Color goldLight = Color(0xFFDFC07C);
  static const Color goldSoft = Color(0xFFE5C785);
  static const Color goldMuted = Color(0xFF9F8145);

  // 10% Crisp White
  static const Color white = Color(0xFFFFFFFF);
  static const Color white80 = Color(0xCCFFFFFF);
  static const Color white65 = Color(0xA6FFFFFF);
  static const Color white45 = Color(0x73FFFFFF);
  static const Color white15 = Color(0x26FFFFFF);

  // Spatial Floorplan Bunk Status Colors (Strictly inside #FFFFFF 3D/2.5D stage)
  static const Color bedAvailable = Color(0xFF10B981);
  static const Color bedReserved = Color(0xFFF59E0B);
  static const Color bedMale = Color(0xFF3B82F6);
  static const Color bedFemale = Color(0xFFEC4899);
  static const Color bedCleaning = Color(0xFF06B6D4);
  static const Color bedInspection = Color(0xFF8B5CF6);
  static const Color bedMaintenance = Color(0xFFEF4444);

  static Color statusColor(String visualStatus) {
    switch (visualStatus) {
      case 'AVAILABLE':
        return bedAvailable;
      case 'RESERVED':
        return bedReserved;
      case 'OCCUPIED_MALE':
        return bedMale;
      case 'OCCUPIED_FEMALE':
        return bedFemale;
      case 'CLEANING_PENDING':
      case 'CLEANING_IN_PROGRESS':
        return bedCleaning;
      case 'INSPECTION_PENDING':
        return bedInspection;
      case 'MAINTENANCE_BLOCKED':
        return bedMaintenance;
      default:
        return gold;
    }
  }

  static String statusLabel(String visualStatus) {
    switch (visualStatus) {
      case 'AVAILABLE':
        return 'Available';
      case 'RESERVED':
        return 'Reserved';
      case 'OCCUPIED_MALE':
        return 'Occupied (Male)';
      case 'OCCUPIED_FEMALE':
        return 'Occupied (Female)';
      case 'CLEANING_PENDING':
        return 'Cleaning Pending';
      case 'CLEANING_IN_PROGRESS':
        return 'Cleaning';
      case 'INSPECTION_PENDING':
        return 'Inspection Pending';
      case 'MAINTENANCE_BLOCKED':
        return 'Maintenance';
      default:
        return visualStatus;
    }
  }
}

ThemeData buildThuyilTheme() {
  return ThemeData(
    useMaterial3: true,
    brightness: Brightness.dark,
    scaffoldBackgroundColor: ThuyilPalette.tealDeep,
    canvasColor: ThuyilPalette.tealSurface,
    colorScheme: const ColorScheme.dark(
      primary: ThuyilPalette.gold,
      onPrimary: ThuyilPalette.tealDeep,
      secondary: ThuyilPalette.goldLight,
      onSecondary: ThuyilPalette.tealDeep,
      surface: ThuyilPalette.tealSurface,
      onSurface: ThuyilPalette.white,
      error: ThuyilPalette.bedMaintenance,
      onError: ThuyilPalette.white,
    ),
    appBarTheme: const AppBarTheme(
      backgroundColor: ThuyilPalette.tealPanel,
      foregroundColor: ThuyilPalette.white,
      elevation: 0,
      centerTitle: false,
      surfaceTintColor: Colors.transparent,
    ),
    cardTheme: const CardThemeData(
      color: ThuyilPalette.tealSurface,
      elevation: 0,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.zero,
        side: BorderSide(color: ThuyilPalette.tealHairline, width: 1),
      ),
    ),
    inputDecorationTheme: const InputDecorationTheme(
      filled: true,
      fillColor: ThuyilPalette.tealPanel,
      labelStyle: TextStyle(color: ThuyilPalette.goldSoft, fontSize: 12),
      hintStyle: TextStyle(color: ThuyilPalette.white45, fontSize: 12),
      contentPadding: EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.zero,
        borderSide: BorderSide(color: ThuyilPalette.tealHairline),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.zero,
        borderSide: BorderSide(color: ThuyilPalette.tealHairline),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.zero,
        borderSide: BorderSide(color: ThuyilPalette.gold, width: 1.5),
      ),
    ),
    elevatedButtonTheme: ElevatedButtonThemeData(
      style: ElevatedButton.styleFrom(
        backgroundColor: ThuyilPalette.gold,
        foregroundColor: ThuyilPalette.tealDeep,
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.zero),
        textStyle: const TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w700,
          letterSpacing: 1.4,
        ),
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: ThuyilPalette.goldLight,
        side: const BorderSide(color: ThuyilPalette.gold),
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.zero),
        textStyle: const TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w600,
          letterSpacing: 1.3,
        ),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      ),
    ),
    dividerTheme: const DividerThemeData(
      color: ThuyilPalette.tealHairline,
      thickness: 1,
    ),
  );
}
