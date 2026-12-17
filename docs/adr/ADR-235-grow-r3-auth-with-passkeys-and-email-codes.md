# ADR-235: Grow r3-auth with Passkeys and Email Codes, and Drop auth-saas

## Status

**Accepted** - 2026-12-17 (built and deployed; turning Turnstile on and the sign-in checks below are open)

## Background

Two identity providers live in this repository:

- `apps/r3-auth` serves production as the Worker `auth` at `auth.sergiodxa.com`. The blog, reader
  and uptime all sign in against it through `@sdxc/auth`. It was frozen on 2026-10-24, when new
  provider work was meant to go to auth-saas.
- `apps/auth-saas` is a multi-tenant identity platform (`docs/adr/auth-saas/`). It is about 59.5k
  lines with ~2,000 tests, and it has never been deployed.

The blog is about to publish serialized fiction with reader comments
([blog ADR-012](./blog/ADR-012-serialized-fiction-and-comments.md)). The author will not onboard the
public onto r3-auth as it stands, because the public can sign in to it only with GitHub. Uptime has
the same problem with paying customers: its accounts are created from r3-auth sign-ins, so a
customer without GitHub cannot sign up.

The alternatives were weighed:

- **Deploy auth-saas.** Its multi-tenant control plane, billing and quotas only pay off if tenants
  are sold, and none will be. Running it would still mean proving multi-tenant routing nothing has
  tested, building custom domains as issuers, and paying for a second zone or a certificate
  add-on.
- **Add sign-in to each app.** Every relying party would be rewritten, Uptime most of all, since
  its user profiles live in the provider.

## Context

### What r3-auth has today

- **Sign-in:** GitHub through `remix/auth` (`app/services/github-login.ts`), matched to a subject by
  GitHub's `node_id` in `connections`. The address comes from `/user/emails` and is accepted only
  when GitHub marks it verified.
- **Passwords:** email and password, with registration behind `prompt=create`, plus forgot, reset
  and email verification. This works, but production has no `credentials` rows.
- **Provider:** authorization code with PKCE, refresh tokens, client credentials, introspection,
  revocation, discovery, JWKS, userinfo, and RP-initiated, back-channel and front-channel logout.
  ES256 keys live in R2. Clients are registered in the admin UI.
- **Email:** Cloudflare Email Sending through `@sdxc/mail`, via a queue.
- **Abuse controls:** five rate limiters (authorize, login, token, introspect, revoke).
- **Size:** ~16.8k source lines, ~12.9k test lines, and 21 executable `.spec` files.

### What relying parties depend on

Nothing in this ADR changes the contract they rely on: the issuer (`auth.sergiodxa.com`, frozen),
the endpoints, the scopes and the claims. One claim needs care. The blog parses
`preferred_username` as a required string. `subjects.username` is `NOT NULL` and unique, and r3-auth
emits it as `preferred_username`. So every new subject must get a username, whatever way it signed
up.

### What already exists to build with

- `@sdxc/passkey` covers the browser ceremony (`/client`) and the verifying relying party
  (`/server`). It runs on WebCrypto, so it works on Workers.
- `@sdxc/crypto` provides `randomToken` and constant-time comparison.
- `@sdxc/captcha` provides Turnstile, and `@sdxc/rate-limit` the counters.
- `remix/auth` ships providers for Google, Microsoft and generic OIDC beside GitHub.
- auth-saas's magic-link and passkey modules (`app/models/tenant/magic-link.ts`, `passkeys.ts`)
  and their tests are a reference for the edge cases. The code is reread and adapted, never
  imported, and dropped with the app.

## Decision

**Keep r3-auth as the single identity provider, lift its freeze, add passkeys and email one-time
codes to it, and remove auth-saas.** Relying parties are not changed. Third-party sign-in such as
GitHub, and Google later, is connected once, in the provider, and every app gets it.

### Email one-time codes

- The sign-in screen at `/authorize` asks for an email and sends a 6-digit code to it. One form
  serves sign-in and sign-up: the server decides from the email. A code works across devices and
  inside an app's built-in browser, where a magic link would open in the wrong browser.
- A code is single-use and expires after 10 minutes. It is stored as a hash, bound to the browser
  that asked for it, and burnt after 5 wrong attempts. Requesting a new code replaces the old
  one.
- Rate limits apply per email and per IP (IPv6 grouped by `/64`). Sends go through the existing
  mail queue. Turnstile guards the email step once its keys exist in Cloudflare
  ([r3-auth ADR-027](./r3-auth/ADR-027-bot-check-on-forms-that-mail-a-typed-address.md)).
- The first verified code for an unknown email creates the subject with `email_verified_at` set.
  It gets a neutral username, `user-` and six random characters, which the person can change at
  onboarding or on the profile page. Display name defaults to the username. Nothing is taken from
  the address, because apps show the name and the picture's URL contains the username.

### Passkeys

- New `passkeys` table: credential id, public key, sign count, transports, subject id, a name, and
  created and last-used times. Verification uses `@sdxc/passkey/server`.
