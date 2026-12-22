# Agent Guidelines

This app is the OAuth 2.0 / OpenID Connect authorization server every other app signs in
against. A subtle regression in token issuance, redirect-URI validation or logout fan-out
breaks every relying party at once, and usually silently. Read this file before changing
anything in `app/services/oidc-provider.ts`, `app/models/oidc-storage.ts`,
`app/services/tokens/`, `app/http/controllers/{authorize,oauth,oidc,api}` or `config/oidc.ts`.

Rules follow RFC 2119: "MUST", "MUST NOT", "SHOULD", "SHOULD NOT", "MAY" in uppercase
indicate requirement levels. The root `AGENTS.md` applies too; this file adds to it and
never overrides it.

## Frozen Contracts

These are the things relying parties depend on. Breaking one is a coordinated release of
every client app, not a change to this app. `apps/blog` and `apps/uptime` pin them.

- MUST keep the `iss` claim and the discovery `issuer` as the **scheme-less** string
  `auth.sergiodxa.com` (`ISSUER` in `config/oidc.ts`). Clients compare that exact string when
  verifying an ID token; adding the scheme rejects every token they receive. The `iss`
  authorization-response parameter is the same string for apps; AI tools get
  `https://auth.sergiodxa.com` in every place.
- MUST keep these paths exactly where they are: `/authorize`, `/oauth/token`,
  `/oauth/revoke`, `/oauth/introspect`, `/userinfo`, `/oidc/logout`,
  `/.well-known/jwks.json`,
  `/.well-known/openid-configuration`, `/.well-known/oauth-authorization-server`,
  `/api/subjects/:subjectId`, `/user/:username/avatar`, `/client/:clientId/logo`. Clients
  hardcode them or keep the address they were given.
- MUST keep signing the ES256 key pair stored in R2 and publishing the matching JWKS with
  the same key ids. Every worker issuing tokens for this issuer reads the same R2 file; a
  second key pair means clients reject tokens they cannot verify.
- MUST keep `/oauth/token` accepting client credentials **in the form body** as well as in
  an HTTP Basic header. `remix/auth`'s OIDC provider defaults to body auth, so a regression
  here 400s every login. This has broken once already.
- MUST keep the supported scopes `openid profile email offline_access` and the UserInfo
  claim set `sub`, `email`, `email_verified`, `name`, `preferred_username`, `picture`,
  `locale`, `zoneinfo`, each gated by the scope the access token was actually issued with. Every account has a
  `picture`; `locale` and `zoneinfo` are absent until the person has one. `offline_access` is
  what earns a refresh token from the authorization-code grant, so a login that omits it
  is answered without one — this server's own sign-in asks for it so the account area can
  keep renewing.
- MUST give an AI tool a token for one app only: `aud` is that client's `resource_uri`, `iss` is
  `AGENT_ISSUER` (with a scheme), and this server's own endpoints refuse it. MUST ask the person every
  time, and MUST NOT store tools in `clients`
  ([ADR-020](../../docs/adr/r3-auth/ADR-020-ai-tools-connect-to-one-app.md)).
- MUST serve `/.well-known/oauth-authorization-server` for AI tools, with the issuer that has a scheme,
  and `/.well-known/openid-configuration` for apps, with the one that has none.
- MUST change an account's address through `changeEmail()`, which keeps the old one for its undo link,
  and MUST check `findReservation()` before giving any account an address: it knows the ones left days
  ago and the backups of other accounts
  ([ADR-021](../../docs/adr/r3-auth/ADR-021-change-address-with-an-undo.md)).
- MUST NOT sign anyone in with a backup email. It only starts the wait that `recoverAccount()` runs, and
  two-step sign-in stays on ([ADR-023](../../docs/adr/r3-auth/ADR-023-backup-email-waits-three-days.md)).
- MUST delete an account through `eraseAccount()`, which stores the notice each app gets before it
  deletes the grants that say whom to tell
  ([ADR-022](../../docs/adr/r3-auth/ADR-022-delete-an-account-after-a-week.md)).
- MUST put a page that can take an account from its owner behind `requireRecentSignIn`.
- MUST call `agentConnections.deleteBySubjectId()` wherever every session of a person ends.
- MUST store a language only from `config/locales.ts` and a time zone only from
  `config/time-zones.ts`, under its current name; a browser's older name goes through
  `currentTimeZone()`. MUST NOT change either without the person asking.
- MUST keep RP-initiated logout working with `id_token_hint` and
  `post_logout_redirect_uri`, including back-channel logout tokens to every other client
  and front-channel URI collection.
