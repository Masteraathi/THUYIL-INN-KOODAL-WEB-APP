import 'dart:math' as math;
import 'package:material_ui/material_ui.dart';
import '../models/hostel_models.dart';
import '../theme/thuyil_theme.dart';

/// Interactive 3D Isometric Cutaway & 2D Matrix Dormitory Bed Map.
///
/// Architectural exception preserved verbatim from specification:
/// Renders the 3D/2.5D Dormitory Floorplan canvas on a PURE WHITE (#FFFFFF)
/// studio stage so every Peps/Wakefit bunk bed and semantic status reads sharply.
class SpatialDormitoryMap extends StatefulWidget {
  final HostelSnapshot snapshot;
  final String selectedDate;
  final ValueChanged<String> onDateChange;
  final ValueChanged<BedSnapshot> onBedTap;
  final bool compact;

  const SpatialDormitoryMap({
    super.key,
    required this.snapshot,
    required this.selectedDate,
    required this.onDateChange,
    required this.onBedTap,
    this.compact = false,
  });

  @override
  State<SpatialDormitoryMap> createState() => _SpatialDormitoryMapState();
}

class _SpatialDormitoryMapState extends State<SpatialDormitoryMap>
    with TickerProviderStateMixin {
  String _cameraFocus = 'OVERVIEW'; // OVERVIEW | C1 | C2
  String _statusFilter = 'ALL'; // ALL | AVAILABLE | OCCUPIED | IN_SERVICE
  bool _matrixMode = false;
  String? _selectedBedCode;

  double _yaw = 0.62;
  double _pitch = 0.48;
  double _zoom = 1.0;
  double _panX = 0.0;
  final double _panY = 0.0;

  late final AnimationController _pulseController;
  late final AnimationController _camAnimController;
  Animation<double>? _animPanX;
  Animation<double>? _animYaw;
  Animation<double>? _animZoom;

  @override
  void initState() {
    super.initState();
    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2400),
    )..repeat();
    _camAnimController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 450),
    )..addListener(() {
        setState(() {
          if (_animPanX != null) _panX = _animPanX!.value;
          if (_animYaw != null) _yaw = _animYaw!.value;
          if (_animZoom != null) _zoom = _animZoom!.value;
        });
      });
  }

  @override
  void dispose() {
    _pulseController.dispose();
    _camAnimController.dispose();
    super.dispose();
  }

  void _flyToCamera(String focus) {
    setState(() => _cameraFocus = focus);
    double targetPanX = 0.0;
    double targetYaw = 0.62;
    double targetZoom = 1.0;

    if (focus == 'C1') {
      targetPanX = 115.0;
      targetYaw = 0.42;
      targetZoom = 1.32;
    } else if (focus == 'C2') {
      targetPanX = -115.0;
      targetYaw = 0.82;
      targetZoom = 1.32;
    }

    _animPanX = Tween<double>(begin: _panX, end: targetPanX).animate(
      CurvedAnimation(parent: _camAnimController, curve: Curves.easeOutCubic),
    );
    _animYaw = Tween<double>(begin: _yaw, end: targetYaw).animate(
      CurvedAnimation(parent: _camAnimController, curve: Curves.easeOutCubic),
    );
    _animZoom = Tween<double>(begin: _zoom, end: targetZoom).animate(
      CurvedAnimation(parent: _camAnimController, curve: Curves.easeOutCubic),
    );
    _camAnimController.forward(from: 0);
  }

  bool _matchesFilter(BedSnapshot bs) {
    switch (_statusFilter) {
      case 'AVAILABLE':
        return bs.visualStatus == 'AVAILABLE';
      case 'OCCUPIED':
        return bs.visualStatus == 'OCCUPIED_MALE' ||
            bs.visualStatus == 'OCCUPIED_FEMALE' ||
            bs.visualStatus == 'RESERVED';
      case 'IN_SERVICE':
        return bs.visualStatus == 'CLEANING_PENDING' ||
            bs.visualStatus == 'CLEANING_IN_PROGRESS' ||
            bs.visualStatus == 'INSPECTION_PENDING' ||
            bs.visualStatus == 'MAINTENANCE_BLOCKED';
      default:
        return true;
    }
  }

  Future<void> _pickCustomDate() async {
    final initial = DateTime.tryParse(widget.selectedDate) ?? DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: initial,
      firstDate: DateTime(2025, 1, 1),
      lastDate: DateTime(2028, 12, 31),
    );
    if (picked != null) {
      final iso =
          '${picked.year.toString().padLeft(4, '0')}-${picked.month.toString().padLeft(2, '0')}-${picked.day.toString().padLeft(2, '0')}';
      widget.onDateChange(iso);
    }
  }

  String _shiftIsoDate(String baseIso, int days) {
    final dt = DateTime.tryParse(baseIso) ?? DateTime.now();
    final shifted = dt.add(Duration(days: days));
    return '${shifted.year.toString().padLeft(4, '0')}-${shifted.month.toString().padLeft(2, '0')}-${shifted.day.toString().padLeft(2, '0')}';
  }

  @override
  Widget build(BuildContext context) {
    final canvasHeight = widget.compact ? 310.0 : 410.0;
    final filteredBeds = widget.snapshot.beds;

    return Container(
      decoration: BoxDecoration(
        color: ThuyilPalette.tealSurface,
        border: Border.all(color: ThuyilPalette.tealHairline),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Top Control Strip: Camera + View Toggle + Status Filter
          Container(
            color: ThuyilPalette.tealPanel,
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    _camButton('OVERVIEW', 'Overview'),
                    _camButton('C1', 'Cabin 1'),
                    _camButton('C2', 'Cabin 2'),
                    const SizedBox(width: 6),
                    InkWell(
                      onTap: () => setState(() => _matrixMode = !_matrixMode),
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                        decoration: BoxDecoration(
                          border: Border.all(color: ThuyilPalette.gold),
                          color: _matrixMode
                              ? ThuyilPalette.gold
                              : ThuyilPalette.tealElevated,
                        ),
                        child: Text(
                          _matrixMode ? '3D CUTAWAY' : '2D MATRIX',
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 1.2,
                            color: _matrixMode
                                ? ThuyilPalette.tealDeep
                                : ThuyilPalette.goldLight,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      _filterChip('ALL', 'All 16'),
                      _filterChip('AVAILABLE', 'Available', ThuyilPalette.bedAvailable),
                      _filterChip('OCCUPIED', 'Occupied / Res', ThuyilPalette.bedMale),
                      _filterChip('IN_SERVICE', 'In Service', ThuyilPalette.bedCleaning),
                    ],
                  ),
                ),
              ],
            ),
          ),

          // Main 3D / 2D Dormitory Stage (Pure #FFFFFF White per design invariant)
          if (!_matrixMode)
            Container(
              height: canvasHeight,
              color: ThuyilPalette.white,
              child: LayoutBuilder(
                builder: (context, constraints) {
                  final stageSize = Size(constraints.maxWidth, constraints.maxHeight);
                  final proj = _IsometricStageProjector(
                    size: stageSize,
                    yaw: _yaw,
                    pitch: _pitch,
                    zoom: _zoom,
                    panX: _panX,
                    panY: _panY,
                  );

                  return Stack(
                    children: [
                      GestureDetector(
                        onPanUpdate: (details) {
                          setState(() {
                            _yaw = (_yaw + details.delta.dx * 0.008).clamp(-1.3, 2.2);
                            _pitch =
                                (_pitch + details.delta.dy * 0.006).clamp(0.18, 1.05);
                          });
                        },
                        onTapUp: (details) {
                          final hit = _hitTestBed(proj, filteredBeds, details.localPosition);
                          if (hit != null) {
                            setState(() => _selectedBedCode = hit.bed.bedCode);
                            widget.onBedTap(hit);
                          }
                        },
                        child: AnimatedBuilder(
                          animation: _pulseController,
                          builder: (_, _) {
                            return CustomPaint(
                              size: stageSize,
                              painter: _DormitoryCutawayPainter(
                                snapshot: widget.snapshot,
                                projector: proj,
                                pulse: _pulseController.value,
                                statusFilter: _statusFilter,
                                selectedBedCode: _selectedBedCode,
                              ),
                            );
                          },
                        ),
                      ),
                      // Subtle Architectural Tag Overlay on Pure White Stage
                      Positioned(
                        top: 8,
                        left: 10,
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.92),
                            border: Border.all(color: const Color(0xFFDCE5E3)),
                          ),
                          child: Text(
                            'SPATIAL 3D CUTAWAY  •  DRAG TO ORBIT  •  TAP BUNK',
                            style: TextStyle(
                              fontSize: 9,
                              fontWeight: FontWeight.w700,
                              letterSpacing: 1.1,
                              color: ThuyilPalette.tealDeep,
                            ),
                          ),
                        ),
                      ),
                      // Zoom +/- Controls on Pure White Stage
                      Positioned(
                        bottom: 10,
                        right: 10,
                        child: Row(
                          children: [
                            _zoomBtn(Icons.remove, () {
                              setState(() => _zoom = (_zoom - 0.14).clamp(0.7, 1.8));
                            }),
                            const SizedBox(width: 4),
                            _zoomBtn(Icons.add, () {
                              setState(() => _zoom = (_zoom + 0.14).clamp(0.7, 1.8));
                            }),
                          ],
                        ),
                      ),
                    ],
                  );
                },
              ),
            )
          else
            _build2DMatrixView(filteredBeds),

          // Legend Bar
          Container(
            color: ThuyilPalette.tealPanel,
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            child: Wrap(
              spacing: 10,
              runSpacing: 6,
              children: const [
                _LegendDot('Available', ThuyilPalette.bedAvailable),
                _LegendDot('Reserved', ThuyilPalette.bedReserved),
                _LegendDot('Male', ThuyilPalette.bedMale),
                _LegendDot('Female', ThuyilPalette.bedFemale),
                _LegendDot('Cleaning', ThuyilPalette.bedCleaning),
                _LegendDot('Inspect', ThuyilPalette.bedInspection),
                _LegendDot('Maint.', ThuyilPalette.bedMaintenance),
              ],
            ),
          ),

          // Date Timeline Scrubber
          Container(
            decoration: const BoxDecoration(
              color: ThuyilPalette.tealDeep,
              border: Border(top: BorderSide(color: ThuyilPalette.tealHairline)),
            ),
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            child: Row(
              children: [
                const Icon(Icons.calendar_month, size: 15, color: ThuyilPalette.gold),
                const SizedBox(width: 8),
                Text(
                  'TIMELINE: ${widget.selectedDate}',
                  style: const TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 1.1,
                    color: ThuyilPalette.goldSoft,
                  ),
                ),
                const Spacer(),
                _datePill('TODAY', widget.snapshot.targetDate),
                const SizedBox(width: 4),
                _datePill('+1D', _shiftIsoDate(widget.snapshot.targetDate, 1)),
                const SizedBox(width: 4),
                _datePill('+2D', _shiftIsoDate(widget.snapshot.targetDate, 2)),
                const SizedBox(width: 4),
                _datePill('+7D', _shiftIsoDate(widget.snapshot.targetDate, 7)),
                const SizedBox(width: 6),
                InkWell(
                  onTap: _pickCustomDate,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
                    decoration: BoxDecoration(
                      border: Border.all(color: ThuyilPalette.goldMuted),
                    ),
                    child: const Icon(Icons.edit_calendar,
                        size: 13, color: ThuyilPalette.goldLight),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _camButton(String key, String label) {
    final active = _cameraFocus == key;
    return InkWell(
      onTap: () => _flyToCamera(key),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        decoration: BoxDecoration(
          color: active ? ThuyilPalette.gold : ThuyilPalette.tealSurface,
          border: Border.all(
            color: active ? ThuyilPalette.gold : ThuyilPalette.tealHairline,
          ),
        ),
        child: Text(
          label.toUpperCase(),
          style: TextStyle(
            fontSize: 10,
            fontWeight: FontWeight.w700,
            letterSpacing: 1.1,
            color: active ? ThuyilPalette.tealDeep : ThuyilPalette.white80,
          ),
        ),
      ),
    );
  }

  Widget _filterChip(String key, String label, [Color? dot]) {
    final active = _statusFilter == key;
    return Padding(
      padding: const EdgeInsets.only(right: 6),
      child: InkWell(
        onTap: () => setState(() => _statusFilter = key),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
          decoration: BoxDecoration(
            color: active ? ThuyilPalette.tealElevated : Colors.transparent,
            border: Border.all(
              color: active ? ThuyilPalette.gold : ThuyilPalette.tealHairline,
            ),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (dot != null) ...[
                Container(width: 7, height: 7, color: dot),
                const SizedBox(width: 5),
              ],
              Text(
                label.toUpperCase(),
                style: TextStyle(
                  fontSize: 9.5,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 1.0,
                  color: active ? ThuyilPalette.goldSoft : ThuyilPalette.white65,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _datePill(String label, String isoDate) {
    final active = widget.selectedDate == isoDate;
    return InkWell(
      onTap: () => widget.onDateChange(isoDate),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
        decoration: BoxDecoration(
          color: active ? ThuyilPalette.gold : ThuyilPalette.tealSurface,
          border: Border.all(
            color: active ? ThuyilPalette.gold : ThuyilPalette.tealHairline,
          ),
        ),
        child: Text(
          label,
          style: TextStyle(
            fontSize: 9.5,
            fontWeight: FontWeight.w700,
            color: active ? ThuyilPalette.tealDeep : ThuyilPalette.white80,
          ),
        ),
      ),
    );
  }

  Widget _zoomBtn(IconData icon, VoidCallback onTap) {
    return InkWell(
      onTap: onTap,
      child: Container(
        width: 28,
        height: 28,
        decoration: BoxDecoration(
          color: ThuyilPalette.tealDeep,
          border: Border.all(color: ThuyilPalette.gold),
        ),
        child: Icon(icon, size: 15, color: ThuyilPalette.goldLight),
      ),
    );
  }

  Widget _build2DMatrixView(List<BedSnapshot> beds) {
    final c1 = beds.where((b) => b.bed.cabinCode == 'C1').toList();
    final c2 = beds.where((b) => b.bed.cabinCode == 'C2').toList();

    return Container(
      color: ThuyilPalette.white,
      padding: const EdgeInsets.all(12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _matrixCabinSection('CABIN 1 • MIXED HERITAGE DORM (8 BUNKS)', c1),
          const SizedBox(height: 12),
          _matrixCabinSection('CABIN 2 • QUIET LOFT WING (8 BUNKS)', c2),
        ],
      ),
    );
  }

  Widget _matrixCabinSection(String title, List<BedSnapshot> beds) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title,
          style: const TextStyle(
            fontSize: 10,
            fontWeight: FontWeight.w800,
            letterSpacing: 1.2,
            color: ThuyilPalette.tealDeep,
          ),
        ),
        const SizedBox(height: 6),
        GridView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          itemCount: beds.length,
          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: 4,
            mainAxisSpacing: 6,
            crossAxisSpacing: 6,
            childAspectRatio: 1.28,
          ),
          itemBuilder: (_, idx) {
            final bs = beds[idx];
            final color = ThuyilPalette.statusColor(bs.visualStatus);
            final visible = _matchesFilter(bs);
            return InkWell(
              onTap: () => widget.onBedTap(bs),
              child: Opacity(
                opacity: visible ? 1.0 : 0.25,
                child: Container(
                  padding: const EdgeInsets.all(6),
                  decoration: BoxDecoration(
                    color: color.withValues(alpha: 0.12),
                    border: Border.all(color: color, width: 1.5),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            bs.bed.bedCode,
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              color: ThuyilPalette.tealDeep,
                            ),
                          ),
                          Container(width: 7, height: 7, color: color),
                        ],
                      ),
                      Text(
                        bs.guest?.fullName.split(' ').first ??
                            ThuyilPalette.statusLabel(bs.visualStatus),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 9.5,
                          fontWeight: FontWeight.w600,
                          color: Color(0xFF1F2937),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            );
          },
        ),
      ],
    );
  }

  BedSnapshot? _hitTestBed(
    _IsometricStageProjector proj,
    List<BedSnapshot> beds,
    Offset tapPos,
  ) {
    BedSnapshot? best;
    double bestDist = 38.0;
    for (final bs in beds) {
      final center = proj.projectBedCenter(bs.bed);
      final dist = (center - tapPos).distance;
      if (dist < bestDist) {
        bestDist = dist;
        best = bs;
      }
    }
    return best;
  }
}

