"use client";
import { useEffect, useRef, useState } from "react";
import { Gift } from "lucide-react";
import config from "@/vyzva.config";
import { byMotif } from "@/lib/motif";
import { api } from "@/lib/client";
import { playSound } from "@/lib/sound";
import { useGame } from "./game-context";
import { Show } from "./mascot/Show";
import { Dialog } from "./ui";
import "./party.css";

// Only the local development sample may preview an unearned cup. Never record a preview as a deed.
export const previewParty = () => process.env.NODE_ENV === "development" && typeof location !== "undefined" &&
  ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname) && new URLSearchParams(location.search).get("oslava") === "1";

/** The celebration behind the cup: the coach's message, confetti, a tune, the dancing mascot and a prize card. */
export function Party({ sign, onClose }: { sign: string; onClose: () => void }) {
  const { s, refresh } = useGame();
  const { headline, message, prize } = config.party;
  const [turned, setTurned] = useState(false);
  const noted = useRef(!!s.deeds.party || !!s.guest);

  useEffect(() => {
    if (!noted.current && !previewParty()) {
      noted.current = true;
      // The coach sees who has opened it. A lost request goes again with the next opening.
      api("/api/party", { expected_player_id: s.me.id }).then(refresh, () => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per opening
  }, []);

  return <Dialog label={headline} className="party" onClose={onClose}>
    {close => <>
      <h2>{headline}</h2>
      <div className={"party-stage" + byMotif("", " podium")}><Show /></div>
      <div className="party-message">{message.map(line => <p key={line}>{line}</p>)}<p className="party-sign">{sign}</p></div>
      {prize && <button type="button" className={"prize" + (turned ? " turned" : "")} aria-live="polite"
        onClick={() => { if (!turned) playSound("odmena"); setTurned(true); }}>
        {turned ? <><strong>{prize.title}</strong><span>{prize.text}</span></> : <><Gift aria-hidden="true" /><strong>Otoč kartu s odměnou</strong></>}
      </button>}
      <button type="button" className="main-button" onClick={close}>Zavřít</button>
    </>}
  </Dialog>;
}
