import type { MetadataRoute } from "next";
import config from "@/vyzva.config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", name: `${config.name} – ${config.team}`, short_name: config.name, lang: "cs",
    start_url: "/", scope: "/", display: "standalone",
    background_color: config.colors.paper, theme_color: config.colors.clubDark,
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
