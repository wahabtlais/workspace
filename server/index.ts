import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { configFrom, planAvailability } from "./coauthor/config";
import { createCoauthorHandler } from "./coauthor/handler";

/* The co-author API on its own, for production: the web server (Caddy or Nginx) serves the static site and
   forwards /api/* here. Build with `npm run build:api`, run with `npm run start:api`.
   Configuration comes from the environment (for example a systemd EnvironmentFile), or from a .env file in the
   working directory if there is one. Listens on 127.0.0.1 only: reach it through your web server. */

if (existsSync(".env")) process.loadEnvFile(".env");

const config = configFrom(process.env);
const handle = createCoauthorHandler({ config });
const port = Number(process.env.COAUTHOR_API_PORT) || 8787;
const host = process.env.COAUTHOR_API_HOST || "127.0.0.1";

createServer((req, res) => {
  handle(req, res).then((done) => {
    if (!done) { res.writeHead(404, { "Content-Type": "application/json" }); res.end(JSON.stringify({ error: "Not found" })); }
  }).catch(() => {
    if (!res.headersSent) { res.writeHead(500, { "Content-Type": "application/json" }); res.end(JSON.stringify({ error: "Server error" })); }
  });
}).listen(port, host, () => {
  const a = planAvailability(config);
  // Never print the key or the brief; only whether planning is available.
  console.info(`Co-author API on http://${host}:${port} · AI planning ${a.available ? `available (model ${config.openrouter.model})` : `off: ${a.reason}`}`);
});
