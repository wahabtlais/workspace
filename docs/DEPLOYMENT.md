# Deploying the CodeBrave Prototype

The CodeBrave prototype is a **static single-page application** (React + Vite). It has no database: all fictional demo data, persona switching, the Demo Center, simulated AI and the interactive learning demo run in the visitor's browser. Deploying it means building a folder of static files and serving it with any web server.

One feature can optionally use a real AI model: **lesson planning in the Lesson Studio co-author**. It needs a small Node.js API process next to the static site, holding an OpenRouter API key. Without it, the site works as before and planning uses simulated suggestions. See [section 6b](#6b-optional-ai-lesson-planning).

This guide covers a generic Linux server with Caddy or Nginx. It makes no assumptions about a particular server; replace the placeholders with your own values.

---

## 1. What you need

| Requirement | Notes |
|---|---|
| Node.js **20.19+ or 22.12+** (22 LTS recommended) and npm | Needed only to **build**. The running site needs no Node.js. A `.nvmrc` file pins version 22. |
| Git | To fetch the code. |
| A web server: **Caddy** or **Nginx** | Serves the static files. Example configurations are in `deploy/`. |
| *Optional:* an OpenRouter account and API key | Only for AI lesson planning (section 6b). The API process then needs Node.js on the server. |

You can build on the server itself, or build elsewhere and copy the `dist/` folder to the server. The result is the same.

## 2. Get the code

```bash
git clone https://github.com/wahabtlais/workspace.git codebrave
cd codebrave
git checkout prototype/foundation
```

If the repository is private, use an SSH remote or a personal access token with read-only access. Never store tokens inside the project folder.

## 3. Install dependencies

```bash
npm ci
```

`npm ci` installs the exact versions recorded in `package-lock.json`. Use it rather than `npm install` for deployments.

## 4. Build

```bash
npm run build
```

This runs the TypeScript check and then the production build. A warning that a chunk is larger than 500 kB is expected and harmless.

**Output directory: `dist/`**

```
dist/
├── index.html        entry page
├── favicon.svg
├── robots.txt        asks search engines not to index the prototype
└── assets/           JavaScript and CSS with content hashes in their file names
```

To check the build on your own machine before deploying:

```bash
npm run preview        # serves dist/ at http://localhost:4173, with SPA fallback
```

## 5. Install the build on the server

A release-folder layout makes updates and rollbacks instant:

```
/var/www/codebrave/
├── releases/
│   ├── 20261118-1030/     one folder per deployed build (the contents of dist/)
│   └── 20261125-0915/
└── current -> releases/20261125-0915     symbolic link the web server points at
```

```bash
RELEASE=$(date +%Y%m%d-%H%M)
sudo mkdir -p /var/www/codebrave/releases/$RELEASE
sudo cp -r dist/. /var/www/codebrave/releases/$RELEASE/
sudo ln -sfn /var/www/codebrave/releases/$RELEASE /var/www/codebrave/current
```

The web server's user (for example `caddy` or `www-data`) needs read access to these folders.

## 6. Configure the web server

### SPA fallback (required)

The application uses client-side routing. Addresses such as `/school-upskilling/schools/sch-01` or `/curriculum/lessons/cur-web/les-how-the-web-works` do not exist as files. The server must return `index.html` for any path that is not a real file; the application then displays the right page. Without this, direct links and page refreshes on inner pages return "404 Not Found".

### Caddy

Use `deploy/Caddyfile.example` as a template. The essential lines are:

```caddy
prototype.example.org {
	root * /var/www/codebrave/current
	encode zstd gzip
	try_files {path} /index.html
	file_server
}
```

Caddy obtains HTTPS certificates automatically once DNS points to the server. The example also sets long-term caching for `/assets/*`, `no-cache` for pages, a `noindex` header, and includes a commented-out `basic_auth` block for password protection (generate the password hash with `caddy hash-password`). After editing:

```bash
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

### Nginx

Use `deploy/nginx.conf.example` as a template. The essential lines are:

```nginx
root /var/www/codebrave/current;
index index.html;
location / {
    try_files $uri $uri/ /index.html;
}
```

The example also includes caching, gzip, a `noindex` header and commented-out basic authentication. Add HTTPS with your usual method (for example Certbot). After editing:

```bash
sudo nginx -t && sudo systemctl reload nginx
```

### Behind a reverse proxy

If another proxy already terminates HTTPS in front of the static server, forward all requests to the static server (for example Caddy `reverse_proxy 127.0.0.1:8080`, or Nginx `proxy_pass http://127.0.0.1:8080;`). The SPA fallback must still be configured on the server that serves the files.

### Serving from a sub-path (optional, untested)

The build assumes the site is served from the domain root (`/`), which is the recommended and tested setup. The router reads Vite's base path, so building with

```bash
npx tsc -b && npx vite build --base=/codebrave/
```

prepares the site for `https://example.org/codebrave/`; the web server's fallback for that sub-path must then return `/codebrave/index.html`. Sub-path hosting has not been tested end to end, so check every workspace if you choose it.

## 6b. Optional: AI lesson planning

Lesson planning in the Lesson Studio co-author (**Lesson Studio → a lesson → AI co-author → Plan**) can use a real AI model through [OpenRouter](https://openrouter.ai). Everything else the co-author does (drafting activities, improving text and questions, teacher guidance, lesson review) stays simulated. Skip this section to keep planning simulated.

### How it works

```
browser (Lesson Studio)  ──POST /api/coauthor/plan──▶  web server (Caddy/Nginx)
                                                          │  forwards /api/*
                                                          ▼
                                       co-author API (Node.js, 127.0.0.1:8787)
                                       holds the OpenRouter key, builds the prompt,
                                       checks the model's answer
                                                          │
                                                          ▼
                                       https://openrouter.ai/api/v1/chat/completions
```

- The browser sends only the planning brief (topic, grade, age, minutes, goals, outcomes, prerequisites, materials, context, constraints) and the lesson's existing goals. No student data is sent.
- The API asks the model for a plan in a strict JSON schema, then checks it: only the Studio's registered activity formats, valid settings for each format, only goal links that exist, durations that add up. One correction is requested if the answer fails the checks; otherwise the request fails and nothing is shown.
- The Studio checks the plan again, then shows it for review. Nothing changes in the lesson until the editor accepts a section; accepted sections are recorded with the model's name and can be undone.
- The key never reaches the browser: it is read only by the API process, it is never in a response or a log, and the browser bundle contains no AI settings.

### Settings

Copy `.env.example` to `.env` in the folder you run the API from, and fill it in. Keep `.env` out of version control (it is already ignored) and readable only by the service user (`chmod 600 .env`). Alternatively, set the variables in the service's environment (see the systemd example below).

| Variable | Required | Default | Meaning |
|---|---|---|---|
| `COAUTHOR_PROVIDER` | yes | `simulated` | `openrouter` turns AI planning on. Anything else keeps it simulated. |
| `OPENROUTER_API_KEY` | yes | — | Your OpenRouter API key. **Secret.** |
| `OPENROUTER_MODEL` | yes | — | The OpenRouter model id. It must support structured outputs (on openrouter.ai/models, filter by "structured outputs"). There is no default. |
| `OPENROUTER_TEMPERATURE` | no | `0.4` | 0–2. |
| `OPENROUTER_MAX_TOKENS` | no | `8000` | Output limit per call, 1000–32000. A plan is usually 3,000–6,000 tokens. |
| `OPENROUTER_TIMEOUT_MS` | no | `90000` | Per model call, 5000–300000. A request may make two calls. |
| `COAUTHOR_RATE_LIMIT_PER_MINUTE` | no | `6` | Plan requests per visitor (IP address) per minute. |
| `COAUTHOR_MAX_CONCURRENT` | no | `3` | Plan requests running at once, for the whole server. |
| `COAUTHOR_TRUST_PROXY` | no | off | `1` when the API sits behind your own reverse proxy (as below), so limits apply per visitor. The proxy must **replace** `X-Forwarded-For`, not append to it. |
| `COAUTHOR_API_HOST` / `COAUTHOR_API_PORT` | no | `127.0.0.1` / `8787` | Where the API listens. Keep it on 127.0.0.1. |

**Never name these variables with a `VITE_` prefix.** Vite copies `VITE_` variables into the browser bundle.

If the settings are incomplete, the API reports planning as unavailable and the Studio uses simulated planning; the reason is printed when the API starts.

### Build and run the API

```bash
npm ci
npm run build:api     # compiles server/ into server-dist/index.mjs (no other files needed at run time)
npm run start:api     # runs it; reads .env from the current folder if present
```

The API needs Node.js 20.19+ at run time. To run it as a service, an example systemd unit (adjust paths and user):

```ini
# /etc/systemd/system/codebrave-api.service
[Unit]
Description=CodeBrave co-author API
After=network.target

[Service]
User=codebrave
WorkingDirectory=/opt/codebrave-api
ExecStart=/usr/bin/node /opt/codebrave-api/server-dist/index.mjs
# Either keep a .env file (chmod 600) in WorkingDirectory, or use an environment file:
# EnvironmentFile=/etc/codebrave/coauthor.env
Environment=COAUTHOR_TRUST_PROXY=1
Restart=on-failure
NoNewPrivileges=true

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload && sudo systemctl enable --now codebrave-api
curl -s http://127.0.0.1:8787/api/coauthor/status   # {"plan":{"available":true,"provider":"OpenRouter"}}
```

### Forward `/api/` to it

**Caddy.** `try_files` runs before `reverse_proxy`, so the API must be split out with `handle` blocks, or API calls are answered with `index.html`:

```caddy
prototype.example.org {
	# basic_auth, headers ... as before (they apply to both blocks)

	handle /api/* {
		reverse_proxy 127.0.0.1:8787
	}
	handle {
		root * /var/www/codebrave/current
		encode zstd gzip
		try_files {path} /index.html
		file_server
	}
}
```

Caddy sets `X-Forwarded-For` to the visitor's address and passes the `Host` header through, which the API needs.

**Nginx.** Add, inside the `server` block:

```nginx
location /api/ {
    proxy_pass http://127.0.0.1:8787;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $remote_addr;   # replace, never append
    proxy_read_timeout 240s;                          # a plan can take a few minutes
    client_max_body_size 64k;
}
```

The complete examples in `deploy/` include these blocks, commented out.

### Who can use it

The prototype has **no sign-in**, so the API cannot know who is asking or whether they may edit a lesson; persona switching happens only in the browser. What the API does enforce:

- it answers only the Studio on the same site (the request's `Origin` must match the site, and a custom header is required, which other sites cannot send without a CORS preflight that the API never approves);
- strict request checking (known fields only, length limits, 32 KB at most) and a fixed prompt built on the server, so it is not a general proxy to the model;
- per-visitor rate limits, one plan at a time per visitor, and a server-wide concurrency limit;
- the model, temperature and output limit come only from the server's settings.

None of this stops someone who can open the site from using the planner within those limits. **Protect the whole site with basic authentication** (section 6) before turning AI planning on, set a spending limit on the OpenRouter key, and watch usage in your OpenRouter account. The API logs one line per request with the status, duration, model and token counts, never lesson content or the key.

### Turning it off

Set `COAUTHOR_PROVIDER=simulated` (or stop the API) and restart it. The Studio then uses simulated planning; nothing else changes. Editors can also choose the simulated planner in the Plan tab at any time.

### Sub-path hosting

The Studio calls `/api/coauthor/...` at the domain root. If you serve the site from a sub-path (section 6), forward `/api/` at the root.

## 7. Check the deployment

1. Open `https://<your-domain>/`: the CodeBrave Home page appears with the dark "PROTOTYPE" bar.
2. Open a deep link directly, for example `https://<your-domain>/school-upskilling/schools/sch-01`, and refresh: the school profile must appear (this confirms the SPA fallback).
3. Open the **Demo Center**, switch persona with **Viewing as**, and open `/ai` (AI Workspace).
4. Open the browser's developer console: there should be no errors about missing files.
5. If you set up AI planning: open `https://<your-domain>/api/coauthor/status`. It must return JSON (`"available": true`), not the site's page. In the Studio's Plan tab, the planner shows an **AI model** badge.

## 8. Update to a new version

```bash
cd codebrave
git fetch origin
git checkout prototype/foundation
git pull --ff-only
npm ci
npm run build
RELEASE=$(date +%Y%m%d-%H%M)
sudo mkdir -p /var/www/codebrave/releases/$RELEASE
sudo cp -r dist/. /var/www/codebrave/releases/$RELEASE/
sudo ln -sfn /var/www/codebrave/releases/$RELEASE /var/www/codebrave/current
```

No web-server reload is needed: `current` now points to the new files and visitors get the new version on their next page load. Visitors' own demo changes are unaffected, because demo data lives only in their browser tab.

## 9. Roll back

Point `current` back to the previous release:

```bash
ls -1 /var/www/codebrave/releases            # list releases, newest last
sudo ln -sfn /var/www/codebrave/releases/<PREVIOUS_RELEASE> /var/www/codebrave/current
```

To rebuild a specific earlier version instead, check out its commit (`git checkout <commit>`), then repeat the build and install steps. Old release folders can be deleted when no longer needed; keep at least the last two.

## 10. Notes and limitations

- **No secrets are required for the static site.** It uses no API keys or environment variables, and no external services apart from Google Fonts loaded by the visitor's browser. The only secret is the optional OpenRouter key for AI lesson planning (section 6b); it belongs on the API server only. Never commit `.env` files.
- **Demo data is per browser tab.** Every visitor starts from the same fictional dataset; changes are not shared between visitors and disappear when the tab is closed. **Reset demo** restores the data at any time.
- **Nothing behind the screens is real**, except AI lesson planning when section 6b is set up. AI answers, Google Meet links, calendar sync, file processing and offline storage are simulated, and the prototype contains only fictional people and figures. See `docs/CODEBRAVE_PLATFORM_GUIDE.md`, Part VII.
- **Not for real data.** There is no authentication or server-side security. Use password protection (basic authentication) to limit access to invited reviewers, and do not enter real personal information.
- **Search engines.** `robots.txt`, a `noindex` meta tag and the example `X-Robots-Tag` header ask search engines not to index the site.
- **Building on Windows.** The Vite configuration prevents a known problem where differing drive-letter casing in the folder path produced a blank page. Builds on Linux are unaffected.

## 11. Local development

```bash
npm ci
npm run dev           # http://localhost:5180
npm test              # automated tests; the AI provider is always mocked, no requests are made
```

`npm run dev` also serves the co-author API under `/api/coauthor/`, with the settings from a `.env` file in the project folder (see `.env.example`). Without one, planning is simulated. If a change to `.env` is not picked up, restart the dev server. `npm run preview` forwards `/api/` to a separately started `npm run start:api`.
