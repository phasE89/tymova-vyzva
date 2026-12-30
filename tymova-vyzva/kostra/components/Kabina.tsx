"use client";
import { useEffect, useState } from "react";
import type { FeedEvent, FeedPage } from "@/lib/types";
import { api, message } from "@/lib/client";
import { FEED } from "@/lib/motif";
import { useGame } from "./game-context";
import { mainEvent, Post } from "./Post";
import "./kabina.css";

const older = (a: FeedEvent, b: FeedEvent) => a.created_at < b.created_at || (a.created_at === b.created_at && a.id < b.id);

/** The newest page comes with every refresh; older pages the player opened stay under it. */
function join(head: FeedPage, shown: FeedPage): FeedPage {
  const last = head.events.at(-1);
  // Everything fits on the first page, or so much is new that the pages no longer meet: start from the head again.
  if (!last || !head.next_cursor || !shown.events.some(e => e.id === last.id || older(last, e))) return head;
  const rest = shown.events.filter(e => older(e, last));
  return rest.length ? { events: [...head.events, ...rest], next_cursor: shown.next_cursor } : head;
}

const HOUR = 3_600_000;
/** What one saved training caused (points, a full day, badges) is one post. So are the badges a player won within an
 *  hour with nothing else in between. */
export function posts(events: FeedEvent[]): FeedEvent[][] {
  const groups: FeedEvent[][] = [];
  for (const event of events) {
    const group = groups.at(-1), first = group?.[0];
    const apart = first ? Math.abs(Date.parse(first.created_at) - Date.parse(event.created_at)) : 0;
    if (first && event.player_id && first.player_id === event.player_id
      && apart < ([...group!, event].every(e => e.kind === "badge") ? HOUR : 1500)
      && !(event.kind === "training" && group.some(e => e.kind === "training"))) group.push(event);
    else groups.push([event]);
  }
  return groups;
}

export function Kabina() {
  const { s } = useGame();
  const [feed, setFeed] = useState<FeedPage>(s);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { setFeed(shown => join(s, shown)); }, [s]);

  async function more() {
    if (busy || !feed.next_cursor) return;
    setBusy(true);
    setError("");
    try {
      const page = await api<FeedPage>("/api/feed?cursor=" + encodeURIComponent(feed.next_cursor));
      setFeed(shown => ({ events: [...shown.events, ...page.events.filter(e => !shown.events.some(old => old.id === e.id))], next_cursor: page.next_cursor }));
    } catch (e) { setError(message(e)); }
    finally { setBusy(false); }
  }

  return <section className="kabina">
    <h1>{FEED.name}</h1>
    {!feed.events.length && <p className="empty">Zatím je tu ticho. První zapsaný trénink se objeví tady.</p>}
    <div className="posts">{posts(feed.events).map(group => <Post key={mainEvent(group).id} group={group} />)}</div>
    {error && <p className="error" role="alert">{error}</p>}
    {feed.next_cursor && <button type="button" className="more-button" disabled={busy} onClick={() => void more()}>{busy ? "Načítám…" : "Starší příspěvky"}</button>}
  </section>;
}
