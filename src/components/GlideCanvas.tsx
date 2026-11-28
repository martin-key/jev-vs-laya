"use client";

import { useEffect, useRef } from "react";
import { GATE_W, GLIDER_RADIUS, GLIDER_X, type GlideState } from "@/lib/games/glide";

/** Canvas renderer for one Glide world: dusk sky, rock spires, paper glider. */
export function GlideCanvas({ state, color }: { state: GlideState; color: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const { width: W, height: H } = state;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#0b0d1c");
    sky.addColorStop(0.65, "#1a1433");
    sky.addColorStop(1, "#2b1a2e");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Parallax stars.
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    for (let i = 0; i < 40; i++) {
      const x = (((i * 97) % W) - state.distance * 0.1 + W * 10) % W;
      const y = (i * 53) % (H * 0.6);
      ctx.fillRect(x, y, i % 3 === 0 ? 1.5 : 1, i % 3 === 0 ? 1.5 : 1);
    }

    // Distant hills.
    ctx.fillStyle = "rgba(255,255,255,0.04)";
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 8) {
      const wx = x + state.distance * 0.3;
      ctx.lineTo(x, H - 40 - Math.sin(wx / 70) * 14 - Math.sin(wx / 23) * 5);
    }
    ctx.lineTo(W, H);
    ctx.fill();

    // Rock spires with a glowing rim in the engine colour.
    for (const g of state.gates) {
      const rock = ctx.createLinearGradient(g.x, 0, g.x + GATE_W, 0);
      rock.addColorStop(0, "#1c1f2e");
      rock.addColorStop(1, "#11131d");
      ctx.fillStyle = rock;
      ctx.fillRect(g.x, 0, GATE_W, g.gapTop);
      ctx.fillRect(g.x, g.gapBottom, GATE_W, H - g.gapBottom);
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(g.x, g.gapTop - 3, GATE_W, 3);
      ctx.fillRect(g.x, g.gapBottom, GATE_W, 3);
      ctx.globalAlpha = 0.12;
      ctx.fillRect(g.x, g.gapTop, GATE_W, g.gapBottom - g.gapTop);
      ctx.globalAlpha = 1;
    }

    // Glider: a paper plane tilted by its vertical speed.
    const angle = Math.max(-0.6, Math.min(0.8, state.vy / 600));
    ctx.save();
    ctx.translate(GLIDER_X, state.y);
    ctx.rotate(angle);
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    ctx.fillStyle = "#f4f4fb";
    ctx.beginPath();
    ctx.moveTo(GLIDER_RADIUS + 6, 0);
    ctx.lineTo(-GLIDER_RADIUS, -GLIDER_RADIUS + 1);
    ctx.lineTo(-GLIDER_RADIUS + 5, 0);
    ctx.lineTo(-GLIDER_RADIUS, GLIDER_RADIUS - 1);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(GLIDER_RADIUS + 6, 0);
    ctx.lineTo(-GLIDER_RADIUS + 5, 0);
    ctx.stroke();
    ctx.restore();

    if (!state.alive) {
      ctx.fillStyle = "rgba(6,7,11,0.55)";
      ctx.fillRect(0, 0, W, H);
    }
  }, [state, color]);

  return (
    <div className="relative">
      <canvas
        ref={ref}
        className="border-line w-full rounded-2xl border"
        style={{ aspectRatio: `${state.width} / ${state.height}` }}
      />
      {!state.alive && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-center">
          <p className="text-lg font-semibold">Crashed</p>
          <p className="text-muted text-sm">
            {state.deathReason} · {state.score} gaps
          </p>
        </div>
      )}
    </div>
  );
}