class _LegendDot extends StatelessWidget {
  final String label;
  final Color color;
  const _LegendDot(this.label, this.color);

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(width: 8, height: 8, color: color),
        const SizedBox(width: 4),
        Text(
          label.toUpperCase(),
          style: const TextStyle(
            fontSize: 9,
            fontWeight: FontWeight.w600,
            color: ThuyilPalette.white80,
          ),
        ),
      ],
    );
  }
}

class _Pt3 {
  final double x;
  final double y;
  final double z;
  const _Pt3(this.x, this.y, this.z);
}

class _ProjectedPt {
  final Offset offset;
  final double depth;
  const _ProjectedPt(this.offset, this.depth);
}

class _IsometricStageProjector {
  final Size size;
  final double yaw;
  final double pitch;
  final double zoom;
  final double panX;
  final double panY;

  const _IsometricStageProjector({
    required this.size,
    required this.yaw,
    required this.pitch,
    required this.zoom,
    required this.panX,
    required this.panY,
  });

  /// Canonical 3D coordinate in architectural meters for each bunk mattress.
  static _Pt3 bedWorldCenter(BedMaster bed) {
    final cabinX = bed.cabinCode == 'C1' ? -2.75 : 2.75;
    final rackIndex = (bed.bunkNumber - 1).clamp(0, 3);
    // Arrange 4 bunks in a clean 2x2 bay per cabin so labels never collide
    final colOffset = (rackIndex % 2 == 0) ? -1.05 : 1.05;
    final rowZ = (rackIndex < 2) ? -1.65 : 1.65;
    final y = bed.level == 'UPPER' ? 1.55 : 0.38;
    return _Pt3(cabinX + colOffset, y, rowZ);
  }

