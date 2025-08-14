"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Pipe = {
  x: number;
  width: number;
  gapTopY: number;
  gapBottomY: number;
  hasScored: boolean;
};

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);

  const [isRunning, setIsRunning] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [birdImg, setBirdImg] = useState<HTMLImageElement | null>(null);
  const [pipeImg, setPipeImg] = useState<HTMLImageElement | null>(null);
  const birdObjectUrlRef = useRef<string | null>(null);
  const pipeObjectUrlRef = useRef<string | null>(null);

  // Game constants
  const game = useMemo(
    () => ({
      width: 420,
      height: 680,
      gravity: 0.15,
      jumpVelocity: -5.25,
      pipeSpeed: 1.9,
      pipeGap: 150,
      pipeWidth: 68,
      minTopMargin: 70,
      spawnDistance: 240,
      birdX: 120,
      birdRadius: 16,
      groundHeight: 80,
    }),
    []
  );

  // Mutable refs for game state (to avoid re-renders during animation)
  const birdYRef = useRef<number>(game.height / 2);
  const birdVelYRef = useRef<number>(0);
  const pipesRef = useRef<Pipe[]>([]);

  const resetGameState = useCallback(() => {
    setScore(0);
    setIsGameOver(false);
    birdYRef.current = game.height / 2;
    birdVelYRef.current = 0;
    pipesRef.current = [];
  }, [game.height]);

  // Preload optional default images from /public if available
  useEffect(() => {
    const b = new Image();
    b.onload = () => setBirdImg(b);
    b.onerror = () => {};
    b.src = "/bird.jpg";

    const p = new Image();
    p.onload = () => setPipeImg(p);
    p.onerror = () => {};
    p.src = "/pipe.jpg";
  }, []);

  // Load/save best score
  useEffect(() => {
    try {
      const raw = localStorage.getItem("flappy_best");
      if (raw) setBestScore(parseInt(raw, 10) || 0);
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("flappy_best", String(bestScore));
    } catch {}
  }, [bestScore]);

  const jump = useCallback(() => {
    if (!isRunning && !isGameOver) {
      // Start from idle with an initial jump
      setIsRunning(true);
    }
    if (isGameOver) return;
    birdVelYRef.current = game.jumpVelocity;
  }, [game.jumpVelocity, isGameOver, isRunning]);

  const spawnPipe = useCallback(() => {
    const maxTop = game.height - game.groundHeight - game.pipeGap - game.minTopMargin;
    const topY = Math.floor(
      game.minTopMargin + Math.random() * Math.max(0, maxTop - game.minTopMargin)
    );
    pipesRef.current.push({
      x: game.width,
      width: game.pipeWidth,
      gapTopY: topY,
      gapBottomY: topY + game.pipeGap,
      hasScored: false,
    });
  }, [game.groundHeight, game.height, game.pipeGap, game.pipeWidth, game.width, game.minTopMargin]);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      // Background sky
      ctx.fillStyle = "#87CEEB";
      ctx.fillRect(0, 0, game.width, game.height);

      // Ground
      ctx.fillStyle = "#e2d39c";
      ctx.fillRect(0, game.height - game.groundHeight, game.width, game.groundHeight);

      // Pipes
      for (const p of pipesRef.current) {
        const bottomHeight = game.height - p.gapBottomY - game.groundHeight;
        if (pipeImg && pipeImg.complete && pipeImg.naturalWidth > 0) {
          // Top pipe (flip vertically)
          ctx.save();
          ctx.translate(p.x, p.gapTopY);
          ctx.scale(1, -1);
          ctx.drawImage(pipeImg, 0, 0, p.width, p.gapTopY);
          ctx.restore();

          // Bottom pipe (normal)
          ctx.drawImage(pipeImg, p.x, p.gapBottomY, p.width, bottomHeight);
        } else {
          // Fallback: simple rectangles
          ctx.fillStyle = "#2ecc71";
          ctx.fillRect(p.x, 0, p.width, p.gapTopY);
          ctx.fillRect(p.x, p.gapBottomY, p.width, bottomHeight);
          ctx.strokeStyle = "#1e824c";
          ctx.lineWidth = 3;
          ctx.strokeRect(p.x + 1.5, 1.5, p.width - 3, p.gapTopY - 3);
          ctx.strokeRect(p.x + 1.5, p.gapBottomY + 1.5, p.width - 3, bottomHeight - 3);
        }
      }

      // Bird (image if available, else draw simple bird)
      const birdSize = game.birdRadius * 2;
      if (birdImg && birdImg.complete && birdImg.naturalWidth > 0) {
        ctx.drawImage(
          birdImg,
          game.birdX - birdSize / 2,
          birdYRef.current - birdSize / 2,
          birdSize,
          birdSize
        );
      } else {
        ctx.beginPath();
        ctx.arc(game.birdX, birdYRef.current, game.birdRadius, 0, Math.PI * 2);
        ctx.fillStyle = "#f39c12";
        ctx.fill();
        ctx.strokeStyle = "#c87f0a";
        ctx.lineWidth = 3;
        ctx.stroke();

        // Eye
        ctx.beginPath();
        ctx.arc(game.birdX + 6, birdYRef.current - 4, 3, 0, Math.PI * 2);
        ctx.fillStyle = "#fff";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(game.birdX + 7, birdYRef.current - 4, 1.2, 0, Math.PI * 2);
        ctx.fillStyle = "#333";
        ctx.fill();

        // Beak
        ctx.fillStyle = "#e67e22";
        ctx.beginPath();
        ctx.moveTo(game.birdX + game.birdRadius - 2, birdYRef.current);
        ctx.lineTo(game.birdX + game.birdRadius + 8, birdYRef.current - 4);
        ctx.lineTo(game.birdX + game.birdRadius + 8, birdYRef.current + 4);
        ctx.closePath();
        ctx.fill();
      }

      // Score text
      ctx.fillStyle = "#222";
      ctx.font = "bold 28px system-ui, -apple-system, Segoe UI, Roboto";
      ctx.textAlign = "left";
      ctx.fillText(`Score: ${score}`, 16, 40);
      ctx.textAlign = "right";
      ctx.fillText(`Best: ${bestScore}`, game.width - 16, 40);
    },
    [bestScore, game.birdRadius, game.birdX, game.groundHeight, game.height, game.width, pipeImg, score, birdImg]
  );

  const step = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      // Physics
      birdVelYRef.current += game.gravity;
      birdYRef.current += birdVelYRef.current;

      // Spawn pipes
      if (
        pipesRef.current.length === 0 ||
        pipesRef.current[pipesRef.current.length - 1].x < game.width - game.spawnDistance
      ) {
        spawnPipe();
      }

      // Move pipes and check for scoring
      for (const pipe of pipesRef.current) {
        pipe.x -= game.pipeSpeed;
        if (!pipe.hasScored && pipe.x + pipe.width < game.birdX - game.birdRadius) {
          pipe.hasScored = true;
          setScore((s) => s + 1);
        }
      }

      // Remove off-screen pipes
      pipesRef.current = pipesRef.current.filter((p) => p.x + p.width > 0);

      // Collision detection
      const topCollision = birdYRef.current - game.birdRadius <= 0;
      const groundY = game.height - game.groundHeight;
      const bottomCollision = birdYRef.current + game.birdRadius >= groundY;

      let pipeCollision = false;
      for (const p of pipesRef.current) {
        const withinX = game.birdX + game.birdRadius > p.x && game.birdX - game.birdRadius < p.x + p.width;
        if (withinX) {
          const inGap = birdYRef.current - game.birdRadius > p.gapTopY && birdYRef.current + game.birdRadius < p.gapBottomY;
          if (!inGap) {
            pipeCollision = true;
            break;
          }
        }
      }

      if (topCollision || bottomCollision || pipeCollision) {
        // End game
        setIsGameOver(true);
        setIsRunning(false);
        setBestScore((b) => Math.max(b, score));
        return;
      }

      draw(ctx);

      animationRef.current = requestAnimationFrame(() => step(ctx));
    },
    [draw, game.birdRadius, game.birdX, game.groundHeight, game.gravity, game.height, game.pipeSpeed, game.spawnDistance, score, spawnPipe]
  );

  // Main game loop controller
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Fit canvas to fixed game size (CSS will scale it responsively)
    canvas.width = game.width;
    canvas.height = game.height;
    draw(ctx);

    if (isRunning && !isGameOver) {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      animationRef.current = requestAnimationFrame(() => step(ctx));
    }

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [draw, game.height, game.width, isGameOver, isRunning, step]);

  // Redraw when images change while paused/idle
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    draw(ctx);
  }, [birdImg, pipeImg, draw]);

  // Controls: space/arrow/touch/click
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        if (isGameOver) return;
        jump();
      } else if (e.code === "KeyP") {
        e.preventDefault();
        if (!isGameOver) setIsRunning((r) => !r);
      } else if (e.code === "Enter" && isGameOver) {
        e.preventDefault();
        resetGameState();
        setIsRunning(true);
      }
    };
    window.addEventListener("keydown", onKey, { passive: false });
    return () => window.removeEventListener("keydown", onKey as EventListener);
  }, [isGameOver, jump, resetGameState]);

  const onCanvasPointer = useCallback(() => {
    if (isGameOver) return;
    jump();
  }, [isGameOver, jump]);

  const onRestart = useCallback(() => {
    resetGameState();
    setIsRunning(true);
  }, [resetGameState]);

  const onUploadBird = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (birdObjectUrlRef.current) URL.revokeObjectURL(birdObjectUrlRef.current);
    const url = URL.createObjectURL(file);
    birdObjectUrlRef.current = url;
    const img = new Image();
    img.onload = () => setBirdImg(img);
    img.src = url;
  }, []);

  const onUploadPipe = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (pipeObjectUrlRef.current) URL.revokeObjectURL(pipeObjectUrlRef.current);
    const url = URL.createObjectURL(file);
    pipeObjectUrlRef.current = url;
    const img = new Image();
    img.onload = () => setPipeImg(img);
    img.src = url;
  }, []);

  useEffect(() => {
    return () => {
      if (birdObjectUrlRef.current) URL.revokeObjectURL(birdObjectUrlRef.current);
      if (pipeObjectUrlRef.current) URL.revokeObjectURL(pipeObjectUrlRef.current);
    };
  }, []);

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center gap-6 p-6">
      <div className="relative" style={{ width: "min(92vw, 420px)" }}>
        <canvas
          ref={canvasRef}
          className="block w-full h-auto rounded-xl shadow-[0_8px_24px_rgba(0,0,0,0.12)] bg-[var(--background)]"
          onClick={onCanvasPointer}
          onTouchStart={onCanvasPointer}
        />

        {!isRunning && !isGameOver && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
            <div className="rounded-xl bg-white/80 dark:bg-black/50 backdrop-blur p-5 border border-black/10 dark:border-white/10 w-full">
              <p className="text-xl font-semibold mb-2">Flappy Loriel</p>
              <p className="text-sm opacity-80">Tap or press Space/ArrowUp to flap.</p>
              <p className="text-sm opacity-80">Press P to pause.</p>
              <button
                className="mt-4 inline-flex items-center justify-center rounded-lg bg-foreground text-background px-4 py-2 text-sm font-medium hover:opacity-90"
                onClick={() => setIsRunning(true)}
              >
                Start
              </button>
            </div>
          </div>
        )}

        {isGameOver && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
            <div className="rounded-xl bg-white/85 dark:bg-black/60 backdrop-blur p-6 border border-black/10 dark:border-white/10 w-full">
              <p className="text-2xl font-bold mb-1">Game Over</p>
              <p className="text-sm opacity-80">Score: {score} · Best: {Math.max(bestScore, score)}</p>
              <div className="mt-4 flex items-center justify-center gap-3">
                <button
                  className="inline-flex items-center justify-center rounded-lg bg-foreground text-background px-4 py-2 text-sm font-medium hover:opacity-90"
                  onClick={onRestart}
                >
                  Play again
                </button>
              </div>
            </div>
          </div>
        )}

        {isRunning && !isGameOver && (
          <div className="absolute top-2 right-2">
            <button
              aria-label="Pause"
              className="rounded-md bg-black/10 dark:bg-white/10 text-xs px-2 py-1 hover:opacity-80"
              onClick={() => setIsRunning(false)}
            >
              Pause
            </button>
          </div>
        )}
      </div>

      {/* 
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        <label className="cursor-pointer rounded-lg border border-black/10 dark:border-white/15 px-3 py-1.5 text-xs hover:bg-black/5 dark:hover:bg-white/5">
          Upload bird
          <input type="file" accept="image/*" className="hidden" onChange={onUploadBird} />
        </label>
        <button
          className="rounded-lg border border-black/10 dark:border-white/15 px-3 py-1.5 text-xs hover:bg-black/5 dark:hover:bg-white/5"
          onClick={() => setBirdImg(null)}
        >
          Reset bird
        </button>
        <label className="cursor-pointer rounded-lg border border-black/10 dark:border-white/15 px-3 py-1.5 text-xs hover:bg-black/5 dark:hover:bg-white/5">
          Upload pipe
          <input type="file" accept="image/*" className="hidden" onChange={onUploadPipe} />
        </label>
        <button
          className="rounded-lg border border-black/10 dark:border-white/15 px-3 py-1.5 text-xs hover:bg-black/5 dark:hover:bg-white/5"
          onClick={() => setPipeImg(null)}
        >
          Reset pipe
        </button>
      </div> */}
      
      <div className="text-xs opacity-70">Controls: Space/ArrowUp to flap · P to pause</div>
    </div>
  );
}
