# CLAUDE.md

DNS blocklist aggregation and distribution platform. Curates domains across categories (ads, malware, phishing, gambling, tracking, etc.), processes them through a cleaning pipeline, generates output in 7+ DNS server formats, and serves them via a Node.js/Express web interface with real-time metrics.

## Commands

```bash
# Validation
node scripts/lint.js [dir]          # Validate domains, lists/ by default
npm run lint                        # ESLint
npm run test:unit                   # Unit tests

# URL testing
npm test                            # scripts/test-urls.js

# Dependency management
npm run m                           # ncu -u && npm i && npm update && npm audit fix

# Branch sync
npm run pull                        # Pull the main branch from origin
npm run pull:blocklists             # Sync blocklists worktree branch
```

## Architecture

### Two-branch model
- **`main`** - source lists (`lists/`) and processing scripts
- **`blocklists`** - generated output files, mounted as a git worktree at `blocklists/`

### Data flow
1. External blocklists downloaded by `bash/download.sh` (via GH Actions every 3h)
2. `scripts/pipeline/`: `prepare.js` (merges `lists/` into `blocklists/templates/` and normalizes), `dedupe.js`, `whitelist.js`
3. `scripts/generate/index.js` renders the 7 formats defined in `scripts/generate/formats.js`
4. `scripts/pipeline/mark-deprecated.js` adds a notice to lists that lost their source
5. `bash/push-blocklists.sh` commits the result to the `blocklists` branch

Pitfalls:
- CI checks out only `templates/` and `cache/` of the `blocklists` branch, because downloading `generated/` takes about 5 minutes. Scripts must not assume that a generated file is on disk, use `scripts/utils/outputs.js`.
- `cache/<format>/<list>.sha512` decides whether a list is regenerated. It is written after the output, and a deprecated list has no hash. Changing `formats.js`, `parseTemplate.js` or `renderList.js` regenerates every list.
- GitHub rejects files over 100 MB, so bigger lists are split into `<list>_2`, `<list>_3`. Parts may only be cut at line ends.
- `bash/download.sh` keeps the previous copy when a list loses more than half of its entries. A legitimate cut has to be accepted by running `download-blocklists.yml` manually with `accept_shrunk`.
- The Redis client has no offline queue, so commands fail at once while it is disconnected. Standalone scripts must call `scripts/utils/waitForRedis.js` first.

### Web server (`www/`)
- **`server.js`** - Express app; in production runs as PM2 cluster (workers per CPU)
- **Primary process** handles MongoDB/Redis connections, stats aggregation (Redis → MongoDB every 5 min), and the cron jobs (`www/cron/index.js`, `cron` - only registered here, never in per-CPU workers, to avoid running each job N times)
- **Worker processes** handle HTTP requests
- **`websocket.js`** - Real-time metrics broadcast (max 80 clients per worker, 2s interval). Attached by `server.js` to every worker's HTTP server (`attach(server, { allowedOrigin })`, `noServer` mode, upgrade on `/ws` on the same port, origin checked against `DOMAIN`/`Host`), so there is no separate port; `close()` runs on shutdown
- Routes: `/`, `/metrics`, `/update-schedule`, `/api/v1/blocklist/check`, `/api/v1/reports/false-positive`, `/api/v1/edge/hit` (internal, called by the Cloudflare Worker), `/docs/`
- Controllers in `www/controllers/`; file listings cached in-memory for 5 hours

### Key infrastructure
- **MongoDB** - request stats, false positive reports
- **Redis** - short-term stats cache
- **PM2** - process management with cluster mode in production (`ecosystem.config.js`)

