"use client";

import React, { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

function Particles({ count = 180, scrollProgress }: { count: number; scrollProgress: number }) {
  const pointsRef = useRef<THREE.Points>(null);

  // Setup random initial coordinates and drift properties
  const [positions, data] = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const d = [];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 16;     // X
      pos[i * 3 + 1] = (Math.random() - 0.5) * 12; // Y
      pos[i * 3 + 2] = (Math.random() - 0.5) * 8;  // Z

      d.push({
        speed: 0.015 + Math.random() * 0.02,
        swaySpeed: 0.4 + Math.random() * 1.2,
        swayAmount: 0.08 + Math.random() * 0.12,
        seed: Math.random() * 100,
      });
    }
    return [pos, d];
  }, [count]);

  const mouseRef = useRef({ x: 0, y: 0 });

  // Map mouse coordinate offsets
  React.useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current.x = ((e.clientX / window.innerWidth) - 0.5) * 14;
      mouseRef.current.y = -((e.clientY / window.innerHeight) - 0.5) * 10;
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  useFrame((state) => {
    if (!pointsRef.current) return;
    const geo = pointsRef.current.geometry;
    const posAttr = geo.attributes.position;
    if (!posAttr) return;

    const time = state.clock.getElapsedTime();

    for (let i = 0; i < count; i++) {
      let x = posAttr.getX(i);
      let y = posAttr.getY(i);
      let z = posAttr.getZ(i);
      const pData = data[i];

      // 1. Float upwards (slightly accelerated during scroll down)
      y += pData.speed * (1.0 + scrollProgress * 1.5);

      // 2. Horizontal wave current drift
      x += Math.sin(time * pData.swaySpeed + pData.seed) * pData.swayAmount * 0.04;

      // 3. Evasion force when mouse is near
      const dx = x - mouseRef.current.x;
      const dy = y - mouseRef.current.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 1.6) {
        const force = (1.6 - dist) * 0.04; // Push vector
        x += (dx / dist) * force;
        y += (dy / dist) * force;
      }

      // 4. Wrap around screen limits
      if (y > 6) y = -6;
      if (x > 8) x = -8;
      if (x < -8) x = 8;

      posAttr.setXYZ(i, x, y, z);
    }

    posAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.12}
        color="#00f0ff"
        transparent
        opacity={0.55}
        sizeAttenuation
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
}

export default function UnderwaterParticles({ scrollProgress }: { scrollProgress: number }) {
  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        zIndex: 4, // Overlay on top of background canvas
        pointerEvents: "none",
      }}
    >
      <Canvas camera={{ position: [0, 0, 5], fov: 75 }} style={{ pointerEvents: "none" }}>
        <ambientLight intensity={0.4} />
        <Particles count={180} scrollProgress={scrollProgress} />
      </Canvas>
    </div>
  );
}
