# ADR-027: Forms That Mail a Typed Address Check for Bots

## Status

**Accepted** - 2026-12-17. The site key is set; the check starts with the next deploy, which needs the
secret.

## Background

The blog is about to open comments that sign in here, so bots will reach the form that emails a sign-in
code to any address.

## Context

- Codes are limited to 3 per 15 minutes and 10 a day for an address, and to 10 requests a minute for an
  IP. Many IPs writing to many addresses pass both.
- `/recover` and `/password/forgot` also email an address somebody typed while signed out.
- `cf deploy` refuses a declared secret that is not set.
- Moving between pages inside the app keeps the first page's Content Security Policy.

## Decision

**The three forms that mail a typed address carry a Cloudflare Turnstile check.** Asking again for the
address this browser already passed for takes no second check, since that address's own limit bounds it.

**The check runs before anything is looked up**, after the rate limit, so a refusal says nothing about
whether the address has an account.

**When Turnstile cannot answer, the form goes on.** A wrong secret counts as that. It is logged,
`/health` warns, and the rate limits still apply. A token too long to be real is refused here, so nobody
can cause an outage for themselves.

**The widget is shared with Uptime, so a check counts only on the host it was passed on.** Cloudflare
names that host in its answer, and any other host, or none, is refused. Cloudflare's test keys always
name `example.com`, so they skip this.

**Without keys there is no check, and production deploys without them.** The site key is a constant in
`cloudflare.config.ts`; filling it in also declares the secret.

**Without JavaScript these forms cannot be sent**, and the page says so. Sign-in points to GitHub.

**Pages with the check are always loaded whole**, so their own policy applies and Turnstile's frame loads.

## Consequences

- A Turnstile outage leaves these forms as protected as they were before it.
- Someone who blocks Turnstile cannot get a code, and signs in with a passkey or GitHub.
- People's browsers talk to Turnstile on these pages, which the privacy policy says while the check is on.
- Changing the widget's secret means setting it on both workers.

## Alternatives Considered

### Refusing when Turnstile does not answer

Rejected: an outage at Cloudflare would lock out everyone who signs in by code, and the rate limits
already bound what a bot can send meanwhile.

### Checking every request for a code

Rejected: "Send a new code" would need a widget on the code screen, and it can only reach an address that
already passed.

### Turning the check on only after many requests

Rejected: it needs shared counters, and the first messages of every burst would still go out.