- MUST keep `grant_type=client_credentials` plus `GET /api/subjects/:subjectId` answering
  the `{ subject }` envelope, with its field names and ISO-8601 timestamps, to a client the
  subject holds a `grants` row for. Without one the answer is the missing-subject `404`,
  checked ahead of the KV cache so revoking an app's access in the account area applies
  on the next request.
- MUST keep `sessions.id` a public UUID — it is the `sid` relying parties receive in
  logout tokens and front-channel URLs, and the value the revoke forms post — and MUST
  keep the refresh token apart from it, stored only as `sessions.refresh_token_hash` and
  resolved through `Sessions.findByRefreshToken` ([ADR-003](../../docs/adr/r3-auth/ADR-003-session-public-id.md)).
- MUST change the D1 schema only through a migration that keeps existing rows working,
  and MUST keep timestamp columns as integers holding epoch milliseconds
  (`openDatabase()` sets `now: () => Date.now()` for exactly this reason).
- MUST keep the KV key shapes interchangeable across deployments: `authz-code:<code>`
  (10 min), `clients:<clientId>` and `clients:<clientId>:subjects:<subjectId>` (7 days).
  Own sessions live under `session:` and are this app's alone.
- MUST copy the picture of every account a provider creates into the `AVATARS` bucket, and never
  add a field that takes a picture's address: only accounts that already had one keep it
- MUST name an app and the account before answering it for someone who arrives signed in and has no
  `grants` row for it, and call that step "Continue", never "authorize" or "allow". Only the POST
  that names the waiting app may record the answer
- MUST keep every answer but a picture or a logo out of Cloudflare's cache, whose key ignores
  cookies: `workersCache` marks an answer with no `Cache-Control` as `private, no-store`, and
  `cache-policy.test.ts` asks every GET route. A write that changes a picture, a logo, a username
  or a display name MUST call `forgetPicture` or `forgetLogo` after it is stored
- MUST take a username through `usernameSchema`, and one made from a name elsewhere through
  `toUsername`: lowercase letters, digits and single dashes, so it can sit in an address. A name
  saved before the rule stays valid for its owner until it changes
- MUST count every way to sign in through `countSignIn` and `countRefusal`, which keep daily totals
  and never stop a sign-in. A total MUST NOT say who signed in, and a day before counting began is
  shown as unknown, never as zero
- MUST record every new action through `ctx.audit` in a request, or an awaited `saveAuditEvent` in a
  job or command, after the change is stored. A new action goes in `AUDIT_ACTIONS` with a sentence in
  `resources/locales/en.ts`. Its details MUST NOT carry a secret or a personal value: name the field
  that changed, never what it held
  ([ADR-028](../../docs/adr/r3-auth/ADR-028-an-audit-log-that-never-blocks.md)).
- MUST call `ctx.visit.end()` wherever a response signs the browser out, so what comes next is another
  visit ([ADR-029](../../docs/adr/r3-auth/ADR-029-audit-entries-group-by-visit.md)).
- MUST tell relying parties a session ended through back-channel and front-channel logout, never
  through a Session Management iframe
  ([ADR-006](../../docs/adr/r3-auth/ADR-006-remove-session-management-iframe.md)).

## Stack Rules

- MUST use `remix/router` (`createAction` / `createController`) for HTTP actions, and
  MUST declare every URL in `routes/web.ts` and link through `routes.<name>.href(...)`
  rather than writing a path string, and MUST map each route in
  `app/initializers/router.tsx` through `lazy(() => import(...))` from `@sdxc/lazy-route`, so
  a cold isolate imports only the controller a request reaches.
- MUST render pages as `remix/component` JSX through `ctx.render(...)`, built from `@sdxc/ui`
  components with inline `css()` mixins from `@sdxc/u` for the gaps. No React, no Tailwind,
  no HTML strings.
- MUST use the Handle pattern for components and MUST NOT call a component as a plain
  function; MUST NOT pass `key=` to a `remix/component` or `@sdxc/ui` component.
- MUST validate every external input with `remix/data-schema` through `@sdxc/validate`, in a
  validator module under `app/http/validators/`. Zod MUST NOT be added back.
- MUST persist through the `@sdxc/data-model` models in `app/models/`, one per table over
  `remix/data-table` (`@sdxc/data-table-d1` in production); no raw SQL in controllers.
  DB-facing field names stay `snake_case`. A model owns its table's domain rules (generated
  ids and secrets, session expiry, idempotent consent) and never touches i18n, the
  request or rendering. Writes answer `@sdxc/result` Results; reads answer `null` for a
  missing row. Register a new model in `app/models/index.ts`, in both the registry and
  `AuthModelEntries`, the interface `ctx.models` is typed through.
