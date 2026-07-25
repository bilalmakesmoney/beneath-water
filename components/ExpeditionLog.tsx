"use client";

import React, { useState, useEffect } from "react";
import { Terminal, ChevronRight, ChevronLeft } from "lucide-react";

interface LogEntry {
  id: number;
  triggerProgress: number;
  depth: string;
  timestamp: string;
  message: string;
}

const LOG_DATA: LogEntry[] = [
  {
    id: 1,
    triggerProgress: 0.0,
    depth: "0.0m",
    timestamp: "13:30:00",
    message: "Expedition drop-off initiated. GPS lock established: LAT 20°31'14\"N / LNG 154°48'22\"E. Water clarity high. Commencing descent."
  },
  {
    id: 2,
    triggerProgress: 0.33,
    depth: "10.0m",
    timestamp: "13:35:12",
    message: "Descending past the surface photic boundary. Entering the Coral Kingdom. Reef density high. System pressure reading at 2.0 atm."
  },
  {
    id: 3,
    triggerProgress: 0.66,
    depth: "200.0m",
    timestamp: "13:41:45",
    message: "Entering Kelp Forest canopy. Sunlight penetration dropping below critical 2% threshold. Auxiliary spotlights active. Ambient temperature: 18.2°C."
  }
];

function TypewriterText({ text, speed = 20 }: { text: string; speed?: number }) {
  const [displayedText, setDisplayedText] = useState("");

  useEffect(() => {
    let index = 0;
    setDisplayedText("");
    const interval = setInterval(() => {
      setDisplayedText((prev) => prev + text.charAt(index));
      index++;
      if (index >= text.length) {
        clearInterval(interval);
      }
    }, speed);
    return () => clearInterval(interval);
  }, [text, speed]);

  return <span>{displayedText}</span>;
}

export default function ExpeditionLog({ progress }: { progress: number }) {
  const [isOpen, setIsOpen] = useState(false);
  const [unlockedCount, setUnlockedCount] = useState(0);

  // Filter entries triggered by the current scroll depth
  const activeEntries = LOG_DATA.filter((entry) => progress >= entry.triggerProgress);

  useEffect(() => {
    if (activeEntries.length > unlockedCount) {
      setUnlockedCount(activeEntries.length);
      // Auto-open log panel when a new milestone triggers
      setIsOpen(true);
    }
  }, [activeEntries.length, unlockedCount]);

  return (
    <div 
      className={`log-panel ${isOpen ? "open" : ""}`}
      style={{
        position: "fixed",
        top: "50%",
        left: isOpen ? "0" : "-350px",
        transform: "translateY(-50%)",
        width: "350px",
        maxHeight: "65vh",
        background: "var(--glass-bg)",
        backdropFilter: "var(--glass-blur)",
        border: "1px solid var(--glass-border)",
        borderLeft: "none",
        borderRadius: "0 12px 12px 0",
        zIndex: 15,
        transition: "left 0.4s cubic-bezier(0.25, 1, 0.5, 1)",
        padding: "1.5rem",
        display: "flex",
        flexDirection: "column",
        gap: "1.25rem",
        boxShadow: "0 8px 32px rgba(2, 8, 19, 0.4), inset 0 0 20px rgba(0, 240, 255, 0.03)",
        fontFamily: "var(--font-mono)",
      }}
    >
      {/* Console Header */}
      <div 
        style={{ 
          display: "flex", 
          alignItems: "center", 
          gap: "0.5rem", 
          color: "var(--accent-cyan)", 
          borderBottom: "1px solid rgba(0, 240, 255, 0.15)", 
          paddingBottom: "0.6rem" 
        }}
      >
        <Terminal size={14} className="sonar-blink" />
        <span style={{ fontSize: "0.75rem", letterSpacing: "0.15em", fontWeight: "bold" }}>EXPEDITION LOG CONSOLE</span>
      </div>

      {/* Log Feed */}
      <div 
        style={{ 
          flex: 1, 
          overflowY: "auto", 
          display: "flex", 
          flexDirection: "column", 
          gap: "1.25rem", 
          paddingRight: "0.5rem" 
        }} 
        className="custom-scroll"
      >
        {activeEntries.length === 0 ? (
          <div style={{ color: "rgba(248, 250, 252, 0.3)", fontSize: "0.7rem", fontStyle: "italic", textAlign: "center", marginTop: "2rem" }}>
            Connecting to telemetry feed...
          </div>
        ) : (
          activeEntries.map((entry, index) => (
            <div 
              key={entry.id} 
              style={{ 
                display: "flex", 
                flexDirection: "column", 
                gap: "0.35rem", 
                fontSize: "0.7rem", 
                borderLeft: "2px solid var(--accent-cyan)", 
                paddingLeft: "0.75rem"
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", color: "var(--accent-cyan)", fontSize: "0.65rem", opacity: 0.65 }}>
                <span>LOG #{entry.id} @ {entry.timestamp}</span>
                <span>DEPTH: {entry.depth}</span>
              </div>
              <div style={{ color: "var(--fg-light)", lineHeight: "1.4" }}>
                {index === activeEntries.length - 1 ? (
                  <TypewriterText text={entry.message} />
                ) : (
                  <span>{entry.message}</span>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Slide Handle Tab */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          position: "absolute",
          top: "50%",
          right: "-32px",
          transform: "translateY(-50%)",
          width: "32px",
          height: "80px",
          background: "var(--glass-bg)",
          backdropFilter: "var(--glass-blur)",
          border: "1px solid var(--glass-border)",
          borderLeft: "none",
          borderRadius: "0 8px 8px 0",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--accent-cyan)",
          outline: "none",
          pointerEvents: "auto",
          boxShadow: "5px 0 15px rgba(2, 8, 19, 0.3)"
        }}
      >
        {isOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
      </button>
    </div>
  );
}
