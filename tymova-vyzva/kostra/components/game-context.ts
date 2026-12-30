"use client";
import { createContext, useContext } from "react";
import { badgeInfo } from "@/lib/badges";
import { patch } from "@/lib/motif";
import type { PlayerState } from "@/lib/types";

/** What every screen of the game shares: the latest state and the cards that open over any screen. */
export interface GameView {
  s: PlayerState;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
  /** A teammate's card; one's own name leads to the profile. */
  showPlayer: (id: string) => void;
  /** A badge's card. `owner`: whose badge it is, when not one's own. */
  showBadge: (code: string, owner?: string) => void;
  /** Stores a secret the player has just found; a known one does nothing. */
  found: (secret: string) => void;
}
export const GameContext = createContext<GameView | null>(null);
export const useGame = () => useContext(GameContext)!;

/** Badges as this player may see them: a secret one stays secret until the player has found it too. */
export function useBadges() {
  const held = new Set(useGame().s.badges.map(b => b.code));
  const shown = (code: string) => {
    const badge = badgeInfo(code);
    return badge?.secret && !held.has(code)
      ? { ...badge, title: "Tajný odznak", description: "Zkus ho najít taky. Nápověda čeká v Odznacích.", art: patch("tajny-nalez") } : badge;
  };
  return (codes: readonly string[]) => codes.map(shown).filter(badge => badge !== undefined);
}
