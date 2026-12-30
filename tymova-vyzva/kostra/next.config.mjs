/** @type {import('next').NextConfig} */
const config = {
  // Next would otherwise write its own instructions for AI (AGENTS.md) into the folder.
  agentRules: false,
  experimental: { agentUpgrade: false },
  devIndicators: false,
  // The window of the local game says where it runs and the PINs; a line for every request would push them away.
  logging: { incomingRequests: false },
  poweredByHeader: false,
  // Built into the page and sent with every state, so an old open page knows it is old (lib/new-version.ts).
  env: { GAME_VERSION: process.env.VERCEL_DEPLOYMENT_ID || process.env.GAME_VERSION || "" },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        ],
      },
      // Pictures stay in the phone for a day. A changed picture needs a new file name to show at once.
      ...["/art/:path*", "/fonts/:path*"].map(source => ({
        source, headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      })),
    ];
  },
};
export default config;
