/** The server's time. On this computer QA_FORCE_CLOCK can move it (scripts/local.mjs turns it into this offset). */
export const now = () => new Date(Date.now() + (process.env.VERCEL ? 0 : Number(process.env.QA_CLOCK_OFFSET) || 0));
