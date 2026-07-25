"use client";

import React, { useEffect, useState } from "react";
import { Compass, Thermometer, ShieldAlert, Sun, Navigation, Volume2, VolumeX } from "lucide-react";

interface HUDProps {
  progress: number; // 0 to 1
}

export default function HUD({ progress }: HUDProps) {
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null);

  // Dynamic calculations based on scroll progress (Stage 1: 0 to 10m)
  const depth = progress * 10.0; // 0m to 10m
  const pressure = 1.0 + progress * 1.0; // 1.0 atm at surface, 2.0 atm at 10m
  const temp = 24.5 - progress * 1.3; // 24.5°C to 23.2°C
  const light = 100 - progress * 10; // 100% to 90%
  
  // Drift effect for coordinates based on progress
  const latSec = (42.12 + progress * 0.45).toFixed(2);
  const lngSec = (15.54 - progress * 0.32).toFixed(2);

  // Compass heading changes slightly as the diver sways
  const heading = Math.round(184 + Math.sin(progress * Math.PI * 2) * 6);

  useEffect(() => {
    // Ambient sound init
    const audio = new Audio("/assets/surface_ambient.mp3");
    audio.loop = true;
    audio.volume = 0.4;
    setAudioElement(audio);

    return () => {
      audio.pause();
    };
  }, []);

  const toggleAudio = () => {
    if (!audioElement) return;

    if (isPlayingAudio) {
      audioElement.pause();
    } else {
      audioElement.play().catch((err) => {
        console.log("Audio autoplay was prevented. Click to play.", err);
      });
    }
    setIsPlayingAudio(!isPlayingAudio);
  };

  return (
    <div className="ui-overlay">
      <div className="scan-line"></div>

      {/* TOP HEADER ROW */}
      <div style={{ display: "flex", justifyContent: "space-between", width: "100%", alignItems: "flex-start" }}>
        {/* COMPASS READOUT (Top Left) */}
        <div className="glass-panel compass-card" style={{ display: "flex", alignItems: "center" }}>
          <div className="compass-dial">
            <Compass size={18} />
          </div>
          <div className="compass-readout">
            <span className="compass-label">HEADING</span>
            <span className="compass-val">{heading}° S-SW</span>
          </div>
        </div>

        {/* COORDINATES & STATUS (Top Right) */}
        <div className="glass-panel compass-card" style={{ display: "flex", alignItems: "center" }}>
          <div style={{ color: "var(--accent-cyan)", display: "flex", alignItems: "center", gap: "0.25rem" }}>
            <Navigation size={14} style={{ transform: "rotate(45deg)" }} />
          </div>
          <div className="compass-readout">
            <span className="compass-label">COORDINATES</span>
            <span className="compass-val" style={{ fontSize: "0.75rem" }}>
              20°31'{latSec}"N / 154°48'{lngSec}"E
            </span>
          </div>
        </div>
      </div>

      {/* CENTER STAGE BANNER */}
      {/* (Will let the page render large titles, but we can put HUD warning banners here if pressure is too high, etc.) */}

      {/* BOTTOM CONTROL & TELEMETRY ROW */}
      <div style={{ display: "flex", justifyContent: "space-between", width: "100%", alignItems: "flex-end" }}>
        
        {/* LEFT HUD: Stage Indicator & Audio Controller */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div className="stage-indicator">
            <span className="stage-num">01</span>
            <span className="stage-name">The Surface</span>
            <div style={{ width: "80px", height: "2px", backgroundColor: "var(--accent-cyan)", marginTop: "2px", opacity: 0.8 }}></div>
            <span style={{ fontSize: "0.6rem", color: "rgba(255,255,255,0.4)", textTransform: "uppercase", letterSpacing: "0.1em" }}>
              Depth Range: 0 - 10m
            </span>
          </div>

          {/* AUDIO SWITCHER */}
          <div className="glass-panel audio-controller" onClick={toggleAudio}>
            <div className="sound-waves">
              <span className={`sound-bar ${isPlayingAudio ? "active" : ""}`}></span>
              <span className={`sound-bar ${isPlayingAudio ? "active" : ""}`}></span>
              <span className={`sound-bar ${isPlayingAudio ? "active" : ""}`}></span>
              <span className={`sound-bar ${isPlayingAudio ? "active" : ""}`}></span>
              <span className={`sound-bar ${isPlayingAudio ? "active" : ""}`}></span>
            </div>
            <span style={{ fontSize: "0.65rem", fontFamily: "var(--font-mono)", color: "var(--accent-cyan)", letterSpacing: "0.1em" }}>
              {isPlayingAudio ? "AMBIENT ON" : "MUTED"}
            </span>
            {isPlayingAudio ? <Volume2 size={12} style={{ color: "var(--accent-cyan)" }} /> : <VolumeX size={12} style={{ color: "rgba(255,255,255,0.4)" }} />}
          </div>
        </div>

        {/* RIGHT HUD: Deep Diving Computer */}
        <div className="glass-panel hud-hud">
          <div className="hud-header">
            <div className="blinker"></div>
            <span>DIVE COMPUTER</span>
          </div>
          <div className="hud-grid">
            {/* DEPTH */}
            <div className="hud-item">
              <span className="hud-label">DEPTH</span>
              <span className="hud-value" style={{ color: "var(--accent-cyan)", textShadow: "0 0 5px var(--glow-cyan)" }}>
                {depth.toFixed(1)}
                <span className="hud-unit">m</span>
              </span>
            </div>
            {/* PRESSURE */}
            <div className="hud-item">
              <span className="hud-label">PRESSURE</span>
              <span className="hud-value">
                {pressure.toFixed(2)}
                <span className="hud-unit">atm</span>
              </span>
            </div>
            {/* TEMPERATURE */}
            <div className="hud-item">
              <span className="hud-label">TEMP</span>
              <span className="hud-value" style={{ color: temp < 24 ? "#8ab4f8" : "var(--fg-light)" }}>
                <Thermometer size={12} style={{ display: "inline-block", marginRight: "2px", opacity: 0.7 }} />
                {temp.toFixed(1)}
                <span className="hud-unit">°C</span>
              </span>
            </div>
            {/* LIGHT PENETRATION */}
            <div className="hud-item">
              <span className="hud-label">LIGHT</span>
              <span className="hud-value">
                <Sun size={12} style={{ display: "inline-block", marginRight: "2px", opacity: 0.7, color: "#fdd835" }} />
                {light.toFixed(0)}
                <span className="hud-unit">%</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