### Edge cache (`cloudflare/`)
Origin runs in a single region, so the most popular `/generated/v1/*.txt`/`.conf` files are additionally cached at the Cloudflare edge via a Worker (`cloudflare/worker.js`) to speed up downloads for geographically distant users - only a curated subset is routed through the Worker, kept under the Workers Free plan's 100k requests/day cap; everything else still goes straight to origin, uncached, exactly as before. Cache HITs served from the edge never reach Express, so the Worker reports them asynchronously to `POST /api/v1/edge/hit` (`www/routes/Edge.js`), which reuses the exact same Redis counters as a normal request (`incrementBlocklistStats` in `www/middleware/other/stats-redis.js`) - metrics stay accurate regardless of where a request was served from. Per-file popularity is tracked in Redis (`stats:filepop:<date>`, 14-day TTL) and used weekly by `scripts/refresh-worker-routes.js` (cron in `www/cron/index.js`) to rebuild the route list and apply it directly via the Cloudflare API, diffed against the routes actually live on Cloudflare (additions are skipped during an emergency stop or when usage is already in the warning zone); it emails a summary. Routes are never defined in `cloudflare/wrangler.toml` (`workers_dev = false`, no `routes`), so `wrangler deploy` only ships Worker code and can't override API-managed routes. Route state (selected paths, emergency/recovery bookkeeping, popularity order) lives in `data/edge-routes.json` - runtime state, gitignored so deploys (`git reset --hard`) never clobber it; if missing, it is rebuilt from the live Cloudflare routes (`scripts/utils/edgeRoutes.js`, shared by all edge scripts). `scripts/worker-usage-watchdog.js` monitors real Worker invocation counts (`workersZoneInvocationsAdaptiveGroups`, not zone-wide HTTP traffic) every 3h and auto-removes routes if usage nears the daily cap; recovery only restores half of them once a new UTC day has started *and* usage has dropped back below the warning threshold (a same-day, usage-blind restore previously caused back-to-back emergency removals). Blocklist file cache for the Worker-cached subset is invalidated by `scripts/purge-cloudflare-cache.js` (reads `data/edge-routes.json`), run as part of `npm run update`.

### Bot filtering (`www/utils/isBotRequest.js`)
Stats exclude bot traffic via a UA regex (`www/utils/isBot.js`) plus an IP-verified good-bots check against a companion service (`tcpdata-server`, separate repo) reachable over WebSocket. The check is never live per-request - `isBotRequest` only reads a local Redis cache (`goodbot:<ip>`, 24h TTL); an unseen IP is queued in `goodbot:pending` and resolved in bulk every 2 min by `scripts/resolve-good-bots.js` (cron in `www/cron/index.js`) via one WS round trip. Unset `GOODBOT_WS_URL`/`GOODBOT_WS_SECRET` disables this entirely (regex-only).

## Code Style

CommonJS; the rest is enforced by ESLint.

## Environment Variables (`.env`)

```
NODE_ENV=development|production
DOMAIN=http://127.0.0.1
PORT=8080
MONGODB_URL=mongodb://...
REDIS_HOST=...
REDIS_PASSWD=...
```

## CI/CD Workflows

| Workflow | Trigger | Purpose |
|---|---|---|
| `lint.yml` | Push to main or pull request changing code or lists | ESLint, shellcheck, validate domains, unit tests |
| `apply-whitelist.yml` | Push to `whitelists/` on main | Apply the whitelist, regenerate affected lists |
| `download-blocklists.yml` | Cron `0 */3 * * *` | Download external lists, regenerate all formats |
| `update-blocklists.yml` | Push to `lists/` on main | Process manual list changes, push to blocklists branch |

## List Categories

User-submitted domains in `lists/` are organized by: `ads`, `crypto`, `dating`, `drugs`, `gambling`, `hate-and-junk`, `malicious`, `phishing`, `piracy`, `porn`, `scam`, `suspicious`, `tracking-and-telemetry`, `useless-websites`.

`lists/paranoid/` and `paranoid/` output hold opt-in paranoid lists that may break apps: `telemetry.txt` (telemetry domains that standard lists allow only because apps, games or websites need them) and external lists such as HaGeZi Ultimate. Global whitelist entries (domain without a path) do not apply to it.

`docs/lists/md/` is the default collection. Lists that block legitimate services on purpose (`dns-bypass/`, `piracy/hagezi/`, `social/hagezi/`, `url-shorteners/`, `sites/ip-lookup.txt`) are opt-in, so do not add them there.

False positives are added to `whitelists/main.txt`; file-specific exceptions are supported.
