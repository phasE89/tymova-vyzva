"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { House, Medal, MessagesSquare, Trophy, UserRound } from "lucide-react";
import config from "@/vyzva.config";
import type { PlayerState, SameState } from "@/lib/types";
import { api, ApiError, guestMode, message, setGuestMode } from "@/lib/client";
import { FEED, PASS } from "@/lib/motif";
import { playerStats } from "@/lib/scoring";
import { timeToReload } from "@/lib/new-version";
import { playSound } from "@/lib/sound";
import { loadDraft, saveDraft, sendWaiting } from "@/lib/training-draft";
import { GameContext, type GameView } from "./game-context";
import { BadgeCard, NewBadges } from "./BadgeCard";
import { Crest } from "./Crest";
import { Home } from "./Home";
import { Kabina } from "./Kabina";
import { Album } from "./Album";
import { Login } from "./Login";
import { Mascot } from "./mascot";
import { useFreshPasses } from "./Passes";
import { PlayerCard } from "./PlayerCard";
import { Profile } from "./Profile";
import { Rankings } from "./Rankings";
import { codeFromLink } from "./TeamCode";
import { Meter } from "./ui";
import "./frame.css";

const REFRESH_MS = 20_000;
const tabs = [
  ["domu", "Domů", House, Home],
  ["kabina", FEED.name, MessagesSquare, Kabina],
  ["zebricek", "Žebříček", Trophy, Rankings],
  ["odznaky", "Odznaky", Medal, Album],
  ["profil", "Profil", UserRound, Profile],
] as const;
const tabFromAddress = () => tabs.find(([id]) => "#" + id === location.hash)?.[0] ?? "domu";

