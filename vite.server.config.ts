import { defineConfig } from "vite";
import path from "node:path";

/* The co-author API for production (server/index.ts), compiled for Node into server-dist/index.mjs.
   It shares the Studio's lesson model and format registry (src/upskilling), so both are bundled in.
   `npm run build:api` builds it; `npm run start:api` runs it. */

const root = import.meta.dirname;

export default defineConfig({
  resolve: { alias: { "@": path.resolve(root, "src") } },
  ssr: { noExternal: true },
  // The site's static files belong to the web server, not the API.
  publicDir: false,
  logLevel: "warn",
  build: {
    ssr: true,
    target: "node20",
    outDir: "server-dist",
    emptyOutDir: true,
    minify: false,
    rolldownOptions: {
      input: { index: path.resolve(root, "server/index.ts") },
      output: { entryFileNames: "[name].mjs" },
      // The format registry imports icon components marked "use client"; the server never renders them.
      onLog(level, log, handler) { if (log.code !== "MODULE_LEVEL_DIRECTIVE") handler(level, log); },
    },
  },
});
