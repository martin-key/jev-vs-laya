"use client";

import { useEffect, useRef } from "react";
import type { SnakeState } from "@/lib/games/snake";

/** Canvas renderer for one Snake board. */
export function SnakeBoard({ state, color }: { state: SnakeState; color: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const px = 420;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = px * dpr;
    canvas.height = px * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cell = px / state.size;

    ctx.fillStyle = "#0a0c14";
    ctx.fillRect(0, 0, px, px);
    for (let y = 0; y < state.size; y++)
      for (let x = 0; x < state.size; x++) {
        ctx.fillStyle = (x + y) % 2 ? "rgba(255,255,255,0.018)" : "rgba(255,255,255,0.035)";
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }

    // Apple: glowing orb.
    const fx = (state.food.x + 0.5) * cell;
    const fy = (state.food.y + 0.5) * cell;
    const glow = ctx.createRadialGradient(fx, fy, 0, fx, fy, cell);
    glow.addColorStop(0, "rgba(245,181,68,0.55)");
    glow.addColorStop(1, "rgba(245,181,68,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(fx - cell, fy - cell, cell * 2, cell * 2);
    ctx.fillStyle = "#f5b544";
    ctx.beginPath();
    ctx.arc(fx, fy, cell * 0.28, 0, Math.PI * 2);
    ctx.fill();

    // Body, fading toward the tail.
    const n = state.body.length;
    state.body.forEach((p, i) => {
      const t = 1 - i / Math.max(1, n);
      ctx.globalAlpha = 0.35 + 0.65 * t;
      ctx.fillStyle = color;
      const inset = i === 0 ? 1.5 : 3;
      roundRect(ctx, p.x * cell + inset, p.y * cell + inset, cell - inset * 2, cell - inset * 2, cell * 0.28);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // Eyes on the head.
    const h = state.body[0];
    ctx.fillStyle = "#06070b";
    const eye = (ox: number, oy: number) => {
      ctx.beginPath();
      ctx.arc((h.x + ox) * cell, (h.y + oy) * cell, cell * 0.08, 0, Math.PI * 2);
      ctx.fill();
    };
    const EYES: Record<typeof state.direction, [number, number][]> = {
      right: [
        [0.68, 0.33],
        [0.68, 0.67],
      ],
      left: [
        [0.32, 0.33],
        [0.32, 0.67],
      ],
      up: [
        [0.33, 0.32],
        [0.67, 0.32],
      ],
      down: [
        [0.33, 0.68],
        [0.67, 0.68],
      ],
    };
    EYES[state.direction].forEach(([ox, oy]) => eye(ox, oy));

    if (!state.alive) {
      ctx.fillStyle = "rgba(6,7,11,0.6)";
      ctx.fillRect(0, 0, px, px);
    }
  }, [state, color]);

  return (
    <div className="relative">
      <canvas ref={ref} className="border-line aspect-square w-full rounded-2xl border" />
      {!state.alive && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-center">
          <p className="text-lg font-semibold">Game over</p>
          <p className="text-muted text-sm">
            {state.deathReason} · {state.score} apples
          </p>
        </div>
      )}
    </div>
  );
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
