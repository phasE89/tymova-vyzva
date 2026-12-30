import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
export default defineConfig({
  resolve: { alias: { "@": here(".") } },
  plugins: [{
    name: "test-doubles",
    enforce: "pre",
    resolveId(id, importer) {
      // Next replaces this package itself; outside Next it has to be an empty module.
      if (id === "server-only") return "\0server-only";
      // The rules are tested with a team of their own, so changing vyzva.config.ts never breaks a test.
      if (/vyzva\.config(\.ts)?$/.test(id) && !importer?.includes("config-check.test")) return here("scripts/test-config.ts");
    },
    load: id => id === "\0server-only" ? "export {}" : undefined,
  }],
  // Long limits: the tests try dozens of PINs and an old laptop needs its time.
  test: { include: ["lib/**/*.test.ts"], testTimeout: 120_000, hookTimeout: 120_000 },
});