  _ProjectedPt project(_Pt3 p) {
    final cy = math.cos(yaw);
    final sy = math.sin(yaw);
    final cp = math.cos(pitch);
    final sp = math.sin(pitch);

    // Rotate around vertical Y axis
    final rx = p.x * cy - p.z * sy;
    final rz = p.x * sy + p.z * cy;
    // Tilt around X axis (flip +Y upward on screen)
    final ry = p.y * cp - rz * sp;
    final depth = p.y * sp + rz * cp;

    final scale = (size.width / 11.2).clamp(24.0, 52.0) * zoom;
    final sx = size.width / 2 + panX + rx * scale;
    final syScreen = size.height * 0.56 + panY - ry * scale;
    return _ProjectedPt(Offset(sx, syScreen), depth);
  }

  Offset projectBedCenter(BedMaster bed) => project(bedWorldCenter(bed)).offset;
}

class _DormitoryCutawayPainter extends CustomPainter {
  final HostelSnapshot snapshot;
  final _IsometricStageProjector projector;
  final double pulse;
  final String statusFilter;
  final String? selectedBedCode;

  const _DormitoryCutawayPainter({
    required this.snapshot,
    required this.projector,
    required this.pulse,
    required this.statusFilter,
    this.selectedBedCode,
  });

  bool _matches(String visualStatus) {
    if (statusFilter == 'AVAILABLE') return visualStatus == 'AVAILABLE';
    if (statusFilter == 'OCCUPIED') {
      return visualStatus == 'OCCUPIED_MALE' ||
          visualStatus == 'OCCUPIED_FEMALE' ||
          visualStatus == 'RESERVED';
    }
    if (statusFilter == 'IN_SERVICE') {
      return visualStatus != 'AVAILABLE' &&
          visualStatus != 'OCCUPIED_MALE' &&
          visualStatus != 'OCCUPIED_FEMALE' &&
          visualStatus != 'RESERVED';
    }
    return true;
  }

