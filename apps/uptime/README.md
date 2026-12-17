# uptime

uptime is a Remix v3 (fetch-router + remix/component) port of `apps/uptime`, reusing the
same Cloudflare D1 database, KV namespace, queue, Durable Object, and Analytics
Engine dataset. Full plan and decision log: `docs/adr/uptime/ADR-001-port-uptime-to-remix-v3.md`.

## Status

The port is code-complete for auth/teams, HTTP/DNS/TCP/cron-job monitoring,
alerts, maintenance windows, SSL monitoring, analytics aggregation, status pages,
team and access management, API v1, and the marketing site/docs/sitemap.

The current `wrangler.jsonc` is configured with the production `uptime.sergiodxa.com`
route, queue consumer, cron triggers, D1 database, KV namespace, Durable Object,
Workflow, and two Analytics Engine datasets: `uptime_monitor_results` for HTTP ping
results and `uptime_costs` for the per-team infrastructure cost the daily reporting
cron forwards to the billing platform. Neither dataset needs provisioning — the first write creates
it. Re-run verification before each deploy; the historical phase notes live in the ADR
linked above.

## Public try-it form

The landing page and `/try` let an anonymous visitor check one URL, and `/try/lead` turns that
check into a free week of hourly checks. Both forms carry signed honeypot fields, verified before
anything else runs: a filled trap gets an ordinary `200` page from `/try` and the started-watch
receipt from `/try/lead`, while nothing is checked, recorded or sent, and a missing or forged token renders the form again with what was typed, asking to send
it again. The honeypot's key derives from `COOKIE_SESSION_SECRET`, so it needs no secret of its
own. Past the honeypot, `POST /try` runs `app/services/trial/guard.ts`: a per-address rate limit, a
public-target check, the Turnstile challenge and a daily budget of free probes. The target check
is `@sdxc/outbound`'s `checkUrl` (ports 80 and 443 only) and `resolveHost`, so a refusal's logged
`detail` is that package's error code, and its README states the DNS rebinding limit the check carries.

## Guest probe soft-launch (x402)

`POST /api/v1/guest/probe` is the paid accountless lane; marketing `/try` stays free.
Until a receive wallet and facilitator are ready, set `X402_FACILITATOR_URL=memory`
(or leave it unset) so the route skips charging
([ADR-182](../../docs/adr/ADR-182-x402-soft-launch-without-charging.md)). Plain secrets
go in `.dev.vars` locally and `wrangler secret put` in production — same as the other
uptime secrets. Flip to an `https://…` facilitator URL plus Base mainnet
`X402_PAY_TO` / `X402_NETWORK` / `X402_ASSET` when you want to start collecting.

## Health check

`GET /health` answers an `application/health+json` report from `app/initializers/health.ts`,
naming the deploy that answered through the `CF_VERSION_METADATA` binding. It reads D1, the `KV`
namespace, the `SOCIAL_CARDS` and `FLOW_TRACES` buckets, the `UNSUBSCRIBE_SECRET` secret and the
`GeoFetchDO` object (through its `ping()` RPC method), and answers `503` when any of them fails.
The Analytics Engine SQL API, auth.sergiodxa.com's own `/health` and Polar's `/healthz` only warn,
keeping the response `200`, since monitoring keeps running without them. Every probe only reads.

## Data layer

Every table is read and written through an `@sdxc/data-model` model in `app/models/`, bound per
request and per job as `ctx.models`. Services that read data take those bound models from their
caller, and the two queries that join several tables into one report shape live beside them
as `app/models/reports.ts` and `app/models/team-digests.ts`.

## Public pages

Indexable pages pass metadata through `DocumentLayout`'s `seo` prop, built with the
`SEO` instance in `app/initializers/seo.ts` (`@sdxc/seo`): canonical URL, Open Graph
and a Twitter card that names `@sergiodxa` as site and creator, and schema.org JSON-LD. The home page describes the organization,
the site (its search box lands on `/docs/search?q=`), the usage-based offer and the
FAQ the page shows. Product pages describe that page's features. Docs and the legal
pages are articles; a customer's status page is a `WebPage` and does not claim the
operator's profiles.

The same pages carry microformats2 from `@sdxc/microformats`: `rel="me"` in the head,
the operator's `h-card` in the marketing and docs footers, and an `h-entry` on each
doc, legal page and status page.

## Layout

