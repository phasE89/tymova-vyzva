import { cookies } from "next/headers";
import Game from "@/components/Game";
import { GUEST_COOKIE, PLAYER_COOKIE } from "@/lib/cookies";

export default async function Page() {
  const jar = await cookies();
  // A player's session wins over a parent's guest session on the same phone.
  return <Game session={jar.has(PLAYER_COOKIE) ? "player" : jar.has(GUEST_COOKIE) ? "guest" : null} />;
}
