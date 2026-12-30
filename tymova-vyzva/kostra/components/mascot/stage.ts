import type { Act, Stage } from "./motion";

export const CONTROL = "button,a[href],input,textarea,select,summary,label,[role=button],[data-mascot-avoid]";
type Side = 1 | -1;
export interface Place {
  act: Act; side: Side; stage: Stage; scale: number; ground: number; width: number;
}

// Measure actual lines, including a wrapped score. A block's empty margin can still fit a visitor.
function obstacles(top: number, ground: number) {
  const boxes: DOMRect[] = [];
  function add(r: DOMRect) {
    if (r.width && r.height && r.bottom > top - 3 && r.top < ground) boxes.push(r);
  }
  for (const el of document.querySelectorAll(CONTROL)) add(el.getBoundingClientRect());
  const nodes = document.createTreeWalker(document.querySelector("main") ?? document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (nodes.nextNode()) {
    const node = nodes.currentNode;
    if (!node.textContent?.trim() || node.parentElement?.closest("script,style,.sr-only")) continue;
    range.selectNodeContents(node);
    for (const line of range.getClientRects()) add(line);
  }
  return boxes;
}

export function place(layer: HTMLElement, bag: Act[], preview: boolean): Place | undefined {
  const bar = document.querySelector("[data-mascot-ground]")?.getBoundingClientRect();
  const width = layer.clientWidth, height = layer.clientHeight;
  const ground = bar && bar.height && bar.top > height / 2 && bar.top < height ? bar.top : height;
  const full = parseFloat(getComputedStyle(layer).getPropertyValue("--mascot-size")) / 118;
  const boxes = obstacles(ground - 152 * full, ground);
  const cup = document.querySelector(".goal .cup img")?.getBoundingClientRect();
  const sides: Side[] = preview || Math.random() < .5 ? [1, -1] : [-1, 1];
  for (const act of bag) for (const scale of [full, full * .82]) {
    const below = act.kind === "below", pass = act.kind === "pass", edge = act.kind === "edge";
    const w = width / scale, top = ground - scale * (below ? 54 : edge ? 124 : 150);
    if (!preview && pass && act.ms({ w, spot: 0 }) > 9000) continue;
    for (const side of sides) {
      // Check the whole route, including an outstretched paw. Only the head can surface mid-screen.
      // In front of a cup, wave on the empty side of its handle.
      const nearWave = act.name === "zamava" && cup && cup.top < ground && cup.bottom > top &&
        (side === 1 ? cup.left : width - cup.right) < 155 * scale;
      const last = pass || edge ? 0 : below ? w - 34 : Math.min(w * .43, nearWave ? 60 : 110);
      for (let spot = pass || edge ? 0 : below ? 34 : Math.floor(last); spot >= 0 && spot <= last; spot += below ? 8 : -5) {
        if (!below && !pass && !edge && spot < 47) break;
        const lo = below ? spot - 32 : 0, hi = pass ? w : edge ? 60 : spot + (below ? 37 : 62);
        const left = (side === 1 ? lo : w - hi) * scale, right = (side === 1 ? hi : w - lo) * scale;
        if (!boxes.some(r => r.bottom > top - 3 && r.right > left - 4 && r.left < right + 4))
          return { act, side, stage: { w, spot, nearWave }, ground, scale, width };
      }
    }
  }
}