- MUST reach the models and the rate limiters off the request context — `ctx.models` and
  `ctx.limiters`, published by the global middleware in `app/initializers/router.tsx` — and
  MUST keep every other request-lifetime value (session, current subject, request log, locale) in
  middleware and request context the same way. A job reads `ctx.models` too, bound by the
  dispatcher's `models()` middleware. Code outside a context (the OIDC engine's storage, the
  token-checking services) takes the bound registry as an `AuthModels` argument. A test binds
  the registry with `createTestModels()` from `app/test/models.ts`, or reads
  `app.models` off a test app. A service nothing substitutes is a module function under
  `app/services/` that the caller imports, and the one instance of a package (database,
  mail transport, limiters, billing, assets, logger) is built in `app/initializers/`.
- MUST bill through `@sdxc/billing`: the provider is constructed once in
  `app/initializers/billing.ts`, a route reaches it as `ctx.billing`, and anything outside
  a request imports the instance. Every call answers a `@sdxc/result` `Result`, so a caller
  branches on `isFailure` and logs the error's `code` and `providerCode`. A product is named
  by our own slug, never by a platform id at the call site.
- MUST keep Cloudflare-specific code in `bootstrap/worker.ts` and the router wiring in
  `app/initializers/router.tsx`; MUST import `env` from `cloudflare:workers`.
- MUST prefer what Remix v3 ships (`remix/middleware/session`, `remix/middleware/cop`,
  `remix/middleware/form-data`, `remix/middleware/method-override`,
  `remix/middleware/render`, `remix/auth`) over hand-rolled equivalents, and MUST check
  `docs/vendor/@remix-run/<package>/README.md` first.
- MUST use `@sdxc/result` for expected failures. The engine's `throw`-based token path stays
  as it is — it is part of its tested contract — and controllers MUST catch and map to OAuth
  error envelopes.
- MUST keep the app server-rendered: native `<dialog>` with command invokers for
  confirmations, `<details>` for disclosure, links styled with `aria-current` for
  navigation. A client island needs a reason the platform cannot cover (passkeys and telling the
  browser about them, the camera, shrinking a photo, copying), and the form around it MUST work without it. Islands live in `resources/components/`, the only
  directory `bootstrap/browser.ts` bundles: a layout or view in that glob ships the
  document's stylesheet a second time.
- MUST link built assets through `app/initializers/assets.ts`, which reads the manifest
  `@pitlane/vite-plugin-remix` writes, and import a stylesheet from the document layout as a
  side effect (`import "….css"`); MUST NOT link a path the build may rename by hand.
- MUST render every page's document with the assets the router's `assets()` middleware
  publishes, passed explicitly: `<DocumentLayout assets={ctx.assets}>`, or `assets={ctx.assets}`
  on `AccountLayout`, `AdminLayout` and the views that wrap them.
- MUST route every user-facing string through `ctx.intl.t(...)` and `resources/locales/en.ts`;
  MUST NOT hardcode English copy in a view.
- MUST NOT use `as any`, and MUST NOT call `getContext()` inside a controller when `ctx` is
  available.
- MUST decide authorization through the policy in `app/policies/policy.ts`: `subjectAccess`
  after `requireSubject`, then `requireAdminArea` or `requireAbility(...)` for a check whose
  context the route names, or `ctx.access.authorize(...)` in the handler once a body
  validates. MUST NOT compare `subject.role` or a client id to decide what someone may do.

## Security

### OAuth 2.0 and OIDC compliance

- MUST implement OAuth 2.0 (RFC 6749) and OpenID Connect Core 1.0 as specified, and MUST
  keep the discovery documents describing what the server actually does — discovery that
  overstates or understates the endpoints is a defect, not cosmetics.
- MUST sign and verify every JWT with ES256, using the keys loaded from R2 via
  `app/services/signing-keys.ts`.
- MUST validate every OAuth parameter before acting on it, through the endpoint's validator.
- MUST enforce PKCE: read `code_challenge` / `code_challenge_method` on `/authorize`, carry
  them in the session `authz` state, and verify the `code_verifier` at the token endpoint. A
  code stored without a challenge redeems without a verifier, and that fallback MUST NOT be
  widened into skipping verification when a challenge was stored.
- MUST validate `redirect_uri` by **exact match** against one of the client's registered
  values, `redirect_uri` and every entry of `additional_redirect_uris` — never a prefix,
  pattern, wildcard or normalized comparison
  ([ADR-004](../../docs/adr/r3-auth/ADR-004-several-addresses-per-client.md)).
- MUST validate `post_logout_redirect_uri` against the client's registered logout URIs by
  exact match too.
