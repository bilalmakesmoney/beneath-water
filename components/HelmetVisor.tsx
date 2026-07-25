"use client";

import React, { useState, useEffect } from "react";
import { ShieldAlert, Compass, Navigation } from "lucide-react";

interface HelmetVisorProps {
  progress: number;
  onSonarPing: () => void;
}

interface Ripple {
  id: number;
  x: number;
  y: number;
}

export default function HelmetVisor({ progress, onSonarPing }: HelmetVisorProps) {
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const [sonarActive, setSonarActive] = useState(false);

  // Calculate coordinates and drift variables based on scroll and time
  const heading = Math.round(184 + Math.sin(progress * Math.PI * 2) * 5);
  const pressure = (1.0 + progress * 9.0).toFixed(1); // 1.0 atm to 10.0 atm
  const oxygen = Math.max(0, Math.round(100 - progress * 15)); // 100% to 85% oxygen

  const handleSonarClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (sonarActive) return;
    setSonarActive(true);
    
    // Play synthesized Web Audio sonar ping sound
    onSonarPing();

    // Spawn visual sonar ripple centered on the click
    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;

    const id = Date.now();
    setRipples((prev) => [...prev, { id, x, y }]);

    setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 1800);

    setTimeout(() => {
      setSonarActive(false);
    }, 2000);
  };

  return (
    <>
      {/* 1. Visor HUD Borders & Corners Overlay */}
      <div 
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100vw",
          height: "100vh",
          zIndex: 8, // Below text title overlay, above video/particles
          pointerEvents: "none",
          border: "1px solid rgba(0, 240, 255, 0.04)",
          boxShadow: "inset 0 0 80px rgba(2, 8, 19, 0.65)" // Vignette glow
        }}
      >
        {/* Corner Brackets */}
        <div className="hud-bracket top-left"></div>
        <div className="hud-bracket top-right"></div>
        <div className="hud-bracket bottom-left"></div>
        <div className="hud-bracket bottom-right"></div>
      </div>

      {/* 2. Top Navigation Compass Tape */}
      <div
        style={{
          position: "fixed",
          top: "2.5rem",
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 10,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "0.25rem",
          fontFamily: "var(--font-mono)",
          color: "var(--fg-light)",
          pointerEvents: "none",
          textShadow: "0 2px 10px rgba(0, 0, 0, 0.5)"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.75rem", letterSpacing: "0.15em", color: "var(--accent-cyan)" }}>
          <Compass size={14} className="sonar-blink" />
          <span>HEADING {heading}° N</span>
        </div>
        <div style={{ fontSize: "0.6rem", letterSpacing: "0.2em", color: "rgba(248, 250, 252, 0.4)" }}>
          NAV COMPASS ACTIVE
        </div>
      </div>

      {/* 3. Right Status Vitals Panel */}
      <div
        style={{
          position: "fixed",
          top: "50%",
          right: "2.5rem",
          transform: "translateY(-50%)",
          zIndex: 10,
          display: "flex",
          flexDirection: "column",
          gap: "1.5rem",
          fontFamily: "var(--font-mono)",
          fontSize: "0.7rem",
          color: "rgba(248, 250, 252, 0.6)",
          letterSpacing: "0.15em",
          pointerEvents: "none",
          textAlign: "right",
          textShadow: "0 2px 8px rgba(0, 0, 0, 0.6)"
        }}
      >
        <div>
          <div style={{ color: "rgba(248, 250, 252, 0.35)", fontSize: "0.6rem" }}>BARO-PRESSURE</div>
          <div style={{ color: "var(--fg-light)", fontSize: "0.95rem", fontWeight: "bold", marginTop: "0.2rem" }}>
            {pressure} <span style={{ fontSize: "0.6rem", color: "var(--accent-cyan)" }}>ATM</span>
          </div>
        </div>
        <div>
          <div style={{ color: "rgba(248, 250, 252, 0.35)", fontSize: "0.6rem" }}>OXYGEN SUPPLY</div>
          <div style={{ color: oxygen < 90 ? "#ff3e3e" : "var(--fg-light)", fontSize: "0.95rem", fontWeight: "bold", marginTop: "0.2rem" }}>
            {oxygen}%
          </div>
        </div>
        <div>
          <div style={{ color: "rgba(248, 250, 252, 0.35)", fontSize: "0.6rem" }}>STAGE MATRIX</div>
          <div style={{ color: "var(--accent-cyan)", fontSize: "0.8rem", fontWeight: "bold", marginTop: "0.2rem" }}>
            {progress < 0.33 ? "01 / SURFACE" : progress < 0.66 ? "02 / REEF" : "03 / KELP"}
          </div>
        </div>
      </div>

      {/* 4. Left Action Panel (Sonar Ping trigger) */}
      <div
        style={{
          position: "fixed",
          bottom: "6.5rem",
          left: "2.5rem",
          zIndex: 15,
          fontFamily: "var(--font-mono)"
        }}
      >
        <button
          onClick={handleSonarClick}
          disabled={sonarActive}
          style={{
            background: "var(--glass-bg)",
            backdropFilter: "var(--glass-blur)",
            border: "1px solid var(--glass-border)",
            borderRadius: "6px",
            color: sonarActive ? "rgba(0, 240, 255, 0.4)" : "var(--accent-cyan)",
            fontSize: "0.65rem",
            letterSpacing: "0.15em",
            fontWeight: "bold",
            padding: "0.75rem 1.25rem",
            cursor: sonarActive ? "default" : "pointer",
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            outline: "none",
            pointerEvents: "auto",
            transition: "all 0.3s ease",
            boxShadow: sonarActive ? "none" : "0 0 15px rgba(0, 240, 255, 0.15)"
          }}
          className={sonarActive ? "" : "sonar-button-glow"}
        >
          <Navigation size={12} style={{ transform: "rotate(45deg)", animation: sonarActive ? "spin-dial 1s linear infinite" : "none" }} />
          {sonarActive ? "SCANNING SEABED..." : "SONAR SCAN PING"}
        </button>
      </div>

      {/* 5. Render active Sonar Ripples */}
      {ripples.map((ripple) => (
        <div
          key={ripple.id}
          className="sonar-ripple-effect"
          style={{
            position: "fixed",
            left: ripple.x,
            top: ripple.y,
          }}
        />
      ))}
    </>
  );
}
