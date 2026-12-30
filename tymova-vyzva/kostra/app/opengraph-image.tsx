import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import config from "@/vyzva.config";

// The picture shown when the link is sent in a chat, drawn from the settings while the app is being built.
export const alt = `${config.name} – ${config.team}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const { club, clubDark, paper, accent } = config.colors;
  const font = await readFile(join(process.cwd(), "public/fonts/nunito-900.woff"));
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: clubDark, color: paper, fontFamily: "Nunito" }}>
      <div style={{ display: "flex", flexDirection: "column", padding: "72px 80px 0" }}>
        <div style={{ fontSize: 44, color: accent }}>{config.team}</div>
        <div style={{ fontSize: 148, lineHeight: 1.02, letterSpacing: -6, marginTop: 14 }}>{config.name}</div>
        <div style={{ fontSize: 40, lineHeight: 1.3, marginTop: 34, maxWidth: 940 }}>{config.about}</div>
      </div>
      <div style={{ display: "flex", height: 56 }}>
        {Array.from({ length: 20 }, (_, i) => <div key={i} style={{ width: 60, background: i % 4 === 0 ? club : i % 4 === 2 ? accent : paper }} />)}
      </div>
    </div>,
    { ...size, fonts: [{ name: "Nunito", data: font, weight: 900 }] },
  );
}