- MUST rate-limit the token, introspection, revocation, authorization and login endpoints,
  keeping the published `429` body and headers (`app/services/rate-limit.ts`). A development
  build allows ten times the authorization and login budgets so the spec suite fits in one
  run; `mode` in `cloudflare.config.ts` and `import.meta.env.PROD` in
  `app/services/rate-limiters.ts` choose them, and the two MUST stay in step.
- MUST fail open on a rate-limiter outage: a broken limiter MUST NOT stop token issuance.

### Tokens and sessions

- MUST generate every token, code, salt and secret from a cryptographically secure random
  source (`@sdxc/crypto`'s `randomBytes`), never `Math.random`.
- MUST keep the token lifetimes: access token 1 hour, ID token 1 hour, authorization code 10
  minutes, session/refresh token 30 days (`config/oidc.ts`, `database/schema.ts`).
- MUST treat an authorization code as single-use: consuming it deletes it, and a replay MUST
  fail.
- MUST bind a refresh token to the client it was issued to: the refresh grant authenticates
  the client first and refuses another client's token with the same `invalid_grant` an
  unknown token gets. The account area refreshes as `AUTH_SERVER_CLIENT_ID`, the client its
  own sign-in issues the session to.
- MUST delete the session row on logout, so the refresh token dies with it, and MUST send
  back-channel logout tokens to every other client with a registered URI.
- MUST compare secrets and hashes with a timing-safe comparison (`timingSafeEqual` from
  `@sdxc/crypto`).

### Passwords and client credentials

- MUST hash passwords with scrypt through `@sdxc/crypto`'s `password` module, and
  MUST use `needsRehash` to upgrade a stored hash on a successful sign-in. `bcryptjs` is
  gone and MUST NOT come back: the production `credentials` table holds no rows, so no
  legacy hash exists to verify.
- MUST NOT log, render, or echo back a password, an authorization code, a token, a client
  secret, or a hash.
- A client authenticates with any of its rows in `client_secrets`, and the last one cannot be
  revoked. `clients.secret` authenticates nothing. MUST NOT read it.
- Client secrets are stored in plaintext in D1 and compared timing-safely. That is a known,
  deferred defect with an external blast radius (the stored copy is the only one clients
  hold); it MUST NOT be "fixed" opportunistically inside another change — it needs its own
  ADR and a migration.
- MUST keep uploads apart from the signing keys: pictures and logos go to `AVATARS`, never to
  `R2`, and MUST be decoded and stored again as WebP, never served as they were sent.
- MUST pass every new way to store a picture through `checkPicture` with the bytes as they arrived,
  before anything is stored, and refuse a picture that could not be checked as one that matched.
  MUST NOT store or log a picture that matched; `picture.matched` carries its digest and category
- MUST authenticate confidential clients on every token, revocation and introspection call,
  accepting HTTP Basic and body credentials on `/oauth/token`.
- MUST answer introspection only about a token issued to the calling client or naming it in
  `aud`; any other token reads `{ active: false }`, the same as one never issued.

### Password managers

- MUST keep `/.well-known/change-password` and `/.well-known/passkey-endpoints` where their
  specifications put them, and MUST answer 404 to any `/.well-known/*` address nobody serves: a
  password manager checks for that before it trusts the first one.
- MUST put `returnHere` before `requireSubject` on a page a password manager sends people to, so
  they land on it after signing in.
- MUST tell the browser about passkeys through `resources/components/passkey-signal.tsx`, with a
  message from `app/http/view-models/passkey-signal.ts`. The accepted list MUST hold every passkey
  that still signs the person in, since a browser hides any it leaves out
  ([ADR-019](../../docs/adr/r3-auth/ADR-019-tell-password-managers-what-changed.md)).

### Cross-origin protection

- MUST keep the `cop()` bypass list in `app/initializers/router.tsx` (`/oauth/{path...}`,
  `/api/{path...}`, `/oidc/logout`) accurate. Those are cross-origin POSTs by design,
  carrying credentials stronger than an `Origin` header. Getting the list wrong does not
  fail loudly — it fails as every relying party's login breaking at once.
- MUST keep browser-facing form posts inside cross-origin protection.

### Error handling and logging

- MUST answer machine endpoints with OAuth-compliant error envelopes (`error`,
  `error_description`) and the right status, and MUST redirect authorization errors back to
  the validated `redirect_uri` with `error`, `error_description`, `state` and `iss`.
- MUST keep refusals indistinguishable where distinguishing them helps an attacker (missing
  vs. malformed vs. expired token, wrong password vs. unknown address). A passkey this server does
  not hold shows the same sentence as any other refusal, and is named only to the browser.
- MUST use `@sdxc/logger` (`ctx.log` in HTTP handlers and in job handlers alike,
  `currentLog()` anywhere else), never `console.log`, and MUST record dotted event names,
  scalar fields and ids only — never token, code, secret or password material.
- MUST send `Cache-Control: no-store` (and `Pragma: no-cache`) on token responses and on the
  `form_post` page.

## Operational Notes

- The worker is the `auth` queue's single consumer and owns the midnight cron that feeds
  it, and every email is a `ctx.email.queue()` delivery the `email` job sends from that queue;
  `auth-dlq` catches a sweep or an email that spends its three deliveries. Adding or renaming a cron
  means changing both `cloudflare.config.ts` and the job's schedule, which
  `app/initializers/dispatcher.test.ts` keeps in step.
- Bindings and secrets live in `cloudflare.config.ts`. A secret declared there with
  `bindings.secret()` is what gives it a type on `env`, and only declared keys reach the
  worker from `.dev.vars`.
- A command that reads or changes rows MUST take its models from `commandModels(ctx, ctx.flags.remote)`
  in `app/initializers/remote-database.ts`, so `--remote` works in production. Test it with
  `createRemoteD1()`, since without `--remote` it opens the developer's own database.
- `sdxc run db migrate` writes to `.cloudflare/state`, the directory `bun dev` reads,
  so a local reset is `rm -rf .cloudflare/state`; `sdxc run db migrate --remote` applies the
  chain to production.
- The API caches a resolved client in KV for 7 days, so a deleted client keeps authenticating
  against `/api/*` until the `clients:<clientId>` key expires. A revoked secret gets no new
  token at once, and a token already issued works for its hour. A deleted client's grants cascade away with it, so it reads no subject in that window.
- The session cookie is `__Host-auth:session` over HTTPS and `auth:session` on localhost. The
  prefix keeps it on this host alone, so it MUST NOT be given a `Domain`.
- MUST NOT reach into another app's source. Copy and adapt instead.
- After a `cloudflare.config.ts` change: `sdxc run typegen`, then `bun run build`, then
  `sdxc run deploy --dry-run`.

## Reference Files

- Entry points and initializers
  - `bootstrap/worker.ts` <- Worker entry: the only place Cloudflare-specific APIs are used
  - `app/initializers/router.tsx` <- `createWebRouter`: global middleware (including `assets()`, which publishes `ctx.assets`), `cop()` bypass list, lazy route map
  - `app/initializers/dispatcher.ts` <- The job dispatcher the cron and queue handlers delegate to
  - `app/initializers/logger.ts` <- The one logger the router and the dispatcher share
  - `bootstrap/cli.ts` <- Command-line entry `sdxc run` starts; never part of the Worker build
  - `app/initializers/cli.ts` <- The command line: its middleware and every `app/commands/` handler
  - `app/initializers/local-database.ts` <- The local D1 SQLite file `bun dev` and commands share
- Configuration
  - `routes/web.ts` <- Registry of every URL this server answers
  - `config/oidc.ts` <- Issuer, token TTLs, scopes, and the discovery document
  - `app/initializers/database.ts` <- The D1 connection every request and job reads
  - `app/initializers/mail.ts` <- The registry every email template is mapped onto
  - `app/initializers/rate-limiters.ts` <- The six limiter bindings, wrapped in their policies
  - `app/initializers/assets.ts` <- `assetResolver`, the manifest lookup `render()` and `assets()` read
- Auth core
  - `app/services/oidc-provider.ts` <- The storage-agnostic OAuth/OIDC engine
  - `app/models/oidc-storage.ts` <- The engine's storage binding (data-table + KV)
  - `app/services/tokens/` <- Access, ID and logout token value objects
  - `app/services/signing-keys.ts` <- ES256 keys loaded from R2
- HTTP layer
  - `app/http/controllers/oauth/token.ts` <- Grant handling, client auth, error envelopes
  - `app/http/middleware/require-subject.ts` <- Session guard with silent token refresh
  - `app/http/controllers/default-handler.tsx` <- 404 handler for unmapped routes
  - `app/http/middleware/access.ts` <- Binds the subject as `ctx.access`; the admin-area guard
- Authorization
  - `app/policies/abilities.ts` <- Every ability, with the context its check passes
  - `app/policies/policy.ts` <- Roles from the `role` column, and the own-client guard
  - `app/http/middleware/require-api-client.ts` <- JWKS-verified machine API guard
- Data layer
  - `database/schema.ts` <- The D1 schema
  - `app/models/` <- One `@sdxc/data-model` model per table, registered in `index.ts`