export default function Game({ session }: { session: "player" | "guest" | null }) {
  /** undefined: not known yet; null: nobody is signed in. */
  const [s, setS] = useState<PlayerState | null | undefined>(session ? undefined : null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<string>("domu");
  const [card, setCard] = useState<{ player: string } | null>(null);
  const [badge, setBadge] = useState<{ code: string; owner?: string } | null>(null);
  const [won, setWon] = useState<string[]>([]);
  /** The state on the screen: the server is told its mark and sends nothing when it still holds. */
  const shown = useRef<PlayerState | null>(null);
  const newest = useRef(0);
  const reading = useRef(0);
  const touched = useRef(0);
  const known = useRef<{ player: string; codes: Set<string> } | null>(null);

  const refresh = useCallback(async () => {
    // Only the answer to the newest question counts: a slow older one must not bring old numbers back.
    const id = ++newest.current;
    reading.current++;
    try {
      const data = await api<PlayerState | SameState>("/api/state" + (shown.current ? "?rev=" + encodeURIComponent(shown.current.rev) : ""));
      if (id !== newest.current) return;
      setError("");
      if (timeToReload(data.version, touched.current)) location.reload();
      if ("same" in data) return;
      setS(shown.current = data);
      // A badge that was not here a moment ago has just been won, whatever earned it.
      const before = known.current?.player === data.me.id ? known.current.codes : null;
      const fresh = before ? data.badges.map(b => b.code).filter(code => !before.has(code)) : [];
      if (fresh.length) setWon(waiting => [...waiting, ...fresh]);
      known.current = { player: data.me.id, codes: new Set(data.badges.map(b => b.code)) };
    } catch (e) {
      if (id !== newest.current) return;
      if (e instanceof ApiError && e.status === 401) {
        if (guestMode()) void api("/api/guest/logout", {}).catch(() => {});
        setGuestMode(false);
        setS(shown.current = null);
        setError("");
      } else setError(message(e));
    } finally {
      reading.current--;
    }
  }, []);

  useEffect(() => {
    setGuestMode(session === "guest");
    if (session) {
      void codeFromLink().catch(() => {}); // Kept for the day this device signs out.
      void refresh();
    }
    const follow = () => { setTab(tabFromAddress()); setCard(null); scrollTo(0, 0); };
    follow();
    addEventListener("hashchange", follow);
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => removeEventListener("hashchange", follow);
  }, [session, refresh]);

  const uid = s?.me.id;
  useEffect(() => {
    if (!uid) return;
    const read = () => { if (!document.hidden && !reading.current) void refresh(); };
    // The home screen sends a waiting training by itself.
    const online = () => { if (tabFromAddress() === "domu") read(); else void sendWaiting(uid, "").then(read); };
    const back = () => { if (!document.hidden) touched.current = 0; read(); };
    const touch = () => { touched.current = Date.now(); };
    const timer = setInterval(read, REFRESH_MS);
    document.addEventListener("visibilitychange", back);
    addEventListener("online", online);
    addEventListener("pointerdown", touch, true);
    addEventListener("keydown", touch, true);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", back);
      removeEventListener("online", online);
      removeEventListener("pointerdown", touch, true);
      removeEventListener("keydown", touch, true);
    };
  }, [uid, refresh]);

  const home = () => { history.replaceState(null, "", location.pathname); setTab("domu"); scrollTo(0, 0); };
  async function logout() {
    if (!s) return;
    await sendWaiting(s.me.id, s.today);
    await api("/api/logout", { expected_player_id: s.me.id });
    if (!loadDraft(s.me.id, s.today).requestId) saveDraft(s.me.id, null);
    // The coach came in from the administration and goes back there.
    if (s.coach_entry) return location.assign("/admin");
    newest.current++;
    known.current = null;
    setGuestMode(false);
    setWon([]);
    setS(shown.current = null);
    home();
  }
  async function entered() {
    home();
    setS(undefined);
    await refresh();
  }

  const game: GameView | null = s ? {
    s, refresh, logout,
    showPlayer(id) {
      if (id === s.me.id) location.hash = "profil";
      else { playSound("otocka", { volume: .5 }); setCard({ player: id }); }
    },
    showBadge(code, owner) { playSound("odznak", { volume: .6 }); setBadge({ code, owner }); },
    found(secret) {
      if (s.guest || s.deeds[secret]) return;
      playSound("objev");
      api("/api/deed", { id: secret, expected_player_id: s.me.id }).then(refresh, () => {});
    },
  } : null;
  const fresh = useFreshPasses(s, tab === "profil");
  const today = s && (s.rankings.find(p => p.id === uid)?.stats ?? playerStats(s.logs, s.settings, s.today)).today;
  const Screen = tabs.find(([id]) => id === tab)![3];

  if (s === null) return <Login onLogin={entered} />;
  return <div className="shell">
    <a className="skip" href="#obsah" onClick={event => { event.preventDefault(); document.getElementById("obsah")?.focus(); }}>Přejít na obsah</a>
    {s?.guest && <p className="guest-line">Své dítě najdete dole v Žebříčku, klepněte na jeho jméno. Nic se neukládá.
      <button type="button" onClick={() => logout().catch(e => setError(message(e)))}>Odejít</button></p>}
    {s?.coach_entry && <p className="guest-line">Zkoušíš hru, tvoje body se týmu nepočítají.
      <button type="button" onClick={() => logout().catch(e => setError(message(e)))}>Zpět do správy</button></p>}
    <header className="game-head">
      <Crest size={38} />
      <p className="head-name"><strong>{s?.me.name ?? config.name}</strong><span>{s?.settings.team_name ?? config.team}</span></p>
      {s && <nav className="tabs" aria-label="Hlavní navigace" data-mascot-ground>
        {tabs.map(([id, label, Icon]) => <a key={id} href={"#" + id} aria-current={tab === id ? "page" : undefined}>
          <span className="tab-icon"><Icon aria-hidden="true" />
            {id === "profil" && fresh > 0 && <b className="tab-count" aria-label={`nové ${PASS.counts[1]}: ${fresh}`}>{fresh}</b>}</span>
          <span>{label}</span>
        </a>)}
      </nav>}
      {s && today && !s.guest && <div className="head-today">
        <p>Dnes <strong>{today.points}</strong> / {s.settings.daily_point_cap} b.</p>
        <Meter label="Dnešní body" value={today.points} max={s.settings.daily_point_cap} />
      </div>}
    </header>
    {error && <p className="error page-error" role="alert">{error} <button type="button" onClick={() => void refresh()}>Zkusit znovu</button></p>}
    {!game ? !error && <p className="empty" role="status">Načítám výzvu…</p> : <GameContext.Provider value={game}>
      <main id="obsah" tabIndex={-1} className={"page page-" + tab}><Screen key={game.s.me.id} /></main>
      {card && <PlayerCard key={card.player} id={card.player} onClose={() => setCard(null)} />}
      {badge && <BadgeCard key={badge.code} {...badge} onClose={() => setBadge(null)} />}
      {won.length > 0 && !badge && <NewBadges codes={won} onClose={() => setWon([])} />}
    </GameContext.Provider>}
    {config.features.mascot && <Mascot />}
  </div>;
}
