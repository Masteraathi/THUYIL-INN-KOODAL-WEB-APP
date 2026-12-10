"use client";

import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";

const LATTICE_WORDS: Array<{ text: string; pos: [number, number, number]; primary?: boolean }> = [
  { text: "Perception", pos: [-2.8, 1.4, 1.8], primary: true },
  { text: "Defines", pos: [0.2, 0.8, 2.2], primary: true },
  { text: "Experience", pos: [2.7, 1.5, 0.9], primary: true },
  { text: "Architecture", pos: [-1.4, -0.4, 2.1], primary: true },
  { text: "Shapes", pos: [1.8, -0.3, 1.9], primary: true },
  { text: "Refines", pos: [-2.6, -1.6, 0.8] },
  { text: "Touch", pos: [0.6, 1.9, -1.5] },
  { text: "Feel", pos: [-1.8, 0.5, -2.0] },
  { text: "Hear", pos: [2.4, -1.4, -1.2] },
  { text: "See", pos: [0.0, -1.9, 1.2] },
];

function WireframeLattice() {
  const groupRef = useRef<THREE.Group>(null);

  const boxPositions = useMemo(() => {
    const arr: Array<[number, number, number]> = [];
    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          if (Math.abs(x) + Math.abs(y) + Math.abs(z) >= 2) {
            arr.push([x * 2.1, y * 1.5, z * 2.1]);
          }
        }
      }
    }
    return arr;
  }, []);

  const boxGeom = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(2.05, 1.45, 2.05)), []);

  useFrame(({ clock, pointer }, delta) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    const targetRotY = t * 0.14 + pointer.x * 0.28;
    const targetRotX = 0.22 + pointer.y * 0.18;
    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      targetRotY,
      1 - Math.exp(-3 * delta)
    );
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      targetRotX,
      1 - Math.exp(-3 * delta)
    );
  });

  return (
    <group ref={groupRef}>
      {boxPositions.map((pos, idx) => (
        <lineSegments key={idx} position={pos} geometry={boxGeom}>
          <lineBasicMaterial color="#C9A45C" transparent opacity={0.28} />
        </lineSegments>
      ))}

      {LATTICE_WORDS.map((item) => (
        <Html key={item.text} position={item.pos} center distanceFactor={9}>
          <div
            className={`pointer-events-none select-none tracking-[-0.03em] font-normal whitespace-nowrap ${
              item.primary ? "text-[#FFFFFF] text-2xl sm:text-3xl" : "text-[#C9A45C]/55 text-xl sm:text-2xl"
            }`}
          >
            {item.text}
          </div>
        </Html>
      ))}
    </group>
  );
}

export function SantalCubeCanvas() {
  return (
    <div className="relative w-full h-[520px] sm:h-[640px] bg-[#06201F] overflow-hidden">
      <Canvas camera={{ position: [0, 0.3, 8.6], fov: 44 }}>
        <color attach="background" args={["#06201F"]} />
        <WireframeLattice />
      </Canvas>
    </div>
  );
}
