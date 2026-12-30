import type { Metadata, Viewport } from "next";
import type { CSSProperties, ReactNode } from "react";
import config from "@/vyzva.config";
import { clubInk } from "@/lib/club-ink";
import "./globals.css";

// A link preview needs absolute addresses. On Vercel this is the project's production domain.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const title = `${config.name} – ${config.team}`;

export const metadata: Metadata = {
  metadataBase: new URL(host ? "https://" + host : "http://localhost:3000"),
  title,
  description: config.about,
  openGraph: { type: "website", locale: "cs_CZ", url: "/", siteName: config.name, title, description: config.about },
  twitter: { card: "summary_large_image" },
  appleWebApp: { capable: true, title: config.name, statusBarStyle: "default" },
  // The game is for the team, not for search engines.
  robots: { index: false, follow: false },
};
export const viewport: Viewport = {
  themeColor: config.colors.clubDark,
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const { ink, shade, edge } = clubInk(config.colors);
const colors = {
  "--klub": config.colors.club,
  "--klub-tmava": config.colors.clubDark,
  "--papir": config.colors.paper,
  "--zlata": config.colors.accent,
  "--na-klubu": ink,
  "--klub-stin": shade,
  "--klub-obrys": edge,
  // Light letters get a dark outline, because the club's colour can be nearly as light as they are. On dark ones it would only fill the gaps.
  "--obrys-pisma": edge === "none" ? "3px" : "0",
} as CSSProperties;

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="cs" style={colors}><body>{children}</body></html>;
}
