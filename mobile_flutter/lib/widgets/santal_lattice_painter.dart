import 'dart:math' as math;
import 'package:material_ui/material_ui.dart';
import '../theme/thuyil_theme.dart';

/// Animated Santal-inspired orthographic wireframe cube lattice & orbiting words.
class SantalLatticeWidget extends StatefulWidget {
  final double size;

  const SantalLatticeWidget({super.key, this.size = 240});

  @override
  State<SantalLatticeWidget> createState() => _SantalLatticeWidgetState();
}

class _SantalLatticeWidgetState extends State<SantalLatticeWidget>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 26),
    )..repeat();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _controller,
      builder: (_, _) {
        return SizedBox(
          width: widget.size,
          height: widget.size,
          child: CustomPaint(
            painter: _SantalLatticePainter(progress: _controller.value),
          ),
        );
      },
    );
  }
}

class _Vec3 {
  final double x;
  final double y;
  final double z;
  const _Vec3(this.x, this.y, this.z);
}

class _SantalLatticePainter extends CustomPainter {
  final double progress;
  const _SantalLatticePainter({required this.progress});

  static const _edges = <List<int>>[
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
    [0, 6], [1, 7],
  ];

  static const _cubeVerts = <_Vec3>[
    _Vec3(-1, -1, -1),
    _Vec3(1, -1, -1),
    _Vec3(1, 1, -1),
    _Vec3(-1, 1, -1),
    _Vec3(-1, -1, 1),
    _Vec3(1, -1, 1),
    _Vec3(1, 1, 1),
    _Vec3(-1, 1, 1),
  ];

  static const _orbitWords = ['CLARITY', 'CRAFT', 'REST', 'TRUST', 'MADURAI'];

  Offset _project(_Vec3 v, double yaw, double pitch, Size size, double radius) {
    final cy = math.cos(yaw);
    final sy = math.sin(yaw);
    final cp = math.cos(pitch);
    final sp = math.sin(pitch);

    final x1 = v.x * cy - v.z * sy;
    final z1 = v.x * sy + v.z * cy;
    final y2 = v.y * cp - z1 * sp;

    return Offset(size.width / 2 + x1 * radius, size.height / 2 + y2 * radius);
  }

  @override
  void paint(Canvas canvas, Size size) {
    final angle = progress * math.pi * 2;
    final yaw = angle + 0.55;
    final pitch = math.sin(angle * 2) * 0.25 + 0.58;
    final rOuter = size.width * 0.27;
    final rInner = size.width * 0.14;

    // Subtle concentric sanctuary rings
    final ringPaint = Paint()
      ..color = ThuyilPalette.gold.withValues(alpha: 0.16)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1;
    final center = Offset(size.width / 2, size.height / 2);
    canvas.drawCircle(center, size.width * 0.44, ringPaint);
    canvas.drawCircle(
      center,
      size.width * 0.34,
      ringPaint..color = ThuyilPalette.white15,
    );

    // Outer Gold Cube
    final outerPaint = Paint()
      ..color = ThuyilPalette.goldLight.withValues(alpha: 0.72)
      ..strokeWidth = 1.25
      ..style = PaintingStyle.stroke;

    final outerProj =
        _cubeVerts.map((v) => _project(v, yaw, pitch, size, rOuter)).toList();
    for (int i = 0; i < _edges.length; i++) {
      final edge = _edges[i];
      canvas.drawLine(
        outerProj[edge[0]],
        outerProj[edge[1]],
        i >= 12
            ? (Paint()
              ..color = ThuyilPalette.gold.withValues(alpha: 0.25)
              ..strokeWidth = 0.8)
            : outerPaint,
      );
    }

    // Counter-rotating Inner White Wireframe Cube
    final innerPaint = Paint()
      ..color = ThuyilPalette.white65
      ..strokeWidth = 0.9
      ..style = PaintingStyle.stroke;
    final innerProj = _cubeVerts
        .map((v) => _project(v, -yaw * 1.4, -pitch + 0.4, size, rInner))
        .toList();
    for (int i = 0; i < 12; i++) {
      final edge = _edges[i];
      canvas.drawLine(innerProj[edge[0]], innerProj[edge[1]], innerPaint);
    }

    // Vertex jewel nodes
    final dotPaint = Paint()..color = ThuyilPalette.white;
    for (final pt in outerProj) {
      canvas.drawCircle(pt, 2.2, dotPaint);
    }

    // Orbiting architectural ethos words
    for (int i = 0; i < _orbitWords.length; i++) {
      final theta = angle + (i * math.pi * 2 / _orbitWords.length);
      final wx = center.dx + math.cos(theta) * (size.width * 0.42);
      final wy = center.dy + math.sin(theta) * (size.height * 0.22);
      final tp = TextPainter(
        text: TextSpan(
          text: _orbitWords[i],
          style: TextStyle(
            color: i.isEven ? ThuyilPalette.goldSoft : ThuyilPalette.white80,
            fontSize: 8.5,
            fontWeight: FontWeight.w700,
            letterSpacing: 1.8,
          ),
        ),
        textDirection: TextDirection.ltr,
      )..layout();
      tp.paint(canvas, Offset(wx - tp.width / 2, wy - tp.height / 2));
    }
  }

  @override
  bool shouldRepaint(covariant _SantalLatticePainter oldDelegate) =>
      oldDelegate.progress != progress;
}
