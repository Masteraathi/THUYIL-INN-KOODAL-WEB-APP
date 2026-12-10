"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Html, Line, OrbitControls, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { Calendar, Eye, Layers, Sparkles } from "lucide-react";
import type { BedSnapshot, BedVisualStatus } from "@/types/hostel";
import { addDays, formatInr, todayIso } from "@/lib/dates";

export type CameraFocus = "OVERVIEW" | "CABIN_1" | "CABIN_2";
export type BedFilterMode = "ALL" | "AVAILABLE" | "OCCUPIED" | "IN_SERVICE";

export const STATUS_COLORS: Record<
  BedVisualStatus,
  { hex: string; label: string; badgeBg: string; text: string }
> = {
  AVAILABLE: {
    hex: "#10B981",
    label: "Available",
    badgeBg: "bg-[#C9A45C]/15 border-[#C9A45C] text-[#C9A45C]",
    text: "text-[#C9A45C]",
  },
  RESERVED: {
    hex: "#F59E0B",
    label: "Reserved",
    badgeBg: "bg-[#C9A45C]/25 border-[#DFC07C] text-[#FFFFFF]",
    text: "text-[#DFC07C]",
  },
  OCCUPIED_MALE: {
    hex: "#3B82F6",
    label: "Male Occupied",
    badgeBg: "bg-[#0A2B29] border-[#C9A45C]/60 text-[#FFFFFF]",
    text: "text-[#FFFFFF]",
  },
  OCCUPIED_FEMALE: {
    hex: "#EC4899",
    label: "Female Occupied",
    badgeBg: "bg-[#0A2B29] border-[#C9A45C] text-[#E5C785]",
    text: "text-[#E5C785]",
  },
  CLEANING_PENDING: {
    hex: "#06B6D4",
    label: "Cleaning Pending",
    badgeBg: "bg-[#06201F] border-[#C9A45C]/50 text-[#C9A45C]",
    text: "text-[#C9A45C]",
  },
  CLEANING_IN_PROGRESS: {
    hex: "#06B6D4",
    label: "Cleaning In Progress",
    badgeBg: "bg-[#06201F] border-[#C9A45C]/50 text-[#C9A45C]",
    text: "text-[#C9A45C]",
  },
  INSPECTION_PENDING: {
    hex: "#8B5CF6",
    label: "Inspection Pending",
    badgeBg: "bg-[#06201F] border-[#FFFFFF]/35 text-[#FFFFFF]",
    text: "text-[#FFFFFF]",
  },
  MAINTENANCE_BLOCKED: {
    hex: "#EF4444",
    label: "In Service / Blocked",
    badgeBg: "bg-[#061A19] border-[#C9A45C] text-[#C9A45C]",
    text: "text-[#C9A45C]",
  },
};

export function matchesBedFilter(status: BedVisualStatus, filter: BedFilterMode): boolean {
  if (filter === "ALL") return true;
  if (filter === "AVAILABLE") return status === "AVAILABLE";
  if (filter === "OCCUPIED") return status === "OCCUPIED_MALE" || status === "OCCUPIED_FEMALE";
  if (filter === "IN_SERVICE") {
    return (
      status === "CLEANING_PENDING" ||
      status === "CLEANING_IN_PROGRESS" ||
      status === "INSPECTION_PENDING" ||
      status === "MAINTENANCE_BLOCKED"
    );
  }
  return true;
}

const CAMERA_PRESETS: Record<
  CameraFocus,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  OVERVIEW: { pos: [0, 10.6, 13.0], target: [0, 0.75, 0] },
  CABIN_1: { pos: [-4.5, 6.1, 7.6], target: [-4.5, 0.95, 0] },
  CABIN_2: { pos: [4.5, 6.1, 7.6], target: [4.5, 0.95, 0] },
};

function CameraRig({
  focus,
  selectedBed,
  controlsRef,
}: {
  focus: CameraFocus;
  selectedBed?: BedSnapshot;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  controlsRef: React.RefObject<any>;
}) {
  const { camera } = useThree();
  const isAnimating = useRef(false);
  const desiredPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.OVERVIEW.pos));
  const desiredTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS.OVERVIEW.target));

  useEffect(() => {
    const preset = CAMERA_PRESETS[focus];
    desiredPos.current.set(...preset.pos);
    desiredTarget.current.set(...preset.target);
    isAnimating.current = true;
  }, [focus]);

  useEffect(() => {
    if (!selectedBed) return;
    const { posX, posY, posZ } = selectedBed.bed;
    desiredTarget.current.set(posX, posY + 0.15, posZ);
    desiredPos.current.set(posX + (posX < 0 ? 2.6 : -2.6), posY + 3.4, posZ + 5.2);
    isAnimating.current = true;
  }, [selectedBed]);

  useFrame((_, delta) => {
    if (!isAnimating.current) return;
    // Ultra-smooth damped glide between beds & cabins
    const step = 1 - Math.exp(-3.8 * delta);
    camera.position.lerp(desiredPos.current, step);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(desiredTarget.current, step);
      controlsRef.current.update();
    }
    if (
      camera.position.distanceTo(desiredPos.current) < 0.03 &&
      (!controlsRef.current || controlsRef.current.target.distanceTo(desiredTarget.current) < 0.03)
    ) {
      isAnimating.current = false;
    }
  });

  return null;
}