  void _drawQuad(
    Canvas canvas,
    List<_Pt3> pts,
    Color fill, {
    Color? stroke,
    double strokeWidth = 1.0,
  }) {
    final path = Path();
    final projected = pts.map(projector.project).toList();
    path.moveTo(projected.first.offset.dx, projected.first.offset.dy);
    for (int i = 1; i < projected.length; i++) {
      path.lineTo(projected[i].offset.dx, projected[i].offset.dy);
    }
    path.close();

    canvas.drawPath(path, Paint()..color = fill);
    if (stroke != null) {
      canvas.drawPath(
        path,
        Paint()
          ..color = stroke
          ..style = PaintingStyle.stroke
          ..strokeWidth = strokeWidth,
      );
    }
  }

  void _drawBox(
    Canvas canvas,
    _Pt3 center,
    double dx,
    double dy,
    double dz,
    Color topColor,
    Color sideColor,
    Color strokeColor,
  ) {
    final hx = dx / 2;
    final hy = dy / 2;
    final hz = dz / 2;
    final x0 = center.x - hx;
    final x1 = center.x + hx;
    final y0 = center.y - hy;
    final y1 = center.y + hy;
    final z0 = center.z - hz;
    final z1 = center.z + hz;

    // Front-facing side quads
    _drawQuad(
      canvas,
      [_Pt3(x0, y0, z1), _Pt3(x1, y0, z1), _Pt3(x1, y1, z1), _Pt3(x0, y1, z1)],
      sideColor,
      stroke: strokeColor,
      strokeWidth: 0.9,
    );
    _drawQuad(
      canvas,
      [_Pt3(x1, y0, z0), _Pt3(x1, y0, z1), _Pt3(x1, y1, z1), _Pt3(x1, y1, z0)],
      Color.lerp(sideColor, Colors.black, 0.08)!,
      stroke: strokeColor,
      strokeWidth: 0.9,
    );
    _drawQuad(
      canvas,
      [_Pt3(x0, y0, z0), _Pt3(x0, y0, z1), _Pt3(x0, y1, z1), _Pt3(x0, y1, z0)],
      Color.lerp(sideColor, Colors.black, 0.05)!,
      stroke: strokeColor,
      strokeWidth: 0.9,
    );
    // Top Peps / Wakefit mattress face
    _drawQuad(
      canvas,
      [_Pt3(x0, y1, z0), _Pt3(x1, y1, z0), _Pt3(x1, y1, z1), _Pt3(x0, y1, z1)],
      topColor,
      stroke: strokeColor,
      strokeWidth: 1.1,
    );
  }

