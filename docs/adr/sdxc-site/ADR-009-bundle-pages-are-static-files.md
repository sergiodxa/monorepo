# ADR-009: Bundle Pages Are Static Files

## Status

**Accepted** - 2027-01-01

## Background

Every GET page on sdxc.dev invoked the Worker, including pages whose only inputs are files
in the deploy. Those invocations counted against the account's Worker budget.

## Decision

After `vp build`, `scripts/prerender.ts` writes every stored path, its Markdown twin, and
`404.html` into `.cloudflare/output/v0/workers/default/assets`. Cloudflare serves a matching file without invoking the
Worker. `notFoundHandling` is `404-page`, so an unknown path does not invoke the Worker
either. Every live path is named in `runWorkerFirst`: search, stats, contact, feedback,
MCP, health, frames, examples, webhooks, reports, showcase index, demo redirects, legacy
API redirects, the icons gallery, and social-card `.png` files. A `.png` miss falls through
to the asset directory so a showcase cover still serves.

`/showcase` stays on the Worker because `?kind=` is still rendered there. `/docs/contact`
stays because of `?sent=` and `?page=`. `/pkg/icons/gallery` stays because `?q=` and the
style parameters are still rendered there. Docs `?filter=` and `?feedback=sent` are applied
in the browser on a stored page.

KV regions on home, philosophy, sponsors and the changelog are lazy frames. Their
responses carry `Cache-Control: public, max-age=3600`. Workers Caching stays off.

## Consequences

A stored page costs no Worker invocation. A live path must stay in `runWorkerFirst`, or
Cloudflare answers `404.html` without asking the Worker. Accepting `text/markdown` on an
HTML URL cannot run for a stored file, so each page's `.md` twin is stored beside it.

## References

- [ADR-248](../ADR-248-demos-on-their-own-host.md)