function CleaningParticles({ color }: { color: string }) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const particles = useMemo(
    () => [
      [-0.6, 0.28, -0.22],
      [0.0, 0.38, 0.24],
      [0.58, 0.3, -0.18],
      [-0.28, 0.46, 0.14],
      [0.32, 0.48, 0.04],
      [-0.1, 0.34, -0.26],
    ],
    []
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.rotation.y = t * 0.85;
      groupRef.current.children.forEach((child, i) => {
        child.position.y = 0.26 + Math.sin(t * 2.8 + i * 1.3) * 0.13;
        const s = 0.8 + Math.sin(t * 3.6 + i) * 0.32;
        child.scale.setScalar(s);
      });
    }
    if (ringRef.current) {
      ringRef.current.position.y = 0.18 + ((t * 0.35) % 0.36);
      const mat = ringRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.55 - ((t * 0.35) % 0.36);
    }
  });

  return (
    <group>
      <group ref={groupRef}>
        {particles.map(([x, y, z], idx) => (
          <mesh key={idx} position={[x, y, z]}>
            <octahedronGeometry args={[0.055, 0]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.6} />
          </mesh>
        ))}
      </group>
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.2, 0]}>
        <ringGeometry args={[0.35, 0.4, 24]} />
        <meshBasicMaterial color={color} transparent opacity={0.4} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function InspectionIndicator() {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    ref.current.position.y = 0.54 + Math.sin(t * 2.4) * 0.07;
    ref.current.rotation.y = t * 1.05;
  });

  return (
    <group ref={ref} position={[0, 0.54, 0]}>
      <mesh>
        <torusGeometry args={[0.16, 0.03, 12, 28]} />
        <meshStandardMaterial color="#C9A45C" metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.14, 0.14, 0.02, 24]} />
        <meshStandardMaterial
          color="#8B5CF6"
          emissive="#8B5CF6"
          emissiveIntensity={1.1}
          transparent
          opacity={0.55}
        />
      </mesh>
      <mesh position={[0.15, -0.15, 0]} rotation={[0, 0, -Math.PI / 4]}>
        <cylinderGeometry args={[0.022, 0.022, 0.18, 10]} />
        <meshStandardMaterial color="#E5C785" metalness={0.8} roughness={0.25} />
      </mesh>
    </group>
  );
}

function MaintenanceBarrier() {
  const barRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!barRef.current) return;
    const mat = barRef.current.material as THREE.MeshStandardMaterial;
    mat.emissiveIntensity = 0.75 + Math.sin(clock.getElapsedTime() * 4.5) * 0.42;
  });

  return (
    <group position={[0, 0.29, 0]}>
      <mesh ref={barRef} rotation={[0, 0.2, 0.14]}>
        <boxGeometry args={[1.86, 0.075, 0.05]} />
        <meshStandardMaterial color="#EF4444" emissive="#DC2626" emissiveIntensity={0.95} />
      </mesh>
      <mesh rotation={[0, -0.2, -0.14]}>
        <boxGeometry args={[1.86, 0.075, 0.05]} />
        <meshStandardMaterial color="#C9A45C" emissive="#926A23" emissiveIntensity={0.55} />
      </mesh>
      <mesh position={[-0.86, 0.16, 0.42]}>
        <sphereGeometry args={[0.055, 12, 12]} />
        <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={1.8} />
      </mesh>
      <mesh position={[0.86, 0.16, 0.42]}>
        <sphereGeometry args={[0.055, 12, 12]} />
        <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={1.8} />
      </mesh>
    </group>
  );
}

function ReservedBadge() {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    ref.current.position.y = 0.48 + Math.sin(t * 2.4) * 0.06;
    ref.current.rotation.y = t * 1.1;
  });

  return (
    <group ref={ref} position={[0, 0.48, 0]}>
      <mesh>
        <octahedronGeometry args={[0.13, 0]} />
        <meshStandardMaterial color="#E5C785" emissive="#C9A45C" emissiveIntensity={1.15} metalness={0.6} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.2, 0.015, 8, 28]} />
        <meshStandardMaterial color="#F59E0B" emissive="#F59E0B" emissiveIntensity={0.9} />
      </mesh>
    </group>
  );
}

function SleepingGuestProp({ gender }: { gender: "MALE" | "FEMALE" }) {
  const accent = gender === "FEMALE" ? "#EC4899" : "#3B82F6";
  const bagColor = gender === "FEMALE" ? "#9D174D" : "#1E3A8A";
  return (
    <group position={[0, 0.04, 0]}>
      <RoundedBox args={[1.05, 0.19, 0.62]} radius={0.08} position={[0.1, 0.19, 0]} castShadow>
        <meshStandardMaterial color={accent} roughness={0.5} metalness={0.08} />
      </RoundedBox>
      <mesh position={[-0.36, 0.22, 0]} castShadow>
        <sphereGeometry args={[0.175, 14, 14]} />
        <meshStandardMaterial color={accent} roughness={0.5} />
      </mesh>
      <mesh position={[-0.62, 0.28, 0]} castShadow>
        <sphereGeometry args={[0.13, 18, 18]} />
        <meshStandardMaterial color="#F3D2B3" roughness={0.65} />
      </mesh>
      <group position={[0.73, 0.23, 0.2]}>
        <RoundedBox args={[0.24, 0.24, 0.34]} radius={0.05} castShadow>
          <meshStandardMaterial color={bagColor} roughness={0.55} metalness={0.15} />
        </RoundedBox>
        <mesh position={[0, 0.13, 0]}>
          <boxGeometry args={[0.08, 0.03, 0.18]} />
          <meshStandardMaterial color="#C9A45C" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>
    </group>
  );
}

