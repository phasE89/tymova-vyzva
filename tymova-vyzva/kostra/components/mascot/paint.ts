import { draw, VIEW, type Sheet } from "./puppet";
import type { Frame } from "./motion";

/** Gives the canvas as many pixels as it needs for `scale` CSS pixels per unit and returns its pen. */
function fit(canvas: HTMLCanvasElement, scale: number, width: number) {
  const ratio = Math.min(3, Math.max(1, devicePixelRatio || 1)), k = scale * ratio, w = Math.ceil(width * ratio), h = Math.ceil((VIEW.up + VIEW.down) * k);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  return { pen: canvas.getContext("2d")!, k };
}
export function paint(canvas: HTMLCanvasElement, scale: number, sheet: Sheet, f: Frame, mirrored: boolean, paper?: (g: CanvasRenderingContext2D) => void, width = 2 * VIEW.side * scale) {
  const { pen, k } = fit(canvas, scale, width);
  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.clearRect(0, 0, canvas.width, canvas.height);
  pen.setTransform(k * f.face * (mirrored ? -1 : 1), 0, 0, k, canvas.width / 2, VIEW.up * k);
  if (paper) { paper(pen); pen.translate(0, f.y); }
  draw(pen, sheet, f.pose, { ball: f.ball, height: -f.y });
}

