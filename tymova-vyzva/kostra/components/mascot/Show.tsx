"use client";
import { useEffect, useRef } from "react";
import config from "@/vyzva.config";
import { BEAT_MS, partyClock, playSound } from "@/lib/sound";
import { portrait, show, tricks, type Trick } from "./dance";
import { paint } from "./paint";
import { loadSheet, VIEW } from "./puppet";

// A single burst on the same small canvas as the dancer. Keep the centre clear for the face.
function confetti(g: CanvasRenderingContext2D, beats: number) {
  const t = (beats - .44) / 3.25;
  if (t <= 0 || t >= 1) return;
  const { accent, paper, club } = config.colors;
  for (let i = 0; i < 54; i++) {
    const s = i % 2 ? -1 : 1, speed = (i * 17 % 31) / 31;
    const x = s * (52 + 39 * Math.sin(i * 7) * Math.sin(t * Math.PI) + 10 * Math.cos(i + t * 10));
    const y = -14 - (486 + speed * 209) * t + 765 * t * t;
    g.save(); g.translate(x, y); g.rotate(i + s * t * 8);
    g.fillStyle = [accent, paper, club][i % 3];
    g.fillRect(-1.7, -3, 3.4 * Math.cos(t * 14 + i), 6);
    g.restore();
  }
}

export function Show() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const tap = useRef(() => {});
  useEffect(() => {
    const clock = partyClock(), still = matchMedia("(prefers-reduced-motion: reduce)");
    const stage = canvas.current;
    if (!stage) return clock.close;
    let gone = false, frame = 0, which = 0, visible = true;
    let trick: Trick | undefined;
    let width = stage.clientWidth, scale = stage.clientHeight / (VIEW.up + VIEW.down);
    let redraw = () => {};
    loadSheet().then(sheet => {
      if (gone) return;
      redraw = () => {
        cancelAnimationFrame(frame);
        if (!visible || gone || document.hidden || !scale) return;
        const t = clock.elapsed();
        const f = still.matches ? trick ? tricks[trick.which % tricks.length](.44) : portrait() : show(t, trick);
        paint(stage, scale, sheet, f, false, g => { if (!still.matches) confetti(g, t / BEAT_MS); }, width);
        if (!still.matches) frame = requestAnimationFrame(redraw);
      };
      redraw();
    }, () => {});
    tap.current = () => {
      const start = clock.elapsed();
      trick = { which: which++, start, from: show(start, trick) };
      playSound(trick.which % 3 === 1 ? "pip" : "kop", { volume: .65 });
      redraw();
    };
    const resize = new ResizeObserver(([{ contentRect }]) => {
      width = contentRect.width;
      scale = contentRect.height / (VIEW.up + VIEW.down);
      redraw();
    });
    const view = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; redraw(); });
    view.observe(stage); resize.observe(stage);
    const update = () => redraw();
    still.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      gone = true; clock.close(); cancelAnimationFrame(frame); resize.disconnect(); view.disconnect();
      still.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return config.features.mascot
    ? <button type="button" className="party-dancer" aria-label="Jezevec předvede trik" onClick={() => tap.current()}>
      <canvas ref={canvas} className="mascot-dance" aria-hidden="true" />
    </button>
    : <img src="/art/pohar.webp" width="170" height="170" alt="" />;
}
