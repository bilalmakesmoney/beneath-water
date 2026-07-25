"use client";

import React, { useState, useRef, useCallback } from "react";
import dynamic from "next/dynamic";
import VideoScrubber from "../components/VideoScrubber";
import ExpeditionLog from "../components/ExpeditionLog";
import HelmetVisor from "../components/HelmetVisor";
import { Volume2, VolumeX } from "lucide-react";

// Load React Three Fiber 3D particle canvas dynamically with SSR disabled to prevent hydration errors
const UnderwaterParticles = dynamic(
  () => import("../components/UnderwaterParticles"),
  { ssr: false }
);

// Load Custom Water Cursor dynamically
const CustomCursor = dynamic(
  () => import("../components/CustomCursor"),
  { ssr: false }
);

interface TargetPoint {
  id: string;
  label: string;
  species: string;
  x: string;
  y: string;
  stageRange: [number, number]; // Active scroll progress boundaries
  confidence: string;
}

const TARGETS: TargetPoint[] = [
  {
    id: "dolphin",
    label: "DELPHINUS DELPHIS",
    species: "Common Dolphin",
    x: "72%",
    y: "32%",
    stageRange: [0.0, 0.30],
    confidence: "99.4%"
  },
  {
    id: "coral",
    label: "LOPHELIA PERTUSA",
    species: "Deep Water Coral",
    x: "28%",
    y: "56%",
    stageRange: [0.36, 0.63],
    confidence: "95.1%"
  },
  {
    id: "kelp",
    label: "MACROCYSTIS PYRIFERA",
    species: "Giant Kelp",
    x: "65%",
    y: "64%",
    stageRange: [0.69, 0.95],
    confidence: "98.2%"
  }
];