  @override
  void paint(Canvas canvas, Size size) {
    // 1. Subtle architectural floor grid lines on pure #FFFFFF white backdrop
    final gridPaint = Paint()
      ..color = const Color(0xFFEBF0EE)
      ..strokeWidth = 0.8;
    for (double gx = -5.5; gx <= 5.5; gx += 1.1) {
      final a = projector.project(_Pt3(gx, 0, -3.5)).offset;
      final b = projector.project(_Pt3(gx, 0, 3.5)).offset;
      canvas.drawLine(a, b, gridPaint);
    }
    for (double gz = -3.5; gz <= 3.5; gz += 1.1) {
      final a = projector.project(_Pt3(-5.5, 0, gz)).offset;
      final b = projector.project(_Pt3(5.5, 0, gz)).offset;
      canvas.drawLine(a, b, gridPaint);
    }

    // 2. Cabin 1 & Cabin 2 Architectural Floor Slabs
    for (final cabinX in [-2.75, 2.75]) {
      _drawQuad(
        canvas,
        [
          _Pt3(cabinX - 2.3, 0, -3.1),
          _Pt3(cabinX + 2.3, 0, -3.1),
          _Pt3(cabinX + 2.3, 0, 3.1),
          _Pt3(cabinX - 2.3, 0, 3.1),
        ],
        const Color(0xFFF6F9F8),
        stroke: ThuyilPalette.gold,
        strokeWidth: 1.4,
      );
      // Rear Cutaway Partition Wall
      _drawQuad(
        canvas,
        [
          _Pt3(cabinX - 2.3, 0, -3.1),
          _Pt3(cabinX + 2.3, 0, -3.1),
          _Pt3(cabinX + 2.3, 2.25, -3.1),
          _Pt3(cabinX - 2.3, 2.25, -3.1),
        ],
        const Color(0xFFEDF3F1),
        stroke: const Color(0xFFC8D6D3),
        strokeWidth: 1.0,
      );

      final headerPos = projector.project(_Pt3(cabinX, 2.55, -3.0)).offset;
      final titleTp = TextPainter(
        text: TextSpan(
          text: cabinX < 0 ? 'CABIN 1' : 'CABIN 2',
          style: const TextStyle(
            fontSize: 10,
            fontWeight: FontWeight.w800,
            letterSpacing: 1.6,
            color: ThuyilPalette.tealDeep,
          ),
        ),
        textDirection: TextDirection.ltr,
      )..layout();
      titleTp.paint(
        canvas,
        Offset(headerPos.dx - titleTp.width / 2, headerPos.dy - titleTp.height / 2),
      );
    }

    // 3. Depth-sort all 16 beds back-to-front so overlapping bunks render naturally
    final sorted = [...snapshot.beds];
    sorted.sort((a, b) {
      final da = projector.project(_IsometricStageProjector.bedWorldCenter(a.bed)).depth;
      final db = projector.project(_IsometricStageProjector.bedWorldCenter(b.bed)).depth;
      return da.compareTo(db);
    });

    // Draw corner structural steel rails for lower bunks before upper mattresses
    final railPaint = Paint()
      ..color = const Color(0xFF0A2B29)
      ..strokeWidth = 1.6;
    for (final bs in sorted.where((e) => e.bed.level == 'LOWER')) {
      final c = _IsometricStageProjector.bedWorldCenter(bs.bed);
      for (final corner in const [
        Offset(-0.62, -0.92),
        Offset(0.62, -0.92),
        Offset(0.62, 0.92),
        Offset(-0.62, 0.92),
      ]) {
        final btm = projector.project(_Pt3(c.x + corner.dx, 0, c.z + corner.dy)).offset;
        final top = projector.project(_Pt3(c.x + corner.dx, 2.05, c.z + corner.dy)).offset;
        canvas.drawLine(btm, top, railPaint);
      }
    }

    // 4. Draw each Peps/Wakefit Mattress & Status Prop
    for (final bs in sorted) {
      final center = _IsometricStageProjector.bedWorldCenter(bs.bed);
      final baseColor = ThuyilPalette.statusColor(bs.visualStatus);
      final matched = _matches(bs.visualStatus);
      final alpha = matched ? 1.0 : 0.22;

      final pulseLift = (bs.visualStatus == 'AVAILABLE')
          ? math.sin(pulse * math.pi * 2) * 0.04
          : 0.0;
      final drawCenter = _Pt3(center.x, center.y + pulseLift, center.z);

      final topFill = Color.lerp(baseColor, Colors.white, 0.22)!.withValues(alpha: alpha);
      final sideFill = Color.lerp(baseColor, Colors.black, 0.12)!.withValues(alpha: alpha);
      final stroke = (bs.bed.bedCode == selectedBedCode)
          ? ThuyilPalette.gold
          : const Color(0xFF06201F).withValues(alpha: alpha * 0.65);

      _drawBox(canvas, drawCenter, 1.18, 0.26, 1.78, topFill, sideFill, stroke);

      // White Wakefit Orthopedic Pillow Cushion
      _drawBox(
        canvas,
        _Pt3(drawCenter.x, drawCenter.y + 0.17, drawCenter.z - 0.60),
        0.72,
        0.10,
        0.34,
        Colors.white.withValues(alpha: alpha),
        const Color(0xFFDDE4E2).withValues(alpha: alpha),
        const Color(0xFF94A3B8).withValues(alpha: alpha * 0.7),
      );

      // Status-specific visual indicator
      final screenCenter = projector.project(drawCenter).offset;
      if (bs.visualStatus == 'MAINTENANCE_BLOCKED' && matched) {
        // Caution X barrier stripes across bunk
        final warnPaint = Paint()
          ..color = ThuyilPalette.bedMaintenance
          ..strokeWidth = 2.2;
        canvas.drawLine(
          screenCenter + const Offset(-14, -8),
          screenCenter + const Offset(14, 8),
          warnPaint,
        );
        canvas.drawLine(
          screenCenter + const Offset(14, -8),
          screenCenter + const Offset(-14, 8),
          warnPaint,
        );
      } else if ((bs.visualStatus == 'CLEANING_PENDING' ||
              bs.visualStatus == 'CLEANING_IN_PROGRESS') &&
          matched) {
        final sparkR = 4.0 + math.sin(pulse * math.pi * 4).abs() * 3.0;
        canvas.drawCircle(
          screenCenter + const Offset(10, -8),
          sparkR,
          Paint()
            ..color = Colors.white.withValues(alpha: 0.85)
            ..style = PaintingStyle.stroke
            ..strokeWidth = 1.4,
        );
      }

      // Floating 3D Bed ID Pill
      final pillColor = (bs.bed.bedCode == selectedBedCode)
          ? ThuyilPalette.gold
          : ThuyilPalette.tealDeep;
      final labelOffset = screenCenter + const Offset(0, -16);
      final tp = TextPainter(
        text: TextSpan(
          text: bs.bed.bedCode,
          style: TextStyle(
            fontSize: 8.5,
            fontWeight: FontWeight.w800,
            color: (bs.bed.bedCode == selectedBedCode)
                ? ThuyilPalette.tealDeep
                : ThuyilPalette.white,
          ),
        ),
        textDirection: TextDirection.ltr,
      )..layout();

      final pillRect = Rect.fromCenter(
        center: labelOffset,
        width: tp.width + 8,
        height: tp.height + 4,
      );
      canvas.drawRect(
        pillRect,
        Paint()..color = pillColor.withValues(alpha: matched ? 0.94 : 0.35),
      );
      tp.paint(
        canvas,
        Offset(labelOffset.dx - tp.width / 2, labelOffset.dy - tp.height / 2),
      );
    }

    // 5. Animated Reallocation Bézier Transfer Arc (When guest moved between beds)
    final arc = snapshot.activeTransferArc;
    if (arc != null) {
      BedMaster? fromBed;
      BedMaster? toBed;
      for (final b in snapshot.beds) {
        if (b.bed.bedCode == arc.fromBedCode) fromBed = b.bed;
        if (b.bed.bedCode == arc.toBedCode) toBed = b.bed;
      }
      if (fromBed != null && toBed != null) {
        final p1 = projector.projectBedCenter(fromBed);
        final p2 = projector.projectBedCenter(toBed);
        final ctrl = Offset((p1.dx + p2.dx) / 2, math.min(p1.dy, p2.dy) - 65);
        final path = Path()
          ..moveTo(p1.dx, p1.dy)
          ..quadraticBezierTo(ctrl.dx, ctrl.dy, p2.dx, p2.dy);

        canvas.drawPath(
          path,
          Paint()
            ..color = ThuyilPalette.gold
            ..style = PaintingStyle.stroke
            ..strokeWidth = 2.6,
        );

        final t = pulse;
        final mt = 1 - t;
        final dot = Offset(
          mt * mt * p1.dx + 2 * mt * t * ctrl.dx + t * t * p2.dx,
          mt * mt * p1.dy + 2 * mt * t * ctrl.dy + t * t * p2.dy,
        );
        canvas.drawCircle(dot, 5.5, Paint()..color = ThuyilPalette.goldLight);
        canvas.drawCircle(dot, 2.5, Paint()..color = ThuyilPalette.tealDeep);
      }
    }
  }

  @override
  bool shouldRepaint(covariant _DormitoryCutawayPainter oldDelegate) => true;
}
