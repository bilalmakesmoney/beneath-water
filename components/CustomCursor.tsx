"use client";

import React, { useEffect, useRef } from "react";

interface Bubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  opacity: number;
  swaySpeed: number;
  seed: number;
}

export default function CustomCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const mouseRef = useRef({ x: 0, y: 0 });
  const lerpMouseRef = useRef({ x: 0, y: 0 });
  const bubblesRef = useRef<Bubble[]>([]);
  const lastMousePos = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const cursor = cursorRef.current;
    const canvas = canvasRef.current;
    if (!cursor || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Handle canvas resizing to match DPI
    const resizeCanvas = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.scale(dpr, dpr);
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    // Track mouse coordinates
    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current.x = e.clientX;
      mouseRef.current.y = e.clientY;

      // Calculate mouse speed for bubble spawn rate and velocity
      const dx = e.clientX - lastMousePos.current.x;
      const dy = e.clientY - lastMousePos.current.y;
      const speed = Math.sqrt(dx * dx + dy * dy);

      // Spawn bubbles proportional to mouse movement speed
      if (speed > 3 && bubblesRef.current.length < 150) {
        const spawnCount = Math.min(3, Math.floor(speed / 10) + 1);
        for (let i = 0; i < spawnCount; i++) {
          bubblesRef.current.push({
            x: e.clientX + (Math.random() - 0.5) * 12,
            y: e.clientY + (Math.random() - 0.5) * 12,
            // Small spray velocity in opposite direction of movement
            vx: -dx * 0.12 + (Math.random() - 0.5) * 1.5,
            vy: -dy * 0.12 - (1.0 + Math.random() * 2.0), // Always float upwards
            size: 2 + Math.random() * 6,
            opacity: 0.5 + Math.random() * 0.4,
            swaySpeed: 2 + Math.random() * 4,
            seed: Math.random() * 100,
          });
        }
      }

      lastMousePos.current.x = e.clientX;
      lastMousePos.current.y = e.clientY;
    };

    window.addEventListener("mousemove", handleMouseMove);

    // Render loop
    let animId: number;
    let clock = 0;

    const tick = () => {
      clock += 0.05;

      // 1. Lerp custom cursor position for fluid drag damping
      lerpMouseRef.current.x += (mouseRef.current.x - lerpMouseRef.current.x) * 0.15;
      lerpMouseRef.current.y += (mouseRef.current.y - lerpMouseRef.current.y) * 0.15;

      cursor.style.left = `${lerpMouseRef.current.x}px`;
      cursor.style.top = `${lerpMouseRef.current.y}px`;

      // 2. Clear canvas
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      // 3. Render and update trailing bubbles
      const bubbles = bubblesRef.current;
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];

        // Apply drift physics
        b.y += b.vy;
        b.x += b.vx + Math.sin(clock * b.swaySpeed + b.seed) * 0.4;
        
        // Drag deceleration
        b.vx *= 0.95;
        b.vy *= 0.98;

        // Fade and shrink
        b.opacity -= 0.012;
        b.size -= 0.02;

        // Remove dead bubbles
        if (b.opacity <= 0 || b.size <= 0) {
          bubbles.splice(i, 1);
          continue;
        }

        // Draw bubble (semi-transparent glowing ring)
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(0, 240, 255, ${b.opacity})`;
        ctx.lineWidth = 1.0;
        ctx.stroke();

        // Subtle highlight spot inside bubble
        ctx.beginPath();
        ctx.arc(b.x - b.size * 0.3, b.y - b.size * 0.3, 0.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${b.opacity * 0.8})`;
        ctx.fill();
      }

      animId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      window.removeEventListener("resize", resizeCanvas);
      window.removeEventListener("mousemove", handleMouseMove);
      cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <>
      {/* Custom Cursor HTML Node (Dot + Outer floating ring) */}
      <div
        ref={cursorRef}
        className="custom-interactive-cursor"
        style={{
          position: "fixed",
          width: "8px",
          height: "8px",
          backgroundColor: "var(--accent-cyan)",
          borderRadius: "50%",
          transform: "translate(-50%, -50%)",
          pointerEvents: "none",
          zIndex: 100, // Stay on top of everything
          boxShadow: "0 0 10px var(--accent-cyan), 0 0 20px var(--accent-cyan)"
        }}
      >
        {/* Outer lag ring */}
        <div
          style={{
            position: "absolute",
            top: "-10px",
            left: "-10px",
            width: "28px",
            height: "28px",
            border: "1.5px solid var(--accent-cyan)",
            borderRadius: "50%",
            opacity: 0.5,
            boxShadow: "0 0 8px rgba(0, 240, 255, 0.15)"
          }}
        />
      </div>

      {/* Bubble Wake Canvas overlay */}
      <canvas
        ref={canvasRef}
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100vw",
          height: "100vh",
          zIndex: 99, // Render just below the custom cursor dot
          pointerEvents: "none"
        }}
      />
    </>
  );
}
