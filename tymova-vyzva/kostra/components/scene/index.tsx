"use client";

import { useRef, type CSSProperties } from "react";
import { scene } from "@/lib/motif";
import type { SceneSound, Toy } from "@/lib/sceny";
import * as moves from "./moves";
import "./scene.css";

// The place above the training form. The picture has no toys in it; every toy is a separate picture placed here, so
// it can move. Which place it is, its toys and the badges hidden in them are in lib/sceny.ts.

const file = (image: string) => `/art/${scene.folder}/${image}.webp`;
const STREAK = 5000; // taps further apart than this do not add up

export function Scene({ onSecret, onSound, className }: { onSecret?: (id: string) => void; onSound?: (name: SceneSound) => void; className?: string }) {
  const taps = useRef<Record<string, { count: number; last: number }>>({});
  function tap(toy: Toy, picture: HTMLElement) {
    const now = performance.now(), before = taps.current[toy.id], count = before && now - before.last < STREAK ? before.count + 1 : 1;
    const secret = scene.secrets.find(s => s.id === toy.id), done = !!secret && count >= secret.taps;
    taps.current[toy.id] = { count: done ? 0 : count, last: now };
    onSound?.(toy.sound);
    if (toy.id === "lampa") picture.toggleAttribute("data-off", done || !picture.hasAttribute("data-off"));
    let score = false;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const field = picture.closest(".scene")!;
      score = done && !!toy.goal && field.clientWidth > field.clientHeight * 1.1;
      const duration = score ? moves.GOAL_MS : toy.ms;
      const move = done && toy.found && (score || !toy.goal) ? toy.found : toy.move;
      moves.play(picture, moves[move], duration);
      const net = field.querySelector(".scene-net i");
      if (score && net) moves.play(net, moves.net, duration);
      const shadow = picture.parentElement?.querySelector(".toy-shadow");
      if (shadow) {
        shadow.getAnimations().forEach(a => a.cancel());
        // On snow a shadow without its ball is easy to see: it leaves and comes back with it.
        shadow.animate(score ? [{ opacity: .75 }, { opacity: 0, offset: .14 }, { opacity: 0, offset: .8 }, { opacity: .75, offset: .94 }, { opacity: .75 }]
          : [{ opacity: .75 }, { opacity: .18, offset: .35 }, { opacity: .75, offset: .63 }, { opacity: .75 }], duration);
      }
    }
    if (score) window.setTimeout(() => onSecret?.(toy.id), moves.REVEAL);
    else if (done) onSecret?.(toy.id);
  }
  return <div className={"scene " + (className ?? "")}>
    <div className="scene-stage" style={{ "--ground": scene.ground } as CSSProperties}>
      <img className="scene-back" src={file("pozadi")} alt="" draggable={false} />
      {scene.net && <span className="scene-net" aria-hidden="true" style={{ "--nx": scene.net[0], "--ny": scene.net[1], "--nw": scene.net[2], "--nh": scene.net[3], "--back": `url(${file("pozadi")})` } as CSSProperties}><i /></span>}
      {scene.post && <img className="scene-post" src={file(scene.post)} alt="" draggable={false} />}
      {scene.toys.map(toy => <button key={toy.id} type="button" className={"scene-toy scene-" + toy.id + (toy.high ? " high" : "")} aria-label={toy.name} style={{
        "--x": toy.x, "--y": toy.y, "--w": toy.w, "--tx": toy.tall?.x ?? toy.x, "--ty": toy.tall?.y ?? toy.y, "--picture": `url(${file(toy.image)})`,
      } as CSSProperties} onClick={e => tap(toy, e.currentTarget.firstElementChild as HTMLElement)}>
        <span className="toy-picture" style={{ transformOrigin: toy.pivot }}>
          <img src={file(toy.image)} alt="" draggable={false} />
        </span>
        {toy.hook && <img className="lamp-hook" src={file(toy.image)} alt="" draggable={false} />}
        {toy.shadow && <span className="toy-shadow" />}
      </button>)}
    </div>
  </div>;
}
