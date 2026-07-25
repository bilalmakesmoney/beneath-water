"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface VideoScrubberProps {
  onProgressUpdate: (progress: number) => void;
  onLoadingComplete: () => void;
}

export default function VideoScrubber({ onProgressUpdate, onLoadingComplete }: VideoScrubberProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [isCached, setIsCached] = useState(false);
  
  // Storage for three video frame sequences (using HTMLCanvasElement for stable caching)
  const cachedFrames1Ref = useRef<HTMLCanvasElement[]>([]);
  const cachedFrames2Ref = useRef<HTMLCanvasElement[]>([]);
  const cachedFrames3Ref = useRef<HTMLCanvasElement[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Create offscreen video elements for decoding
    const video1 = document.createElement("video");
    video1.muted = true;
    video1.playsInline = true;
    video1.preload = "auto";

    const video2 = document.createElement("video");
    video2.muted = true;
    video2.playsInline = true;
    video2.preload = "auto";

    const video3 = document.createElement("video");
    video3.muted = true;
    video3.playsInline = true;
    video3.preload = "auto";

    let animFrameId: number;
    let scrollTriggerInstance: ScrollTrigger | undefined;
    let objectUrl1: string | undefined;
    let objectUrl2: string | undefined;
    let objectUrl3: string | undefined;

    // Decoding and caching routine for all three videos
    const loadAndCacheAllVideos = async () => {
      try {
        // 1. Fetch all videos fully into RAM in parallel
        const [res1, res2, res3] = await Promise.all([
          fetch("/assets/video1.mp4"),
          fetch("/assets/video2.mp4"),
          fetch("/assets/video3.mp4")
        ]);

        if (!res1.ok || !res2.ok || !res3.ok) throw new Error("Failed to load video assets");

        const [blob1, blob2, blob3] = await Promise.all([res1.blob(), res2.blob(), res3.blob()]);
        objectUrl1 = URL.createObjectURL(blob1);
        objectUrl2 = URL.createObjectURL(blob2);
        objectUrl3 = URL.createObjectURL(blob3);

        video1.src = objectUrl1;
        video2.src = objectUrl2;
        video3.src = objectUrl3;

        // 2. Wait for metadata on all three
        await Promise.all([
          new Promise((resolve) => {
            if (video1.readyState >= 1) resolve(null);
            else video1.addEventListener("loadedmetadata", () => resolve(null), { once: true });
          }),
          new Promise((resolve) => {
            if (video2.readyState >= 1) resolve(null);
            else video2.addEventListener("loadedmetadata", () => resolve(null), { once: true });
          }),
          new Promise((resolve) => {
            if (video3.readyState >= 1) resolve(null);
            else video3.addEventListener("loadedmetadata", () => resolve(null), { once: true });
          })
        ]);

        const duration1 = video1.duration;
        const duration2 = video2.duration;
        const duration3 = video3.duration;
        if (!duration1 || !duration2 || !duration3 || isNaN(duration1) || isNaN(duration2) || isNaN(duration3)) return;

        // Cache 60 frames per stage (180 total)
        const framesPerStage = 60;
        const tempFrames1: HTMLCanvasElement[] = [];
        const tempFrames2: HTMLCanvasElement[] = [];
        const tempFrames3: HTMLCanvasElement[] = [];

        // Set main canvas size to match the native video resolution
        const width = video1.videoWidth || 1280;
        const height = video1.videoHeight || 720;
        canvas.width = width;
        canvas.height = height;

        // 3. Cache Video 1 Frames (Stage 1: 0% to 33% Loading)
        for (let i = 0; i < framesPerStage; i++) {
          const time = (i / (framesPerStage - 1)) * duration1;
          video1.currentTime = time;

          await new Promise((resolve) => {
            const onSeeked = () => {
              video1.removeEventListener("seeked", onSeeked);
              resolve(null);
            };
            video1.addEventListener("seeked", onSeeked);
          });

          // Snapshot frame to individual static canvas
          const frameCanvas = document.createElement("canvas");
          frameCanvas.width = width;
          frameCanvas.height = height;
          const frameCtx = frameCanvas.getContext("2d");
          if (frameCtx) {
            frameCtx.drawImage(video1, 0, 0, width, height);
          }
          tempFrames1.push(frameCanvas);

          setLoadingProgress(Math.round(((i + 1) / (framesPerStage * 3)) * 100));
        }

        // 4. Cache Video 2 Frames (Stage 2: 33% to 66% Loading)
        for (let i = 0; i < framesPerStage; i++) {
          const time = (i / (framesPerStage - 1)) * duration2;
          video2.currentTime = time;

          await new Promise((resolve) => {
            const onSeeked = () => {
              video2.removeEventListener("seeked", onSeeked);
              resolve(null);
            };
            video2.addEventListener("seeked", onSeeked);
          });

          const frameCanvas = document.createElement("canvas");
          frameCanvas.width = width;
          frameCanvas.height = height;
          const frameCtx = frameCanvas.getContext("2d");
          if (frameCtx) {
            frameCtx.drawImage(video2, 0, 0, width, height);
          }
          tempFrames2.push(frameCanvas);

          setLoadingProgress(Math.round(((framesPerStage + i + 1) / (framesPerStage * 3)) * 100));
        }

        // 5. Cache Video 3 Frames (Stage 3: 66% to 100% Loading)
        for (let i = 0; i < framesPerStage; i++) {
          const time = (i / (framesPerStage - 1)) * duration3;
          video3.currentTime = time;

          await new Promise((resolve) => {
            const onSeeked = () => {
              video3.removeEventListener("seeked", onSeeked);
              resolve(null);
            };
            video3.addEventListener("seeked", onSeeked);
          });

          const frameCanvas = document.createElement("canvas");
          frameCanvas.width = width;
          frameCanvas.height = height;
          const frameCtx = frameCanvas.getContext("2d");
          if (frameCtx) {
            frameCtx.drawImage(video3, 0, 0, width, height);
          }
          tempFrames3.push(frameCanvas);

          setLoadingProgress(Math.round(((framesPerStage * 2 + i + 1) / (framesPerStage * 3)) * 100));
        }

        cachedFrames1Ref.current = tempFrames1;
        cachedFrames2Ref.current = tempFrames2;
        cachedFrames3Ref.current = tempFrames3;
        setIsCached(true);
        onLoadingComplete();

        // 6. Initialize scroll renderer
        initScrollRenderer(tempFrames1, tempFrames2, tempFrames3);
      } catch (error) {
        console.error("Failed to decode stage videos:", error);
      }
    };

    const initScrollRenderer = (frames1: HTMLCanvasElement[], frames2: HTMLCanvasElement[], frames3: HTMLCanvasElement[]) => {
      const container = containerRef.current;
      if (!container || !canvas) return;

      let targetProgress = 0;
      let currentProgress = 0;
      let driftTime = 0;

      // Handle High-DPI canvas resizing
      const resizeCanvas = () => {
        const dpr = window.devicePixelRatio || 1;
        canvas.width = window.innerWidth * dpr;
        canvas.height = window.innerHeight * dpr;
      };

      resizeCanvas();
      window.addEventListener("resize", resizeCanvas);

      // ScrollTrigger for total page height
      scrollTriggerInstance = ScrollTrigger.create({
        trigger: container,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => {
          targetProgress = self.progress;
        },
      });

      // Butter-smooth render loop
      const tick = () => {
        // Continuous water current drift bobbing
        driftTime += 0.006;
        const swayX = Math.sin(driftTime) * 18;
        const swayY = Math.cos(driftTime * 1.3) * 12;
        const swayRotate = Math.sin(driftTime * 0.75) * 0.5;

        canvas.style.transform = `scale(1.08) translate3d(${swayX}px, ${swayY}px, 0) rotate(${swayRotate}deg)`;

        // Lerp progress for smooth catch-up
        currentProgress += (targetProgress - currentProgress) * 0.055;
        onProgressUpdate(currentProgress);

        // Frame index calculations
        const frameIndex1 = Math.min(
          frames1.length - 1,
          Math.max(0, Math.floor((currentProgress / 0.33) * frames1.length))
        );
        const frameIndex2 = Math.min(
          frames2.length - 1,
          Math.max(0, Math.floor(((currentProgress - 0.33) / 0.33) * frames2.length))
        );
        const frameIndex3 = Math.min(
          frames3.length - 1,
          Math.max(0, Math.floor(((currentProgress - 0.66) / 0.34) * frames3.length))
        );

        const currentFrame1 = frames1[frameIndex1];
        const currentFrame2 = frames2[frameIndex2];
        const currentFrame3 = frames3[frameIndex3];

        // Draw helper
        const drawFrameToCanvas = (frame: HTMLCanvasElement, opacity: number) => {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.globalAlpha = opacity;

          const canvasWidth = canvas.width;
          const canvasHeight = canvas.height;
          const imgWidth = frame.width;
          const imgHeight = frame.height;

          const canvasRatio = canvasWidth / canvasHeight;
          const imgRatio = imgWidth / imgHeight;

          let drawWidth = canvasWidth;
          let drawHeight = canvasHeight;
          let offsetX = 0;
          let offsetY = 0;

          if (canvasRatio > imgRatio) {
            drawHeight = canvasWidth / imgRatio;
            offsetY = (canvasHeight - drawHeight) / 2;
          } else {
            drawWidth = canvasHeight * imgRatio;
            offsetX = (canvasWidth - drawWidth) / 2;
          }

          ctx.drawImage(frame, offsetX, offsetY, drawWidth, drawHeight);
        };

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Cross-fade window triggers
        if (currentProgress < 0.30) {
          if (currentFrame1) drawFrameToCanvas(currentFrame1, 1.0);
        } else if (currentProgress < 0.36) {
          const opacity2 = (currentProgress - 0.30) / 0.06;
          if (currentFrame1) drawFrameToCanvas(currentFrame1, 1.0);
          if (currentFrame2) drawFrameToCanvas(currentFrame2, opacity2);
        } else if (currentProgress < 0.63) {
          if (currentFrame2) drawFrameToCanvas(currentFrame2, 1.0);
        } else if (currentProgress < 0.69) {
          const opacity3 = (currentProgress - 0.63) / 0.06;
          if (currentFrame2) drawFrameToCanvas(currentFrame2, 1.0);
          if (currentFrame3) drawFrameToCanvas(currentFrame3, opacity3);
        } else {
          if (currentFrame3) drawFrameToCanvas(currentFrame3, 1.0);
        }

        ctx.globalAlpha = 1.0;
        animFrameId = requestAnimationFrame(tick);
      };

      tick();

      return () => {
        window.removeEventListener("resize", resizeCanvas);
      };
    };

    loadAndCacheAllVideos();

    // Cleanup resources
    return () => {
      if (scrollTriggerInstance) scrollTriggerInstance.kill();
      cancelAnimationFrame(animFrameId);
      
      if (objectUrl1) URL.revokeObjectURL(objectUrl1);
      if (objectUrl2) URL.revokeObjectURL(objectUrl2);
      if (objectUrl3) URL.revokeObjectURL(objectUrl3);

      cachedFrames1Ref.current = [];
      cachedFrames2Ref.current = [];
      cachedFrames3Ref.current = [];
    };
  }, [onProgressUpdate]);

  return (
    <div ref={containerRef} className="scroll-height-container" style={{ height: "1200vh" }}>
      <div className="video-viewport">
        {/* Main interactive Canvas */}
        <canvas
          ref={canvasRef}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: isCached ? "block" : "none",
            filter: "contrast(1.08) brightness(0.96) saturate(1.15)", // Graded colors
          }}
        />

        {/* Cinematic Radial Vignette */}
        <div 
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            background: "radial-gradient(circle, rgba(2, 8, 19, 0.05) 50%, rgba(2, 8, 19, 0.75) 100%)",
            pointerEvents: "none",
            zIndex: 3
          }}
        />
        
        {/* Loading / Decoding Screen */}
        {!isCached && (
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              background: "var(--bg-deep)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 10,
              fontFamily: "var(--font-mono)",
              gap: "1.25rem",
              padding: "2rem"
            }}
          >
            {/* Custom spinner */}
            <div
              style={{
                width: "48px",
                height: "48px",
                border: "3px solid rgba(0, 240, 255, 0.1)",
                borderTopColor: "var(--accent-cyan)",
                borderRadius: "50%",
                animation: "spin-dial 1s linear infinite",
                boxShadow: "0 0 10px rgba(0, 240, 255, 0.2)"
              }}
            ></div>
            
            <div style={{ textAlign: "center" }}>
              <div style={{ color: "var(--accent-cyan)", letterSpacing: "0.2em", fontSize: "0.85rem", fontWeight: "bold" }}>
                DECODING MULTI-STAGE DATAFRAMES
              </div>
              <div style={{ color: "rgba(255,255,255,0.4)", fontSize: "0.7rem", marginTop: "0.5rem", letterSpacing: "0.1em" }}>
                LOADING KELP CHANNELS INTO GPU MEMORY
              </div>
            </div>

            {/* Progress Bar */}
            <div style={{ width: "200px", height: "4px", backgroundColor: "rgba(255,255,255,0.1)", borderRadius: "2px", overflow: "hidden", position: "relative" }}>
              <div 
                style={{
                  width: `${loadingProgress}%`,
                  height: "100%",
                  backgroundColor: "var(--accent-cyan)",
                  boxShadow: "0 0 8px var(--accent-cyan)",
                  transition: "width 0.1s ease-out"
                }}
              />
            </div>
            <span style={{ color: "var(--fg-light)", fontSize: "0.8rem", letterSpacing: "0.1em" }}>
              {loadingProgress}%
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