The app follows the repo's one-home-per-kind layout: `bootstrap/` holds only the Worker,
browser and command-line entry points, re-exporting the `GeoFetchDO` class from `app/services/geo-fetch.ts`; the router, logger, job
dispatcher and queue, database, billing, flags, mailer, assets and SEO instances are built in
`app/initializers/`; app logic is in `app/services/` (crowded features grouped by folder: `alerts/`, `api/`,
`dns/`, `reports/`, `trial/`), test helpers in `app/test/`,
translations in `resources/locales/`, and static configuration (pricing, origin, security.txt,
security headers policy) in `config/`.

## Start

```sh
bun install
cp .env.example .dev.vars   # in a fresh clone
sdxc run typegen            # writes worker-configuration.d.ts from wrangler.jsonc
sdxc run db migrate         # applies database/migrations to the local D1 copy
bun dev
```

Run `sdxc run typegen` again whenever you change a binding in `wrangler.jsonc` or a secret in
`.dev.vars`.

## Sign in locally

Every account signs in through auth.sergiodxa.com, which a local run can't reach. To see the
signed-in app locally, seed the database and turn on the development login:

```sh
sdxc run db seed                     # once, on a freshly migrated database
echo 'DEV_LOGIN=true' >> .dev.vars   # then restart bun dev
```

The home page then links **Dev login** (`/dev/login`), whose button signs you in as Dev User
(`dev@uptime.localhost`, subject `dev-user`). That user is an admin of the Acme team, which has
three HTTP monitors, a DNS, TCP and flow monitor, two cron jobs, ninety days of history, an alert
with past incidents, a maintenance window and a status page. `config/dev-user.ts` names the user
and team, and `database/seed.ts` writes the rows. `db seed` adds monitors each time it runs, so
seed once.

The login answers only when `DEV_LOGIN=true` and the request's host is `localhost`,
`127.0.0.1`, `[::1]` or a `*.localhost` name. Anywhere else `/dev/login` is a 404 and the link is
gone. Set the flag only in `.dev.vars`, never in `.env.example`, `wrangler.jsonc` or a deployed
secret.

## Try Auth's features locally

AI tool sign-in, support visits and account deletion need Auth itself. Run the Auth app beside
this one, register a client for `http://localhost:3000` in its admin, and point Uptime at it in
`.dev.vars` with that client's `CLIENT_ID` and `CLIENT_SECRET`:

```sh
LOCAL_AUTH_ORIGIN=http://localhost:3002
```

Only `bun dev` reads `LOCAL_AUTH_ORIGIN`; a deployed build always uses auth.sergiodxa.com.

| Field in Auth's admin   | Path in Uptime                                         |
| ----------------------- | ------------------------------------------------------ |
| Redirect URI            | `/auth`                                                |
| Back-channel logout URI | `/webhooks/auth/logout`                                |
| Support URI             | `/auth/support`                                        |
| MCP address             | `/mcp`                                                 |
| Account deletion URI    | `/.well-known/security-events`, needed only when local |
| Permissions             | the names in `app/policies/permissions.ts`             |

## Everyday commands

```sh
sdxc make controller <name>        # a page or endpoint, mapped in app/initializers/router.tsx
sdxc make migration <name>         # then: sdxc run db migrate
sdxc make model <name>             # then: ctx.models.<name>
sdxc make job <name>               # declared in app/jobs/index.ts, mapped in the dispatcher
sdxc make command <group/name>     # then: sdxc run <group> <name>

sdxc run about                     # the app's name, its @sdxc/cli and remix versions
sdxc run db console                # SQL prompt over the local database
sdxc run db seed                   # writes database/seed.ts into the local database
sdxc run emails preview <name>     # print an email from its preview(); /_emails in bun dev
```

From the repo root: `bun check` (format, lint and type check in one pass) and `bun run test`.

## Deployment

Before deploying, run the full verification suite from the repo root: `bun typecheck`,
`bun lint`, `bun run test`, `bun format`, `bun run --cwd apps/uptime build`,
and a Cloudflare dry run with `sdxc run deploy --dry-run` from this app.

```sh
sdxc deploy   # from apps/uptime: build, apply pending migrations, then wrangler deploy
```

HTTP probes are signed with Web Bot Auth using the `WEB_BOT_AUTH_KEY` Worker secret, an Ed25519
private JWK; without it they go out unsigned and `/.well-known/http-message-signatures-directory`
answers 404. Generate and set it without printing the key:

```sh
bun -e 'let { privateKey } = await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]); console.log(JSON.stringify(await crypto.subtle.exportKey("jwk", privateKey)))' | bunx wrangler secret put WEB_BOT_AUTH_KEY
```

Read `docs/adr/uptime/AUTONOMOUS-SESSION-DECISIONS.md` before production work;
it records judgment calls and critical bugs found during the port.