export default function Home() {
  const [progress, setProgress] = useState(0);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [activeTarget, setActiveTarget] = useState<TargetPoint | null>(null);

  // Web Audio Node references
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioNodeRef = useRef<HTMLAudioElement | null>(null);
  const filterNodeRef = useRef<BiquadFilterNode | null>(null);

  // --- VOLUMETRIC GOD RAYS (Fade out as we sink) ---
  const raysOpacity = Math.max(0, 0.75 - progress * 1.8);

  // --- STAGE 01 TYPOGRAPHY OPACITIES ---
  const title1Opacity = Math.max(0, 1 - progress * 5.5);
  const title1Scale = 1 + progress * 0.08;

  // --- STAGE 02 TYPOGRAPHY OPACITIES ---
  let title2Opacity = 0;
  if (progress >= 0.35 && progress <= 0.40) {
    title2Opacity = (progress - 0.35) / 0.05;
  } else if (progress > 0.40 && progress <= 0.56) {
    title2Opacity = 1;
  } else if (progress > 0.56 && progress <= 0.62) {
    title2Opacity = 1 - (progress - 0.56) / 0.06;
  }
  const title2Scale = 1.05 - (progress - 0.33) * 0.05;

  // --- STAGE 03 TYPOGRAPHY OPACITIES ---
  let title3Opacity = 0;
  if (progress >= 0.68 && progress <= 0.74) {
    title3Opacity = (progress - 0.68) / 0.06;
  } else if (progress > 0.74 && progress <= 0.85) {
    title3Opacity = 1;
  } else if (progress > 0.85 && progress <= 0.95) {
    title3Opacity = 1 - (progress - 0.85) / 0.10;
  }
  const title3Scale = 1.05 - (progress - 0.66) * 0.05;

  // --- TELEMETRY READOUTS ---
  let currentDepth = 0;
  if (progress <= 0.33) {
    currentDepth = (progress / 0.33) * 10.0;
  } else if (progress <= 0.66) {
    currentDepth = 10.0 + ((progress - 0.33) / 0.33) * 190.0;
  } else {
    currentDepth = 200.0 + ((progress - 0.66) / 0.34) * 800.0;
  }

  const latSec = (42.12 + progress * 1.45).toFixed(2);
  const lngSec = (15.54 - progress * 1.12).toFixed(2);

  // --- WEB AUDIO API HANDLERS ---
  const handleProgressUpdate = useCallback((newProgress: number) => {
    setProgress(newProgress);

    // Muffle audio dynamically using lowpass filter as the user scrolls deeper
    if (filterNodeRef.current && audioContextRef.current) {
      const ctx = audioContextRef.current;
      const freq = Math.max(180, 20000 * Math.pow(0.008, newProgress));
      filterNodeRef.current.frequency.setValueAtTime(freq, ctx.currentTime);
    }
  }, []);

  const toggleAudio = useCallback(() => {
    try {
      if (!audioNodeRef.current) {
        const audio = new Audio("/assets/surface_ambient.mp3");
        audio.loop = true;
        audio.volume = 0.45;
        audioNodeRef.current = audio;

        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioContextClass();
        audioContextRef.current = ctx;

        const source = ctx.createMediaElementSource(audio);
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        
        const initialFreq = Math.max(180, 20000 * Math.pow(0.008, progress));
        filter.frequency.setValueAtTime(initialFreq, ctx.currentTime);

        source.connect(filter);
        filter.connect(ctx.destination);
        filterNodeRef.current = filter;
      }

      const audio = audioNodeRef.current;
      const ctx = audioContextRef.current;

      if (isPlayingAudio) {
        audio.pause();
        setIsPlayingAudio(false);
      } else {
        if (ctx && ctx.state === "suspended") {
          ctx.resume();
        }
        audio.play().catch((err) => console.log("Audio play blocked", err));
        setIsPlayingAudio(true);
      }
    } catch (error) {
      console.error("Failed to toggle Web Audio stream:", error);
    }
  }, [progress, isPlayingAudio]);

  // Synthesize double beep target locking sound
  const playTargetLockChirp = () => {
    try {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = audioContextRef.current || new AudioCtxClass();
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      const now = ctx.currentTime;
      const playBeep = (time: number) => {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(1050, time);
        gainNode.gain.setValueAtTime(0.15, time);
        gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        osc.start(time);
        osc.stop(time + 0.12);
      };

      playBeep(now);
      playBeep(now + 0.10); // Swift double chirp
    } catch (error) {
      console.error("Failed to synthesize Lock Chirp:", error);
    }
  };

  // Synthesize Submarine Sonar Ping sound
  const playSonarPing = useCallback(() => {
    try {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = audioContextRef.current || new AudioCtxClass();
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(850, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 1.5);

      gainNode.gain.setValueAtTime(0.35, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.7);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 1.8);

      // Check for targets locked to current scroll stage range
      const candidate = TARGETS.find(
        (t) => progress >= t.stageRange[0] && progress <= t.stageRange[1]
      );

      if (candidate) {
        // Trigger lock beep and marker after the radar ripple sweeps past it (700ms delay)
        setTimeout(() => {
          setActiveTarget(candidate);
          playTargetLockChirp();

          // Auto clear locks after 3.8s
          setTimeout(() => {
            setActiveTarget(null);
          }, 3800);
        }, 700);
      }
    } catch (error) {
      console.error("Failed to synthesize Sonar Ping sound:", error);
    }
  }, [progress]);

  return (
    <main className="main-wrapper" style={{ cursor: isLoaded ? "none" : "auto" }}>
      {/* Dynamic Water Cursor & Bubble Wake */}
      {isLoaded && <CustomCursor />}

      {/* Scroll-scrubbed Video Canvas Viewport */}
      <VideoScrubber 
        onProgressUpdate={handleProgressUpdate} 
        onLoadingComplete={() => setIsLoaded(true)} 
      />

      {isLoaded && (
        <>
          {/* Volumetric light ray sunlight beams */}
          <div className="god-rays" style={{ opacity: raysOpacity }} />

          {/* 3D Floating Plankton / Bubble system overlay */}
          <UnderwaterParticles scrollProgress={progress} />

          {/* Helmet HUD Visor border & controls */}
          <HelmetVisor progress={progress} onSonarPing={playSonarPing} />

          {/* Collapsible Mission Log Terminal drawer */}
          <ExpeditionLog progress={progress} />

          {/* Sonar Radar Target Bounding box locks */}
          {activeTarget && (
            <div
              style={{
                position: "fixed",
                left: activeTarget.x,
                top: activeTarget.y,
                transform: "translate(-50%, -50%)",
                zIndex: 14,
                pointerEvents: "none",
                fontFamily: "var(--font-mono)",
                color: "var(--accent-cyan)",
                textShadow: "0 0 10px rgba(0, 240, 255, 0.45)"
              }}
            >
              {/* Animated corner locking box */}
              <div className="target-bracket-lock"></div>
              
              {/* Locked Telemetry tag */}
              <div 
                style={{
                  position: "absolute",
                  top: "1.5rem",
                  left: "1.5rem",
                  whiteSpace: "nowrap",
                  fontSize: "0.6rem",
                  lineHeight: "1.45",
                  background: "var(--glass-bg)",
                  backdropFilter: "var(--glass-blur)",
                  border: "1px solid var(--glass-border)",
                  padding: "0.5rem 0.75rem",
                  borderRadius: "4px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.15rem",
                  boxShadow: "0 4px 15px rgba(2, 8, 19, 0.3)"
                }}
              >
                <div style={{ fontWeight: "bold", borderBottom: "1px solid rgba(0, 240, 255, 0.25)", paddingBottom: "0.2rem", marginBottom: "0.2rem", display: "flex", justifyContent: "space-between", gap: "1.5rem" }}>
                  <span className="sonar-blink">TARGET LOCK</span>
                  <span style={{ color: "#ff3e3e" }}>{activeTarget.confidence}</span>
                </div>
                <div>ID: {activeTarget.label}</div>
                <div style={{ color: "var(--fg-light)" }}>SPEC: {activeTarget.species}</div>
                <div style={{ color: "rgba(248, 250, 252, 0.5)", fontSize: "0.55rem" }}>COGNITIVE_SYS: SECURED</div>
              </div>
            </div>
          )}

          {/* Cinematic Center Title Sequence: STAGE 01 */}
          <div 
            className="cinematic-titles"
            style={{ 
              opacity: title1Opacity,
              transform: `translate(-50%, -50%) scale(${title1Scale})`,
              transition: "opacity 0.1s ease-out, transform 0.1s ease-out",
              pointerEvents: title1Opacity > 0.05 ? "auto" : "none"
            }}
          >
            <div className="titles-floating-wrapper">
              <h1 className="main-title">Beneath the water</h1>
              <p className="subtitle" style={{ marginTop: "1.25rem" }}>STAGE 01 / THE SURFACE</p>
            </div>
          </div>

          {/* Cinematic Center Title Sequence: STAGE 02 */}
          <div 
            className="cinematic-titles"
            style={{ 
              opacity: title2Opacity,
              transform: `translate(-50%, -50%) scale(${title2Scale})`,
              transition: "opacity 0.1s ease-out, transform 0.1s ease-out",
              pointerEvents: title2Opacity > 0.05 ? "auto" : "none"
            }}
          >
            <div className="titles-floating-wrapper">
              <h1 className="main-title">Coral Kingdom</h1>
              <p className="subtitle" style={{ marginTop: "1.25rem" }}>STAGE 02 / 10 — 200M</p>
            </div>
          </div>

          {/* Cinematic Center Title Sequence: STAGE 03 */}
          <div 
            className="cinematic-titles"
            style={{ 
              opacity: title3Opacity,
              transform: `translate(-50%, -50%) scale(${title3Scale})`,
              transition: "opacity 0.1s ease-out, transform 0.1s ease-out",
              pointerEvents: title3Opacity > 0.05 ? "auto" : "none"
            }}
          >
            <div className="titles-floating-wrapper">
              <h1 className="main-title">Kelp Forest</h1>
              <p className="subtitle" style={{ marginTop: "1.25rem" }}>STAGE 03 / 200 — 1000M</p>
            </div>
          </div>

          {/* Minimalist Horizontal Telemetry Footer */}
          <div 
            style={{
              position: "fixed",
              bottom: "2.5rem",
              left: "2.5rem",
              right: "2.5rem",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontFamily: "var(--font-mono)",
              fontSize: "0.7rem",
              color: "rgba(248, 250, 252, 0.4)",
              letterSpacing: "0.2em",
              zIndex: 10,
              pointerEvents: "none"
            }}
          >
            <div>LAT 20°31'{latSec}"N / LNG 154°48'{lngSec}"E</div>
            
            {/* Scroll Progress Timeline */}
            <div style={{ flex: 1, height: "1px", background: "rgba(248, 250, 252, 0.1)", margin: "0 2.5rem" }}>
              <div 
                style={{ 
                  width: `${progress * 100}%`, 
                  height: "100%", 
                  background: "var(--accent-cyan)", 
                  boxShadow: "0 0 10px var(--accent-cyan)",
                  transition: "width 0.1s ease-out" 
                }} 
              />
            </div>
            
            {/* Dynamic Depth Meter & Audio Control panel */}
            <div style={{ display: "flex", alignItems: "center", gap: "1.5rem" }}>
              {/* Ambient Mute Toggle widget */}
              <button
                onClick={toggleAudio}
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: isPlayingAudio ? "var(--accent-cyan)" : "rgba(248, 250, 252, 0.35)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  outline: "none",
                  pointerEvents: "auto",
                  transition: "color 0.3s ease",
                  padding: 0
                }}
                title={isPlayingAudio ? "Mute ambient audio" : "Unmute ambient audio"}
              >
                {isPlayingAudio ? <Volume2 size={14} className="sonar-blink" /> : <VolumeX size={14} />}
              </button>

              <div style={{ color: "var(--accent-cyan)", textShadow: "0 0 8px rgba(0, 240, 255, 0.3)" }}>
                DEPTH {currentDepth.toFixed(1)}M
              </div>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