- **Passkeys are only ever added by a signed-in subject**, from the account page or right after a
  sign-in. So whoever adds one has already proved the email by code or by GitHub. There is no
  "register a passkey for this email" step, which is the shape that let auth-saas's earlier code
  attach a passkey to someone else's account (ADR-010, defect 2).
- `/authorize` offers passkey sign-in with discoverable credentials and the browser's autofill UI.
  Email code stays as the fallback and the recovery path.
- The account page lists, renames and removes passkeys. Removing the last one never locks anyone
  out, since email codes always work.

### Edge cases each flow must handle

These come from reading auth-saas's magic-link, mail-budget and passkey modules and their tests
before deleting them. Each one becomes a `.spec` case or a test in r3-auth.

**Email codes**

- **No account enumeration among code sign-ins.** A known address, an unknown one and a
  rate-limited one get the same code screen. An address with a password is asked for it instead
  (r3-auth ADR-005).
- **An address that cannot be normalized** (lowercased, trimmed, valid) is refused before anything
  is sent.
- **Budgets per address:** 3 codes per 15 minutes and 10 a day, counted on the address's code row
  because Cloudflare's rate-limit bindings only count over 10 or 60 seconds. The per-IP sign-in
  budget also applies, so one client spraying many addresses is refused too.
- **A new request replaces the outstanding one** for that address: the old code stops working.
- **Bound to the browser that asked.** The stored hash covers a nonce that only that browser's
  server-side session holds. A code entered in another browser gets its own message, and does not
  use up the attempt.
- **Consumed exactly once.** Two simultaneous submissions of one code produce one session. On D1
  that means a single conditional statement that clears the code only if it is still the one read,
  never a read followed by an unconditional write. Wrong attempts and new requests are guarded
  the same way.
- **Wrong codes count down.** The screen shows the attempts left, and the fifth wrong code destroys
  the attempt.
- **Where to go after sign-in is stored with the attempt.** The pending `/authorize` request is
  saved when the code is requested and is never taken from the form that submits the code.
- **Expired attempts are swept by the existing daily clean-up job**, and the person can cancel an
  attempt and start over.
- **No secret in a URL.** The address and the code travel only in form bodies, and the code screen's
  URL is the same for everyone, so the app-wide `strict-origin-when-cross-origin` policy leaks
  nothing. A magic link would have needed `no-referrer`.

**Passkeys**

- **Ceremony challenges** are single-use and expire after 5 minutes. Each lives in the browser's
  server-side session, one per ceremony, and reading it spends it, so nothing is left to sweep.
- **Registration excludes the subject's existing credentials**, so one authenticator is never
  enrolled twice.
- **A new passkey is labelled from the enrolling browser's User-Agent** when the person gives no
  name.
- **A signature-counter regression suspends the credential**, and logs it separately from a
  tampered assertion. A suspended credential presented again is refused, and the account page
  marks it suspended.
- **The assertion's user handle must name the passkey's owner**, and recording its counter is a
  conditional write, so one assertion cannot sign in twice.
- **Listing, renaming and removing are scoped to the signed-in subject.** A listing never includes
  key material.
- **Adding a passkey sends an email** to the account's address, through the same path as the
  existing new-sign-in alert.

### One account per verified email

A subject is its verified email address. Every way in ends at that subject:

- **Email code:** proves the email directly.
- **GitHub (and Google later):** links to an existing subject only when the provider reports that
  email as verified. Otherwise it is refused, with a message to sign in by email code first.
- **Passkey:** added only by a signed-in subject, as above.

### Passwords stay optional

Superseded on 2026-12-16: passwords stay, as an optional way in that a person creates after
proving their address
([r3-auth ADR-005](./r3-auth/ADR-005-one-sign-in-flow-with-optional-passwords.md)).

### auth-saas is removed

`apps/auth-saas` and its Vitest projects in the root `vite.config.ts` are deleted. Its ADRs stay in
`docs/adr/auth-saas/`, marked Superseded by this ADR, as the record of what was designed.
`@sdxc/passkey` and the other packages it used stay.

## Implementation Plan

### Phase 0 — nothing waits

- Blog comments ship on their own email codes (blog ADR-012), independent of this ADR.
- Record that r3-auth is no longer frozen.

### Phase 1 — remove auth-saas (done 2026-12-15)

- [x] Before deleting it, read its magic-link and passkey modules and tests, and note the edge
      cases for Phases 2 and 3 in this ADR ("Edge cases each flow must handle").
- [x] Delete `apps/auth-saas`, its `vite.config.ts` projects, its launch configuration, its
      layout-guard entry and its README line, and drop it from the sdxc.dev showcase.
- [x] Mark every ADR in `docs/adr/auth-saas/` (ADR-045 was already superseded) and
      [ADR-010](./ADR-010-auth-saas-completion-and-tenant-migration.md) Superseded by this ADR.

### Phase 2 — email codes

- [x] The `.spec` URL contract and the browser step to the code screen, plus router, service and
      model tests for sign-in, sign-up, expiry, attempts, replacement, other-browser codes and
      rate limits.
