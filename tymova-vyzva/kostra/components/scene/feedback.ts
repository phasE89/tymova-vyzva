import { useLayoutEffect, useState, type MouseEvent } from "react";
import "../motion.css";

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Restart just the feedback. Neither the hit area nor the playing drill is replaced.
export function countTap(event: MouseEvent) {
  const button = (event.target as Element).closest("button.more, button.less");
  if (!button || button.matches(":disabled") || reduced()) return;
  const more = button.classList.contains("more");
  const amount = event.currentTarget.querySelector(".amount");
  const cap = button.firstElementChild!;
  for (const el of [amount, cap]) el?.getAnimations().forEach(a => a.cancel());
  cap.animate([{ transform: "translateY(2px) scale(.9)" }, { transform: "scale(1.05)" }, { transform: "none" }], 170);
  amount?.animate([{ transform: more ? "translateY(3px) scale(.91)" : "translateY(-3px)" },
    { transform: more ? "translateY(-2px) scale(1.16)" : "translateY(2px) scale(.88)", offset: .36 },
    { transform: "none" }], { duration: 210, easing: "ease-out" });
}

export function reaction(node: HTMLSpanElement | null) {
  if (!node || reduced()) return;
  node.animate([{ transform: "scale(.78) rotate(-8deg)" }, { transform: "translateY(-5px) scale(1.16) rotate(4deg)" },
    { transform: "none" }], { duration: 270, easing: "ease-out" });
}

// A fast refresh can deliver the new total and a badge before the flying point gets there.
export function afterPoints(run: () => void, pause = 0) {
  const receipt = document.querySelector<HTMLElement>(".receipt[data-flight]");
  const delay = Number(receipt?.dataset.flight) + pause - performance.now();
  if (delay > 0 && !reduced()) {
    const timer = window.setTimeout(run, delay);
    return () => clearTimeout(timer);
  }
  run();
}

export function useLandedTotal(total: number) {
  const [shown, setShown] = useState(total);
  useLayoutEffect(() => afterPoints(() => setShown(total)), [total]);
  return shown;
}

// Keep the entire destination above the fixed tabs, even for a multi-line receipt.
export function sendPoints(receipt: HTMLElement | null) {
  if (!receipt || !(Number(receipt.dataset.gain) > 0)) return;
  const goal = document.querySelector(".goal-top");
  const target = goal?.querySelector(".cup img");
  if (!target || !goal) return;
  const tabs = document.querySelector("[data-mascot-ground]")?.getBoundingClientRect();
  const bottom = tabs && tabs.top > innerHeight / 2 ? tabs.top : innerHeight;
  // The road with the rewards comes along when the confirmation can stay on the screen.
  const road = goal.parentElement!.querySelector(".goal-road")!.getBoundingClientRect().bottom + 24 - bottom;
  const overflow = Math.max(goal.getBoundingClientRect().bottom + 18 - bottom, Math.min(road, receipt.getBoundingClientRect().top - 16));
  if (overflow > 0) window.scrollBy({ top: Math.ceil(overflow), behavior: "instant" });
  if (reduced()) return;
  const a = receipt.getBoundingClientRect(), b = target.getBoundingClientRect();
  const x = b.left + b.width / 2 - (a.left + a.width * .72), y = b.top + b.height / 2 - a.bottom;
  receipt.dataset.flight = String(performance.now() + 445);
  receipt.style.setProperty("--dx", x + "px");
  receipt.style.setProperty("--dy", y + "px");
  const pulse = target.animate([{ transform: "none" }, { transform: "scale(1.14) rotate(-5deg)" }, { transform: "none" }],
    { duration: 230, delay: 415, easing: "ease-out" });
  return () => pulse.cancel();
}

// The cup is often below the fold when the last training is saved.
export function welcomeCup(button: HTMLButtonElement | null) {
  if (!button || reduced()) return;
  const view = new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio < .45) return;
    button.dataset.welcome = "";
    view.disconnect();
  }, { threshold: .45, rootMargin: "0px 0px -64px" });
  view.observe(button);
  return () => view.disconnect();
}
