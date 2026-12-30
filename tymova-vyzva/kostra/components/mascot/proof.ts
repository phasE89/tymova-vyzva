// Development contact sheets. The camera follows the ankle origin. The ruler moves with the ground.
import { BEAT_MS } from "@/lib/sound";
import { dancing, show as perform } from "./dance";
import { acts, dodge, type Frame } from "./acts";
import { draw, loadSheet, stand } from "./puppet";

type Row = [string, (t: number) => Frame, number, number];
export async function proof(canvas: HTMLCanvasElement) {
  const params = new URLSearchParams(location.search);
  const sheet = await loadSheet(), stage = { spot: 60, w: 440 };
  const away = dodge({ pose: stand(), x: 110, y: 0, face: 1 }, 1);
  const rows: Row[] = [...acts, away].map(act => {
    const stop = act.kind === "stop", run = act.name === "probehne s micem";
    const start = stop ? 1190 : run ? 740 : act.kind === "pass" && act !== away ? 2700 : 0;
    const end = stop ? act.ms(stage) - 1100 : run ? 1470 : start ? 3950 : act === away ? 1550 : act.ms(stage);
    return [act.name, t => act.frame(t, stage), start, end];
  });
  const visits = rows.length;
  rows.push(["nástup", dancing, 0, 1000], ["tanec", dancing, 1000, 5000], ["kopy", dancing, 5000, 9000], ["křídla", dancing, 9000, 13000], ["dvojskok", dancing, 13000, 17000]);
  ["hlava","letadlo","volej"].forEach((name, which) => {
    const start = 1100, from = dancing(start);
    rows.push([name, t => perform(start + t, { which, start, from }), 0, 1000]);
  });
  const names = params.get("list")?.split(",");
  const minute = Array.from({ length: 16 }, (_, i): Row =>
    [`×${i + 1}`, dancing, (2.5 + 8 * i) * BEAT_MS, (9.5 + 8 * i) * BEAT_MS]);
  const show = names?.[0] === "minuta" ? minute : names?.[0] === "akty" ? rows.slice(0, visits)
    : names ? rows.filter(([name]) => names.includes(name)) : rows;
  const cols = Math.min(24, Math.max(2, Number(params.get("n")) || 10)), size = params.get("k") === "2" ? 2 : 1;
  const w = 154, h = 176;
  canvas.width = w * cols * size; canvas.height = h * show.length * size;
  const g = canvas.getContext("2d")!;
  g.scale(size, size);
  show.forEach(([name, frame, start, end], i) => {
    for (let j = 0; j < cols; j++) {
      const t = Math.round(Number(params.get("od") ?? start) + j * Number(params.get("po") ?? (end - start) / (cols - 1)));
      const f = frame(t);
      g.save(); g.translate(w * j, h * i);
      g.beginPath(); g.rect(0, 0, w, h); g.clip();
      g.fillStyle = (i+j)%2 ? "#e4ece4" : "#eef3e9"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#16375b"; g.font = "11px sans-serif"; g.fillText(name + "   " + t, 4, 12);
      g.translate(w / 2, h - 10);
      g.fillStyle = "#94aba2"; g.fillRect(-w / 2, 0, w, .6);
      for (let x = -100 - f.x % 20; x < w; x += 20) g.fillRect(x, 0, 1, 5);
      g.translate(0, f.y); g.scale(f.face, 1);
      draw(g, sheet, f.pose, { height: -f.y, ball: f.ball });
      g.restore();
    }
  });
  canvas.parentElement!.style.cssText = "position:absolute;overflow:visible";
  canvas.style.opacity = "1";
  canvas.className = "proof";
}
