"use client";
import { useState, type FormEvent } from "react";
import { api, ApiError, message } from "@/lib/client";
import { coach } from "@/lib/words";

// The coach may lock the game with one code for the whole team (/admin). A device is asked for it once; whoever is
// already signed in is not asked at all.
export const asksForCode = (e: unknown) => e instanceof ApiError && e.code === "team_code";

/** The coach's link carries the code, /?kod=ABC234. It is sent and leaves the address, so nobody copies it further. */
export async function codeFromLink() {
  const link = location.href, address = new URL(link), kod = address.searchParams.get("kod");
  if (!kod) return;
  address.searchParams.delete("kod");
  history.replaceState(null, "", address);
  try { await api("/api/tym", { kod }); }
  catch (e) {
    // It never reached the server: the next try needs it again.
    if (e instanceof ApiError && !e.status) history.replaceState(null, "", link);
    throw e;
  }
}

export function TeamCode({ refused = "", onDone }: { refused?: string; onDone: () => Promise<unknown> }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState(refused);
  const [busy, setBusy] = useState(false);
  async function send(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await api("/api/tym", { kod: code });
      await onDone();
    } catch (e) { setError(message(e)); }
    finally { setBusy(false); }
  }
  return <form className="entry-form" onSubmit={send}>
    <h2>Zadej kód týmu</h2>
    <label>Najdeš ho ve zprávě od {coach.of}.
      <input name="kod" type="text" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={code}
        onChange={event => setCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))} /></label>
    {error && <p className="error" role="alert">{error}</p>}
    <button className="main-button" type="submit" disabled={busy || code.length < 6}>{busy ? "Ověřuju…" : "Pokračovat"}</button>
  </form>;
}
