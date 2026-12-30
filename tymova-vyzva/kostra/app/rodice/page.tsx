import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import config from "@/vyzva.config";
import { PLAYER_COOKIE } from "@/lib/cookies";
import { ParentsEntry } from "./entry";

export const metadata: Metadata = { title: "Vstup pro rodiče – " + config.name };

export default async function Page() {
  if (!config.features.guests) notFound();
  return <ParentsEntry player={(await cookies()).has(PLAYER_COOKIE)} />;
}
