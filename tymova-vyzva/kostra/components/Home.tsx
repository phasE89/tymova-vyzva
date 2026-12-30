"use client";
import type { CSSProperties } from "react";
import config from "@/vyzva.config";
import { drills } from "@/lib/drills";
import { playSound } from "@/lib/sound";
import { useGame } from "./game-context";
import { Scene } from "./scene";
import { TeamGoal } from "./TeamGoal";
import { Training } from "./Training";
import "./home.css";

export function Home() {
  const { found } = useGame();
  return <div className="home" style={{ "--drills": drills.length } as CSSProperties}>
    <section className="home-scene" aria-label={config.name}>
      {config.features.scene && <Scene onSecret={found} onSound={name => playSound(name)} />}
      <h2 className="home-title">{config.name}</h2>
    </section>
    <Training />
    <TeamGoal />
  </div>;
}
