import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

type HandlerModule = typeof import("./server/coauthor/handler");
type ConfigModule = typeof import("./server/coauthor/config");

/** The co-author API (server/coauthor) inside the dev server, so `npm run dev` is still one command.
    Its settings are server-only environment variables: loaded here for the API and never exposed to the
    browser (Vite exposes only VITE_* variables to client code). In production, server/index.ts serves the API. */
function coauthorApi(): Plugin {
  return {
    name: "codebrave-coauthor-api",
    apply: "serve",
    configureServer(server) {
      const env = loadEnv(server.config.mode, server.config.root, ["OPENROUTER_", "COAUTHOR_"]);
      let loaded: { mod: HandlerModule; handle: ReturnType<HandlerModule["createCoauthorHandler"]> } | undefined;
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith("/api/coauthor/")) return next();
        (async () => {
          const mod = (await server.ssrLoadModule("/server/coauthor/handler.ts")) as HandlerModule;
          const { configFrom } = (await server.ssrLoadModule("/server/coauthor/config.ts")) as ConfigModule;
          // Recreated only when the handler's code changes; rate limits live with it.
          if (loaded?.mod !== mod) loaded = { mod, handle: mod.createCoauthorHandler({ config: configFrom(env) }) };
          if (!(await loaded.handle(req, res))) next();
        })().catch(next);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), coauthorApi()],
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "src") },
    // Always bundle a single copy of React. On Windows, differing drive-letter casing in the
    // working directory (c:\ vs C:\) can otherwise produce two copies and a blank app.
    dedupe: ["react", "react-dom"],
  },
  server: { port: 5180, open: false },
  // `npm run preview` serves the built site; start the API separately (npm run start:api) to plan with a model there.
  preview: { proxy: { "/api": "http://127.0.0.1:8787" } },
  // The app is served from the domain root ("/"). For a sub-path, build with: npx vite build --base=/sub-path/
  base: "/",
});