function BunkFrame({ x, z }: { x: number; z: number }) {
  const postPositions: Array<[number, number]> = [
    [-0.96, -0.49],
    [0.96, -0.49],
    [-0.96, 0.49],
    [0.96, 0.49],
  ];

  return (
    <group position={[x, 0, z]}>
      {postPositions.map(([px, pz], i) => (
        <group key={i} position={[px, 0, pz]}>
          <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.048, 0.048, 2.32, 12]} />
            <meshStandardMaterial color="#2C1E16" roughness={0.55} metalness={0.2} />
          </mesh>
          {[0.32, 1.52, 2.26].map((cy, ci) => (
            <mesh key={ci} position={[0, cy, 0]}>
              <cylinderGeometry args={[0.056, 0.056, 0.045, 12]} />
              <meshStandardMaterial color="#C9A45C" metalness={0.85} roughness={0.22} />
            </mesh>
          ))}
        </group>
      ))}

      {[0.58, 1.78].map((hy, hi) => (
        <group key={hi} position={[-0.95, hy, 0]}>
          <RoundedBox args={[0.05, 0.42, 0.92]} radius={0.015} castShadow>
            <meshStandardMaterial color="#3A281E" roughness={0.6} />
          </RoundedBox>
          <mesh position={[0.05, 0.12, -0.28]}>
            <sphereGeometry args={[0.04, 10, 10]} />
            <meshStandardMaterial color="#FDE68A" emissive="#E5C785" emissiveIntensity={1.4} />
          </mesh>
        </group>
      ))}

      <group position={[0.7, 0.98, 0.52]}>
        <mesh position={[-0.14, 0, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 1.84, 10]} />
          <meshStandardMaterial color="#C9A45C" metalness={0.82} roughness={0.25} />
        </mesh>
        <mesh position={[0.14, 0, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 1.84, 10]} />
          <meshStandardMaterial color="#C9A45C" metalness={0.82} roughness={0.25} />
        </mesh>
        {[-0.58, -0.18, 0.22, 0.62].map((ry, idx) => (
          <mesh key={idx} position={[0, ry, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.018, 0.018, 0.28, 10]} />
            <meshStandardMaterial color="#E5C785" metalness={0.78} roughness={0.25} />
          </mesh>
        ))}
      </group>

      <mesh position={[-0.18, 1.86, 0.49]}>
        <boxGeometry args={[1.38, 0.045, 0.04]} />
        <meshStandardMaterial color="#C9A45C" metalness={0.75} roughness={0.28} />
      </mesh>
    </group>
  );
}