- [x] The `email_codes` table and migration, the `/authorize` email step (`POST /authorize/email`)
      and code step (`/authorize/code`, `POST /authorize/code/cancel`), the email template, the
      neutral username, and the daily sweep of stale code rows.
- [x] Turnstile on the email step, `/recover` and `/password/forgot`, off while its keys are unset
      (r3-auth ADR-027).
- [ ] Add `auth.sergiodxa.com` to the Turnstile widget shared with Uptime, set its secret, and deploy,
      as the app's README lays out under "Bot check". Blog comments open after this.
- [ ] Exit: a new person signs up by code through the blog's sign-in, and the blog receives a valid
      `preferred_username`. This needs the deploy in Phase 5.

### Phase 3 — passkeys

- [x] `passkeys` table and migration, enrolment, renaming and removal on `/account/passkeys`, and
      passkey sign-in on `/authorize` with a button and the browser's autofill menu.
- [x] A `.spec` for the pages and guards, and router tests that drive `@sdxc/passkey/testing`'s
      software authenticator through enrolment, sign-in, replay, a cloned key and a mismatched
      user handle. A headless browser has no authenticator, so the ceremonies run there.
- [x] Offer enrolment right after a sign-in by code or GitHub, before returning to the app. The
      proved sign-in waits in the browser's session for up to 10 minutes; adding a passkey or
      "Not now" completes it, and a new authorization request drops it. Only a subject with no
      passkey is asked, and "Not now" stops that browser asking for 180 days.
- [ ] Exit: the author signs in to every app with a passkey, on desktop and phone.

### Phase 4 — linking rules

- [x] Enforce the one-account-per-verified-email rule on the GitHub path, with regression tests for a
      GitHub account whose email is unverified, and for one whose email belongs to another subject.
      r3-auth ADR-009 records the rules, and the code asked for before adding a password.

### Phase 5 — security review and deploy

- [x] Review the new flows end to end with the `owasp-security-check` skill. Fix each finding with a
      regression test (r3-auth ADR-008 records what changed).
- [x] Set `TWO_STEP_SECRET` with `cf workers secrets update`, to the output of
      `openssl rand -base64 32` (r3-auth ADR-007). It can never be changed afterwards.
- [x] Deploy with `sdxc deploy` (it migrates, then deploys).
- [ ] Smoke-check a whole sign-in from the blog, the reader and uptime.

### Later

- Google through `remix/auth`, under the same linking rule.
- Rename `apps/r3-auth` to `apps/auth`, as r3-auth ADR-001 Phase 8 planned. It is cosmetic, and it
  touches CI, the deploy workflow and the Vitest projects.
- Blog: a separate ADR on whether commenters can sign in through the provider instead of, or
  beside, the blog's own codes.

## Consequences

### Positive

- The public can sign in to the blog, reader and uptime with an email code or a passkey, and
  Uptime customers no longer need GitHub.
- No relying party changes: same issuer, endpoints and claims.
- Third-party sign-in is connected once, and every app gets it.
- One small provider to own, instead of a 60k-line platform no traffic reaches. Running cost stays
  where it is today.

### Negative

- The issuer stays scheme-less and frozen, which OpenID Connect does not allow, and `@sdxc/auth`
  keeps its special case for it.
- PKCE still accepts `plain`, and requests without a challenge. Making `S256` mandatory waits until
  every relying party is confirmed to send it.
- The work spent on auth-saas is discarded, except as a reference read before deleting it.
- Every new way to sign in is now code in r3-auth's single production deployment, so each phase
  ships behind its `.spec` and the review.

### Neutral

- The freeze recorded on 2026-10-24 is lifted. New provider work lands in r3-auth.
- Blog comments are unaffected by every phase.

## Alternatives Considered

### 1. Deploy auth-saas as a single-operator provider

All the flows already exist there. But it needs a multi-tenant routing test, the
custom-domain-as-issuer change, a second zone or a certificate add-on, and 60k lines of upkeep. In
exchange it offers a SaaS layer that will not be sold. Rejected.

### 2. Sign-in inside each app

The fewest moving parts once done. It needs a rewrite of every relying party: Uptime would need a
local users table, invites and digests rebuilt without the provider, and a migration of its
`subject_id` links. Every third-party provider would also be connected once per app. Rejected.

### 3. Leave r3-auth GitHub-only

No work, but readers cannot sign in and Uptime keeps losing customers without GitHub. Rejected.

## References

- [r3-auth ADR-001: Port auth to Remix v3](./r3-auth/ADR-001-port-auth-to-remix-v3.md)
- [r3-auth ADR-003: Session public id](./r3-auth/ADR-003-session-public-id.md)
- [ADR-010: Auth SaaS Completion and Tenant Migration](./ADR-010-auth-saas-completion-and-tenant-migration.md)
- [auth-saas ADR-040: Magic Link Sign-In](./auth-saas/ADR-040-magic-link-sign-in.md), the reference for
  the code flow's edge cases
- [blog ADR-012: Serialized Fiction and Comments](./blog/ADR-012-serialized-fiction-and-comments.md)