function ArchitecturalPlant({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.2, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.18, 0.4, 16]} />
        <meshStandardMaterial color="#F8F6F0" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.38, 0]}>
        <cylinderGeometry args={[0.248, 0.248, 0.03, 16]} />
        <meshStandardMaterial color="#C9A45C" metalness={0.85} roughness={0.22} />
      </mesh>
      {[0, 1.1, 2.2, 3.3, 4.4, 5.4].map((rot, idx) => (
        <mesh
          key={idx}
          position={[Math.cos(rot) * 0.12, 0.56 + (idx % 2) * 0.08, Math.sin(rot) * 0.12]}
          rotation={[0.35, rot, 0.2]}
          castShadow
        >
          <coneGeometry args={[0.14, 0.42, 6]} />
          <meshStandardMaterial color={idx % 2 === 0 ? "#0D5C4B" : "#158068"} roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

function BedUnit({
  bedSnap,
  isSelected,
  isReallocateTarget,
  isDimmed,
  onSelect,
}: {
  bedSnap: BedSnapshot;
  isSelected: boolean;
  isReallocateTarget: boolean;
  isDimmed: boolean;
  onSelect: (bedSnap: BedSnapshot) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const groupRef = useRef<THREE.Group>(null);
  const coreMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const euroTopMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const currentColor = useRef(new THREE.Color(STATUS_COLORS[bedSnap.visualStatus].hex));
  const targetColor = useMemo(
    () => new THREE.Color(STATUS_COLORS[bedSnap.visualStatus].hex),
    [bedSnap.visualStatus]
  );

  const statusMeta = STATUS_COLORS[bedSnap.visualStatus];
  const { bed } = bedSnap;
  const baseY = bed.posY;

  useEffect(() => {
    document.body.style.cursor = hovered ? "pointer" : "auto";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hovered]);

  useFrame(({ clock }, delta) => {
    const smoothRate = 1 - Math.exp(-7.5 * delta);

    // Smooth bed elevation & subtle active lift
    if (groupRef.current) {
      const targetY = baseY + (hovered || isSelected ? 0.15 : isDimmed ? -0.04 : 0);
      groupRef.current.position.y = THREE.MathUtils.lerp(
        groupRef.current.position.y,
        targetY,
        smoothRate
      );
      const targetScale = isDimmed ? 0.94 : hovered || isSelected ? 1.025 : 1.0;
      const nextScale = THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, smoothRate);
      groupRef.current.scale.setScalar(nextScale);
    }

    // Smooth color & emissive morphing between statuses / timeline dates
    currentColor.current.lerp(targetColor, smoothRate);

    if (coreMatRef.current) {
      coreMatRef.current.color.copy(currentColor.current);
      coreMatRef.current.emissive.copy(currentColor.current);

      const t = clock.getElapsedTime();
      let targetEmissive = 0.28;
      if (isDimmed) {
        targetEmissive = 0.05;
      } else if (bedSnap.visualStatus === "AVAILABLE") {
        targetEmissive = 0.4 + Math.sin(t * 2.4) * 0.22;
      } else if (isSelected || hovered || isReallocateTarget) {
        targetEmissive = 0.72;
      }
      coreMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        coreMatRef.current.emissiveIntensity,
        targetEmissive,
        smoothRate
      );
      coreMatRef.current.opacity = THREE.MathUtils.lerp(
        coreMatRef.current.opacity,
        isDimmed ? 0.35 : 1.0,
        smoothRate
      );
    }

    if (euroTopMatRef.current) {
      euroTopMatRef.current.opacity = THREE.MathUtils.lerp(
        euroTopMatRef.current.opacity,
        isDimmed ? 0.4 : 1.0,
        smoothRate
      );
      euroTopMatRef.current.emissive.copy(currentColor.current);
      euroTopMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        euroTopMatRef.current.emissiveIntensity,
        isDimmed ? 0.02 : hovered || isSelected ? 0.2 : 0.08,
        smoothRate
      );
    }
  });

  const tagOffsetY = bed.level === "UPPER" ? 0.6 : 0.46;

  return (
    <group
      ref={groupRef}
      position={[bed.posX, baseY, bed.posZ]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        setHovered(false);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(bedSnap);
      }}
    >
      {/* Walnut & Brass Slatted Bed Platform */}
      <RoundedBox args={[1.92, 0.09, 0.94]} radius={0.03} position={[0, -0.05, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#241812" roughness={0.55} metalness={0.2} />
      </RoundedBox>

      {/* Peps / Wakefit Orthopedic Support Base Core (Status-Coded Gusset) */}
      <RoundedBox args={[1.84, 0.11, 0.88]} radius={0.04} position={[0, 0.045, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          ref={coreMatRef}
          color={statusMeta.hex}
          emissive={statusMeta.hex}
          emissiveIntensity={0.32}
          roughness={0.45}
          metalness={0.12}
          transparent
        />
      </RoundedBox>

      {/* Peps / Wakefit Quilted Euro-Top Comfort Layer */}
      <RoundedBox args={[1.8, 0.075, 0.84]} radius={0.036} position={[0, 0.13, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          ref={euroTopMatRef}
          color="#F8F6F0"
          roughness={0.62}
          metalness={0.04}
          transparent
        />
      </RoundedBox>

      {/* Gold Quilted Piping Seam around Euro-Top */}
      <mesh position={[0, 0.102, 0]}>
        <boxGeometry args={[1.83, 0.012, 0.865]} />
        <meshStandardMaterial color="#C9A45C" metalness={0.75} roughness={0.3} />
      </mesh>

      {/* Subtle Quilted Tufting Ribs across Euro-Top */}
      {[-0.5, -0.15, 0.2, 0.55].map((qx, qi) => (
        <mesh key={qi} position={[qx, 0.17, 0]}>
          <boxGeometry args={[0.02, 0.008, 0.78]} />
          <meshStandardMaterial color="#E5DFD3" roughness={0.8} />
        </mesh>
      ))}

      {/* Orthopedic Label Tag at Mattress Corner */}
      <mesh position={[0.78, 0.135, 0.425]}>
        <boxGeometry args={[0.18, 0.032, 0.01]} />
        <meshStandardMaterial color="#0A2624" />
      </mesh>

      {/* Contoured Cervical Memory-Foam Pillow */}
      <RoundedBox args={[0.32, 0.1, 0.62]} radius={0.045} position={[-0.68, 0.21, 0]} castShadow>
        <meshStandardMaterial color="#FFFFFF" roughness={0.65} />
      </RoundedBox>

      {/* Tailored Dark Teal & Gold Foot Runner Throw */}
      <RoundedBox args={[0.35, 0.032, 0.86]} radius={0.015} position={[0.62, 0.182, 0]}>
        <meshStandardMaterial color="#0A2624" roughness={0.65} />
      </RoundedBox>
      <mesh position={[0.45, 0.198, 0]}>
        <boxGeometry args={[0.025, 0.008, 0.86]} />
        <meshStandardMaterial color="#C9A45C" metalness={0.75} roughness={0.3} />
      </mesh>

      {/* Selection Halo */}
      {(isSelected || isReallocateTarget) && (
        <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.06, 1.15, 36]} />
          <meshBasicMaterial
            color={isReallocateTarget ? "#E5C785" : "#F8F6F0"}
            transparent
            opacity={0.9}
          />
        </mesh>
      )}

      {/* Status Props */}
      {(bedSnap.visualStatus === "OCCUPIED_MALE" || bedSnap.visualStatus === "OCCUPIED_FEMALE") && (
        <SleepingGuestProp gender={bedSnap.visualStatus === "OCCUPIED_FEMALE" ? "FEMALE" : "MALE"} />
      )}
      {bedSnap.visualStatus === "RESERVED" && <ReservedBadge />}
      {(bedSnap.visualStatus === "CLEANING_PENDING" ||
        bedSnap.visualStatus === "CLEANING_IN_PROGRESS") && (
        <CleaningParticles color={statusMeta.hex} />
      )}
      {bedSnap.visualStatus === "INSPECTION_PENDING" && <InspectionIndicator />}
      {bedSnap.visualStatus === "MAINTENANCE_BLOCKED" && <MaintenanceBarrier />}

      {/* Floating Bed ID Tag */}
      <Html position={[-0.78, tagOffsetY, 0.48]} center distanceFactor={13} zIndexRange={[10, 0]}>
        <button
          type="button"
          onClick={() => onSelect(bedSnap)}
          className={`px-2 py-0.5 text-[11px] font-bold tracking-wide border shadow-md transition-all whitespace-nowrap ${
            isDimmed
              ? "opacity-30 scale-95 bg-[#FFFFFF] text-[#06201F]/50 border-[#C9A45C]/30"
              : isSelected
              ? "bg-[#C9A45C] text-[#06201F] border-[#06201F] scale-110"
              : "bg-[#06201F] text-[#FFFFFF] border-[#C9A45C]/65 hover:border-[#FFFFFF] hover:scale-105"
          }`}
        >
          {bed.bedCode}
        </button>
      </Html>

      {/* Hover Tooltip */}
      {hovered && (
        <Html position={[0, tagOffsetY + 0.68, 0]} center zIndexRange={[40, 10]}>
          <div className="pointer-events-none w-60 bg-[#06201F] border border-[#C9A45C] p-3 shadow-2xl text-left">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-xs font-bold text-[#C9A45C] font-mono-code">{bed.bedCode}</span>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 border border-[#C9A45C]/45 text-[#FFFFFF]">
                {statusMeta.label}
              </span>
            </div>
            {bedSnap.guest && bedSnap.booking ? (
              <div className="space-y-0.5 text-[11px] text-[#FFFFFF]/80">
                <div className="font-semibold text-[#FFFFFF] truncate">{bedSnap.guest.fullName}</div>
                <div className="flex justify-between">
                  <span className="text-[#C9A45C]">Checkout:</span>
                  <span>{bedSnap.booking.checkOutDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#C9A45C]">Balance Due:</span>
                  <span className="font-semibold text-[#FFFFFF]">
                    {formatInr(bedSnap.booking.balanceAmount)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-[11px] text-[#FFFFFF]/80">
                <div>
                  {bed.level === "UPPER" ? "Upper" : "Lower"} Ortho Bunk • {formatInr(bed.baseTariff)}/nt
                </div>
                {bedSnap.maintenanceRecord && (
                  <div className="text-[#C9A45C] mt-1 line-clamp-2">{bedSnap.maintenanceRecord.description}</div>
                )}
                {bedSnap.housekeepingTask && (
                  <div className="text-[#C9A45C] mt-1">
                    {bedSnap.housekeepingTask.assignedTo || "Staff"}:{" "}
                    {bedSnap.housekeepingTask.status.replace(/_/g, " ")}
                  </div>
                )}
              </div>
            )}
          </div>
        </Html>
      )}
    </group>
  );
}

function TransferArc({
  fromBed,
  toBed,
  label,
}: {
  fromBed: BedSnapshot;
  toBed: BedSnapshot;
  label: string;
}) {
  const orbRef = useRef<THREE.Mesh>(null);

  const curve = useMemo(() => {
    const start = new THREE.Vector3(fromBed.bed.posX, fromBed.bed.posY + 0.4, fromBed.bed.posZ);
    const end = new THREE.Vector3(toBed.bed.posX, toBed.bed.posY + 0.4, toBed.bed.posZ);
    const mid = start.clone().lerp(end, 0.5);
    mid.y += 2.65;
    return new THREE.QuadraticBezierCurve3(start, mid, end);
  }, [fromBed, toBed]);

  const points = useMemo(() => curve.getPoints(50), [curve]);

  useFrame(({ clock }) => {
    if (!orbRef.current) return;
    const t = (clock.getElapsedTime() * 0.65) % 1;
    orbRef.current.position.copy(curve.getPoint(t));
  });

  return (
    <group>
      <Line points={points} color="#E5C785" lineWidth={3} dashed dashSize={0.25} gapSize={0.12} />
      <mesh ref={orbRef}>
        <sphereGeometry args={[0.14, 16, 16]} />
        <meshStandardMaterial color="#E5C785" emissive="#C9A45C" emissiveIntensity={2} />
      </mesh>
      <Html position={curve.getPoint(0.5).toArray()} center>
        <div className="px-3 py-1 rounded-full bg-[#0A2624] border border-[#C9A45C] text-[#E5C785] text-[10px] font-bold shadow-xl whitespace-nowrap">
          Transferring: {label} ({fromBed.bed.bedCode} → {toBed.bed.bedCode})
        </div>
      </Html>
    </group>
  );
}

function HostelFloorplanArchitecture({ beds }: { beds: BedSnapshot[] }) {
  const bunks = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{ key: string; x: number; z: number }> = [];
    for (const bs of beds) {
      const key = `${bs.bed.cabinCode}-${bs.bed.bunkNumber}`;
      if (!seen.has(key)) {
        seen.add(key);
        list.push({ key, x: bs.bed.posX, z: bs.bed.posZ });
      }
    }
    return list;
  }, [beds]);

  const woodSlats = useMemo(() => {
    const arr: number[] = [];
    for (let x = -7.6; x <= 7.6; x += 0.48) arr.push(x);
    return arr;
  }, []);

  return (
    <group>
      {/* Dark Teal Plinth + Brushed Gold Trim on White Studio Stage */}
      <mesh position={[0, -0.2, 0]} receiveShadow>
        <boxGeometry args={[17.4, 0.26, 9.4]} />
        <meshStandardMaterial color="#06201F" roughness={0.7} metalness={0.18} />
      </mesh>
      <mesh position={[0, -0.06, 4.66]}>
        <boxGeometry args={[17.4, 0.035, 0.05]} />
        <meshStandardMaterial color="#C9A45C" metalness={0.85} roughness={0.22} />
      </mesh>

      {/* Cabin 1 & Cabin 2 Dark Teal Terrazzo Slabs */}
      <mesh position={[-4.5, -0.02, 0]} receiveShadow>
        <boxGeometry args={[6.9, 0.08, 7.9]} />
        <meshStandardMaterial color="#0A2B29" roughness={0.55} />
      </mesh>
      <mesh position={[4.5, -0.02, 0]} receiveShadow>
        <boxGeometry args={[6.9, 0.08, 7.9]} />
        <meshStandardMaterial color="#0A2B29" roughness={0.55} />
      </mesh>

      {/* Gold Geometric Terrazzo Inlay */}
      <mesh position={[-4.5, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.55, 2.59, 4]} />
        <meshStandardMaterial color="#C9A45C" metalness={0.8} roughness={0.28} />
      </mesh>
      <mesh position={[4.5, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.55, 2.59, 4]} />
        <meshStandardMaterial color="#C9A45C" metalness={0.8} roughness={0.28} />
      </mesh>

      <mesh position={[0, -0.01, 0]} receiveShadow>
        <boxGeometry args={[2.05, 0.08, 7.9]} />
        <meshStandardMaterial color="#2C1E16" roughness={0.65} />
      </mesh>

      <mesh position={[0, 1.2, -4.1]} castShadow receiveShadow>
        <boxGeometry args={[16.3, 2.45, 0.16]} />
        <meshStandardMaterial color="#06201F" roughness={0.7} />
      </mesh>
      {woodSlats.map((sx, idx) => (
        <mesh key={idx} position={[sx, 1.2, -3.99]}>
          <boxGeometry args={[0.08, 2.25, 0.06]} />
          <meshStandardMaterial color="#3A281E" roughness={0.6} />
        </mesh>
      ))}

      <mesh position={[-8.05, 0.9, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.16, 1.85, 8.3]} />
        <meshStandardMaterial color="#0A2B29" roughness={0.65} transparent opacity={0.88} />
      </mesh>
      <mesh position={[8.05, 0.9, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.16, 1.85, 8.3]} />
        <meshStandardMaterial color="#0A2B29" roughness={0.65} transparent opacity={0.88} />
      </mesh>

      {[-1.02, 1.02].map((px, pi) => (
        <group key={pi}>
          <mesh position={[px, 0.92, -2.35]} castShadow>
            <boxGeometry args={[0.12, 1.85, 3.3]} />
            <meshStandardMaterial color="#0D3532" transparent opacity={0.85} />
          </mesh>
          <mesh position={[px, 0.92, 2.35]} castShadow>
            <boxGeometry args={[0.12, 1.85, 3.3]} />
            <meshStandardMaterial color="#0D3532" transparent opacity={0.85} />
          </mesh>
          <mesh position={[px, 1.82, 0]}>
            <boxGeometry args={[0.14, 0.055, 1.45]} />
            <meshStandardMaterial color="#C9A45C" metalness={0.85} roughness={0.25} />
          </mesh>
        </group>
      ))}

      {[-3.45, 3.45].map((lz, li) => (
        <group key={li} position={[0, 0.55, lz]}>
          <RoundedBox args={[0.9, 1.1, 0.45]} radius={0.03} castShadow>
            <meshStandardMaterial color="#0A2B29" roughness={0.5} metalness={0.2} />
          </RoundedBox>
          <mesh position={[0, 0.1, 0.24]}>
            <boxGeometry args={[0.6, 0.03, 0.03]} />
            <meshStandardMaterial color="#C9A45C" metalness={0.85} roughness={0.22} />
          </mesh>
        </group>
      ))}

      <ArchitecturalPlant position={[-7.55, 0.02, -3.55]} />
      <ArchitecturalPlant position={[7.55, 0.02, -3.55]} />
      <ArchitecturalPlant position={[-7.55, 0.02, 3.55]} />
      <ArchitecturalPlant position={[7.55, 0.02, 3.55]} />

      <Html position={[-4.5, 2.65, -3.85]} center>
        <div className="px-3 py-1 bg-[#06201F] border border-[#C9A45C] text-[10px] font-medium tracking-[0.14em] text-[#FFFFFF] whitespace-nowrap shadow">
          CABIN 1 • VAIGAI COURTYARD (8)
        </div>
      </Html>
      <Html position={[4.5, 2.65, -3.85]} center>
        <div className="px-3 py-1 bg-[#06201F] border border-[#C9A45C] text-[10px] font-medium tracking-[0.14em] text-[#FFFFFF] whitespace-nowrap shadow">
          CABIN 2 • KOODAL HERITAGE (8)
        </div>
      </Html>

      <Html position={[0, 0.3, 2.65]} center>
        <div className="px-2 py-0.5 bg-[#06201F] border border-[#C9A45C]/50 text-[9px] text-[#C9A45C] tracking-[0.16em] uppercase whitespace-nowrap">
          Madakkulam Corridor
        </div>
      </Html>

      {bunks.map((b) => (
        <BunkFrame key={b.key} x={b.x} z={b.z} />
      ))}
    </group>
  );
}

interface Dormitory3DSceneProps {
  beds: BedSnapshot[];
  selectedBedId?: string;
  reallocateFromBedCode?: string;
  activeTransferArc?: {
    fromBedCode: string;
    toBedCode: string;
    guestName: string;
  };
  targetDate: string;
  onDateChange: (dateStr: string) => void;
  onSelectBed: (bedSnap: BedSnapshot) => void;
  heightClass?: string;
  compactControls?: boolean;
}

export function Dormitory3DScene({
  beds,
  selectedBedId,
  reallocateFromBedCode,
  activeTransferArc,
  targetDate,
  onDateChange,
  onSelectBed,
  heightClass = "h-[560px]",
  compactControls = false,
}: Dormitory3DSceneProps) {
  const [cameraFocus, setCameraFocus] = useState<CameraFocus>("OVERVIEW");
  const [filterMode, setFilterMode] = useState<BedFilterMode>("ALL");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const controlsRef = useRef<any>(null);

  const today = todayIso();
  const quickDates = useMemo(
    () => [
      { label: "Today", date: today },
      { label: "Tomorrow", date: addDays(today, 1) },
      { label: "+2 Days", date: addDays(today, 2) },
      { label: "+3 Days", date: addDays(today, 3) },
      { label: "+5 Days", date: addDays(today, 5) },
      { label: "+7 Days", date: addDays(today, 7) },
    ],
    [today]
  );

  const counts = useMemo(
    () => ({
      ALL: beds.length,
      AVAILABLE: beds.filter((b) => matchesBedFilter(b.visualStatus, "AVAILABLE")).length,
      OCCUPIED: beds.filter((b) => matchesBedFilter(b.visualStatus, "OCCUPIED")).length,
      IN_SERVICE: beds.filter((b) => matchesBedFilter(b.visualStatus, "IN_SERVICE")).length,
    }),
    [beds]
  );

  const selectedBed = selectedBedId ? beds.find((b) => b.bed.id === selectedBedId) : undefined;
  const arcFromBed = activeTransferArc
    ? beds.find((b) => b.bed.bedCode === activeTransferArc.fromBedCode)
    : undefined;
  const arcToBed = activeTransferArc
    ? beds.find((b) => b.bed.bedCode === activeTransferArc.toBedCode)
    : undefined;

  return (
    <div
      data-cursor="ORBIT"
      className={`relative w-full ${heightClass} overflow-hidden border border-[#C9A45C]/50 bg-[#FFFFFF]`}
    >
      {/* Top Overlay Controls: Camera Fly-To + Status Filter Buttons (Strict Teal / Gold / White HUD) */}
      <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
          <div className="flex items-center gap-1 bg-[#06201F] border border-[#C9A45C]/45 p-1">
            {(
              [
                ["OVERVIEW", "Overview"],
                ["CABIN_1", "Cabin 1"],
                ["CABIN_2", "Cabin 2"],
              ] as Array<[CameraFocus, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setCameraFocus(key)}
                className={`px-3 py-1.5 text-xs font-medium transition-all flex items-center gap-1.5 ${
                  cameraFocus === key
                    ? "bg-[#C9A45C] text-[#06201F] font-semibold"
                    : "text-[#FFFFFF] hover:bg-[#0A2B29]"
                }`}
              >
                {key === "OVERVIEW" ? <Eye className="w-3.5 h-3.5" /> : <Layers className="w-3.5 h-3.5" />}
                {label}
              </button>
            ))}
          </div>

          {/* Status Quick Filter Buttons: All, Occupied, Available, In Service */}
          <div className="flex items-center gap-1 bg-[#06201F] border border-[#C9A45C]/45 p-1">
            {(
              [
                ["ALL", `All (${counts.ALL})`],
                ["AVAILABLE", `Available (${counts.AVAILABLE})`],
                ["OCCUPIED", `Occupied (${counts.OCCUPIED})`],
                ["IN_SERVICE", `In Service (${counts.IN_SERVICE})`],
              ] as Array<[BedFilterMode, string]>
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setFilterMode(mode)}
                className={`px-2.5 py-1.5 text-[11px] font-medium transition-all ${
                  filterMode === mode
                    ? "bg-[#C9A45C] text-[#06201F] font-semibold"
                    : "text-[#FFFFFF] hover:bg-[#0A2B29]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {!compactControls && (
          <div className="hidden 2xl:flex items-center gap-2.5 bg-[#06201F] border border-[#C9A45C]/45 px-3.5 py-1.5 pointer-events-auto">
            {(
              [
                ["#10B981", "Available"],
                ["#F59E0B", "Reserved"],
                ["#3B82F6", "Male"],
                ["#EC4899", "Female"],
                ["#06B6D4", "Cleaning"],
                ["#8B5CF6", "Inspection"],
                ["#EF4444", "In Service"],
              ] as const
            ).map(([color, label]) => (
              <div key={label} className="flex items-center gap-1.5 text-[11px] text-[#FFFFFF]">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
                <span>{label}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {reallocateFromBedCode && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 px-4 py-2 bg-[#06201F] border border-[#C9A45C] text-[#FFFFFF] text-xs font-semibold shadow-lg flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#C9A45C]" />
          Reallocate Mode: Click any AVAILABLE bed in 3D to transfer from {reallocateFromBedCode}
        </div>
      )}

      {/* Three.js Canvas — PURE WHITE Architectural Studio Background (not black!) */}
      <Canvas shadows camera={{ position: [0, 10.6, 13.0], fov: 42 }}>
        <color attach="background" args={["#FFFFFF"]} />
        <fog attach="fog" args={["#FFFFFF", 25, 52]} />

        <ambientLight intensity={0.92} />
        <directionalLight
          position={[8, 15, 10]}
          intensity={1.35}
          color="#FFFFFF"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <pointLight position={[-4.5, 4.4, 0]} intensity={0.85} color="#FFF8EB" distance={12} />
        <pointLight position={[4.5, 4.4, 0]} intensity={0.85} color="#FFF8EB" distance={12} />

        <CameraRig focus={cameraFocus} selectedBed={selectedBed} controlsRef={controlsRef} />
        <OrbitControls
          ref={controlsRef}
          enableDamping
          dampingFactor={0.055}
          minDistance={5}
          maxDistance={24}
          maxPolarAngle={Math.PI / 2.15}
          minPolarAngle={0.22}
        />

        <HostelFloorplanArchitecture beds={beds} />

        {beds.map((bedSnap) => (
          <BedUnit
            key={bedSnap.bed.id}
            bedSnap={bedSnap}
            isSelected={selectedBedId === bedSnap.bed.id}
            isReallocateTarget={
              Boolean(reallocateFromBedCode) && bedSnap.visualStatus === "AVAILABLE"
            }
            isDimmed={!matchesBedFilter(bedSnap.visualStatus, filterMode)}
            onSelect={onSelectBed}
          />
        ))}

        {arcFromBed && arcToBed && activeTransferArc && (
          <TransferArc
            fromBed={arcFromBed}
            toBed={arcToBed}
            label={activeTransferArc.guestName}
          />
        )}

        <ContactShadows position={[0, -0.34, 0]} opacity={0.28} scale={24} blur={2.4} far={7} color="#06201F" />
      </Canvas>

      {/* Bottom Date Timeline Scrubber */}
      <div className="absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 bg-[#06201F] border border-[#C9A45C]/45 px-3.5 py-2 pointer-events-auto">
        <div className="flex items-center gap-2 text-xs text-[#FFFFFF]">
          <Calendar className="w-4 h-4 text-[#C9A45C]" />
          <span className="font-medium text-[#FFFFFF]">Timeline Scrubber</span>
          <span className="hidden sm:inline text-[#C9A45C]">
            ({targetDate === today ? "Live Physical State" : `Projected: ${targetDate}`})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {quickDates.map((item) => (
            <button
              key={item.date}
              type="button"
              onClick={() => onDateChange(item.date)}
              className={`px-2.5 py-1 text-[11px] font-medium transition-all ${
                targetDate === item.date
                  ? "bg-[#C9A45C] text-[#06201F] font-semibold"
                  : "bg-[#0A2B29] text-[#FFFFFF] hover:bg-[#0F3835]"
              }`}
            >
              {item.label}
            </button>
          ))}
          <input
            type="date"
            value={targetDate}
            onChange={(e) => e.target.value && onDateChange(e.target.value)}
            className="bg-[#0A2B29] border border-[#C9A45C]/40 px-2 py-1 text-[11px] text-[#FFFFFF] focus:outline-none focus:border-[#FFFFFF]"
          />
        </div>
      </div>
    </div>
  );
}
