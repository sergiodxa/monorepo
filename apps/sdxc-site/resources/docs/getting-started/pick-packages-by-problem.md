---
title: Pick packages by problem
description: A map from the task in front of you to the packages that solve it and the guide that puts them to work, grouped by the kind of work rather than by package.
section:
    title: Packages à la carte
    order: 1.5
order: 5
lastUpdated: 2026-10-25
outcomes:
    - "What package solves the task in front of you"
    - "Where the guide that composes those packages is"
    - "What else a package usually arrives with, so you install them together"
---

You know the problem and want the package. Each table below starts from a task, names the
packages that solve it, and links the guide that puts them to work. The packages in one row are
installed together, at one release, as [Install and pin](/docs/getting-started/install-and-pin)
describes, and every package missing here is listed on the [API reference](/pkg).

## Handle failures and validate input

| I need to…                                          | Packages                          | Guide                                                                         |
| --------------------------------------------------- | --------------------------------- | ----------------------------------------------------------------------------- |
| return failures as values instead of throwing       | [`@sdxc/result`](/pkg/result)     | [`Result` everywhere](/docs/conventions/result-everywhere)                    |
| validate form posts, query strings and route params | [`@sdxc/validate`](/pkg/validate) | [Validate forms and route params](/docs/building-remix-apps/forms-and-params) |
| answer a failure as an RFC 9457 problem document    | [`@sdxc/problem`](/pkg/problem)   | [Errors as responses](/docs/conventions/errors-as-responses)                  |

## Answer HTTP requests

| I need to…                                             | Packages                                                                                                                 | Guide                                                                                       |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| answer JSON with a named status, outside any framework | [`@sdxc/response`](/pkg/response)                                                                                        | [Use the packages outside Remix](/docs/getting-started/outside-remix)                       |
| set cache headers on a response in a Remix app         | [`@sdxc/http`](/pkg/http)                                                                                                | [Cache on Cloudflare Workers](/docs/data-and-background-work/cache-on-workers)              |
| redirect to one canonical host and path                | [`@sdxc/no-www-middleware`](/pkg/no-www-middleware), [`@sdxc/trailing-slash-middleware`](/pkg/trailing-slash-middleware) | [Canonical URLs, lazy routes and header fields](/docs/building-remix-apps/router-utilities) |
| read the caller's IP address and classify it           | [`@sdxc/get-client-ip`](/pkg/get-client-ip), [`@sdxc/ip`](/pkg/ip)                                                       | [Client addresses and networks](/docs/identity-and-security/client-addresses)               |
| fetch a URL someone else chose, within bounds          | [`@sdxc/outbound`](/pkg/outbound)                                                                                        | [Fetch URLs a stranger chose](/docs/identity-and-security/fetch-untrusted-urls)             |
| refuse a request body that is too large                | [`@sdxc/http`](/pkg/http)                                                                                                | [Limit the size of request bodies](/docs/building-remix-apps/limit-request-bodies)          |

## Build an API

| I need to…                                          | Packages                                                                         | Guide                                                                           |
| --------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| build a JSON API that answers failures as problems  | [`@sdxc/problem`](/pkg/problem), [`@sdxc/http`](/pkg/http)                       | [Build a JSON API with problem details](/docs/http-apis/json-apis)              |
| page a list by offset or keyset                     | [`@sdxc/pagination`](/pkg/pagination), [`@sdxc/link-header`](/pkg/link-header)   | [Paginate lists](/docs/http-apis/paginate-lists)                                |
| limit how often a caller may ask                    | [`@sdxc/rate-limit`](/pkg/rate-limit)                                            | [Client addresses and networks](/docs/identity-and-security/client-addresses)   |
| describe the API as an OpenAPI 3.1 document         | [`@sdxc/openapi`](/pkg/openapi), [`@sdxc/json-schema`](/pkg/json-schema)         | [Describe your API with OpenAPI](/docs/http-apis/openapi)                       |
| make a create safe to retry, accept partial updates | [`@sdxc/idempotency`](/pkg/idempotency), [`@sdxc/merge-patch`](/pkg/merge-patch) | [Idempotent writes and JSON Merge Patch](/docs/http-apis/safe-writes)           |
| write a typed client for someone else's API         | [`@sdxc/api-client`](/pkg/api-client)                                            | [Write a typed API client](/docs/http-apis/api-clients)                         |
| expose the app to AI agents over MCP                | [`@sdxc/mcp`](/pkg/mcp)                                                          | [Expose your app over MCP](/docs/operations-and-testing/mcp-server)             |
| call a Streamable HTTP MCP endpoint from code       | [`@sdxc/mcp`](/pkg/mcp)                                                          | [Call an MCP server](/docs/operations-and-testing/mcp-client)                   |
| point handshake-era agents at a modern-only MCP URL | [`@sdxc/mcp`](/pkg/mcp)                                                          | [Bridge Agents to a modern MCP server](/docs/operations-and-testing/mcp-bridge) |

## Sign people in and decide what they may do

| I need to…                                      | Packages                                                                                | Guide                                                                        |
| ----------------------------------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| sign people in with an OpenID Connect provider  | [`@sdxc/auth`](/pkg/auth), [`@sdxc/session-storage-kv`](/pkg/session-storage-kv)        | [Sign in with OpenID Connect](/docs/identity-and-security/sign-in-with-oidc) |
| issue and verify JWTs and publish a JWKS        | [`@sdxc/jwt`](/pkg/jwt)                                                                 | [Issue and verify JWTs](/docs/identity-and-security/json-web-tokens)         |
| add passkeys                                    | [`@sdxc/passkey`](/pkg/passkey)                                                         | [Add passkeys](/docs/identity-and-security/passkeys)                         |
| add TOTP two-factor sign-in                     | [`@sdxc/crypto`](/pkg/crypto), [`@sdxc/qr`](/pkg/qr)                                    | [Add two-factor sign-in with TOTP](/docs/identity-and-security/two-factor)   |
| decide who can do what                          | [`@sdxc/authz`](/pkg/authz)                                                             | [Decide who can do what](/docs/identity-and-security/authorization)          |
| mint record ids, random identifiers and secrets | [`@sdxc/uuid`](/pkg/uuid), [`@sdxc/typeid`](/pkg/typeid), [`@sdxc/crypto`](/pkg/crypto) | [Identifiers and secrets](/docs/conventions/identifiers-and-secrets)         |

## Secure the app

| I need to…                                    | Packages                                                                                                  | Guide                                                                            |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| hash, sign and encrypt with Web Crypto        | [`@sdxc/crypto`](/pkg/crypto)                                                                             | [Hash, sign and encrypt with Web Crypto](/docs/identity-and-security/web-crypto) |
| send CSP, HSTS and Permissions-Policy headers | [`remix`](https://www.npmjs.com/package/remix) `csp()`, [`@sdxc/security-headers`](/pkg/security-headers) | [Security headers and CSP](/docs/identity-and-security/security-headers)         |
| receive and send signed webhooks              | [`@sdxc/webhooks`](/pkg/webhooks)                                                                         | [Receive and send webhooks](/docs/identity-and-security/webhooks)                |
| stop bots on a public form                    | [`@sdxc/honeypot`](/pkg/honeypot), [`@sdxc/captcha`](/pkg/captcha)                                        | [Protect forms from bots and abuse](/docs/identity-and-security/protect-forms)   |
| mask swear words and flag slurs               | [`@sdxc/profanity`](/pkg/profanity)                                                                       | [Protect forms from bots and abuse](/docs/identity-and-security/protect-forms)   |
| score submitted content for spam              | [`@sdxc/spam`](/pkg/spam)                                                                                 | [Protect forms from bots and abuse](/docs/identity-and-security/protect-forms)   |

## Publish content

| I need to…                                          | Packages                                                                                                           | Guide                                                                             |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| parse markdown with typed frontmatter and render it | [`@sdxc/markdown`](/pkg/markdown)                                                                                  | [A markdown content pipeline](/pkg/markdown/guides/pipeline)                      |
| highlight code blocks                               | [`@sdxc/highlight`](/pkg/highlight)                                                                                | [A markdown content pipeline](/pkg/markdown/guides/pipeline)                      |
| publish RSS, Atom and JSON feeds                    | [`@sdxc/feed`](/pkg/feed), [`@sdxc/rss`](/pkg/rss), [`@sdxc/atom`](/pkg/atom), [`@sdxc/json-feed`](/pkg/json-feed) | [Publish RSS, Atom and JSON feeds](/docs/content-and-feeds/publish-feeds)         |
| serve a sitemap, `robots.txt` and structured data   | [`@sdxc/sitemap`](/pkg/sitemap), [`@sdxc/robots`](/pkg/robots), [`@sdxc/seo`](/pkg/seo)                            | [SEO, sitemaps and robots.txt](/docs/building-remix-apps/seo-sitemaps-and-robots) |

## Read and write file formats

| I need to…                                     | Packages                            | Guide                                                                         |
| ---------------------------------------------- | ----------------------------------- | ----------------------------------------------------------------------------- |
| import and export CSV                          | [`@sdxc/csv`](/pkg/csv)             | [Import and export CSV](/docs/data-and-background-work/csv)                   |
| stream JSON Lines                              | [`@sdxc/jsonl`](/pkg/jsonl)         | [Stream JSON Lines](/docs/data-and-background-work/json-lines)                |
| bundle several files into one ZIP download     | [`@sdxc/zip`](/pkg/zip)             | [Stream several files as a ZIP](/docs/data-and-background-work/zip-downloads) |
| publish calendar feeds and read `.ics` uploads | [`@sdxc/icalendar`](/pkg/icalendar) | [Publish calendar feeds](/docs/content-and-feeds/calendar-feeds)              |
| write invoices and reports as PDF              | [`@sdxc/pdf`](/pkg/pdf)             | [Generate PDF documents](/docs/content-and-feeds/pdf-documents)               |

## Build the interface

| I need to…                                  | Packages                                                                                    | Guide                                                                                         |
| ------------------------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| compose pages from styled components        | [`@sdxc/ui`](/pkg/ui), [`@sdxc/u`](/pkg/u), [`@sdxc/icons`](/pkg/icons/gallery)             | [Build the interface with remix/component](/docs/building-remix-apps/interface-with-remix-ui) |
| translate the app                           | [`@sdxc/i18n`](/pkg/i18n), [`@sdxc/messageformat`](/pkg/messageformat)                      | [Translate your app](/docs/building-remix-apps/translate-your-app)                            |
| slug titles, format dates, compare versions | [`@sdxc/strings`](/pkg/strings), [`@sdxc/dates`](/pkg/dates), [`@sdxc/semver`](/pkg/semver) | [Dates, text and identifiers](/docs/building-remix-apps/values)                               |
| draw social card images in a Worker         | [`@sdxc/png`](/pkg/png), [`@sdxc/font`](/pkg/font), [`@sdxc/raster`](/pkg/raster)           | [Draw social card images](/docs/building-remix-apps/social-card-images)                       |
| draw QR codes                               | [`@sdxc/qr`](/pkg/qr)                                                                       | [Draw QR codes](/docs/building-remix-apps/qr-codes)                                           |
| draw pixel art in code                      | [`@sdxc/pixel-art`](/pkg/pixel-art)                                                         | [Draw pixel art in code](/pkg/pixel-art/guides/drawing)                                       |
| send game sprites from the server           | [`@sdxc/pixel-art`](/pkg/pixel-art)                                                         | [Send game sprites as JSON](/pkg/pixel-art/guides/game-sprites)                               |
| draw tile maps and text with pixels         | [`@sdxc/pixel-art`](/pkg/pixel-art)                                                         | [Draw maps and text with pixels](/pkg/pixel-art/guides/maps-and-text)                         |
| save an animation as a GIF                  | [`@sdxc/gif`](/pkg/gif)                                                                     | [Send game sprites as JSON](/pkg/pixel-art/guides/game-sprites)                               |
| turn a photo into pixel art                 | [`@sdxc/pixel-art`](/pkg/pixel-art), [`@sdxc/image`](/pkg/image)                            | [Turn an image into pixel art](/pkg/pixel-art/guides/from-images)                             |
| accept and shrink GIF uploads               | [`@sdxc/gif`](/pkg/gif), [`@sdxc/image`](/pkg/image)                                        | [Accept animated GIFs](/pkg/gif/guides/uploads)                                               |

## Store data

| I need to…                                   | Packages                                                                                                                                                          | Guide                                                                                            |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| query D1 or a Durable Object's SQLite        | [`@sdxc/data-table-d1`](/pkg/data-table-d1), [`@sdxc/data-table-sqlstorage`](/pkg/data-table-sqlstorage), [`@sdxc/database-middleware`](/pkg/database-middleware) | [Query D1 and Durable Object SQL](/docs/data-and-background-work/databases)                      |
| model tables with scopes and callbacks       | [`@sdxc/data-model`](/pkg/data-model)                                                                                                                             | [Model your tables](/docs/data-and-background-work/data-models)                                  |
| cache values in KV and responses at the edge | [`@sdxc/cache`](/pkg/cache), [`@sdxc/workers-cache`](/pkg/workers-cache)                                                                                          | [Cache on Cloudflare Workers](/docs/data-and-background-work/cache-on-workers)                   |
| load a value once per Worker instance        | [`@sdxc/load-once`](/pkg/load-once)                                                                                                                               | [Keep a value in memory](/docs/data-and-background-work/cache-on-workers#keep-a-value-in-memory) |
| store uploads in R2                          | [`@sdxc/file-storage-r2`](/pkg/file-storage-r2)                                                                                                                   | [Accept PNG avatars and draw placeholders](/docs/building-remix-apps/png-avatars)                |
| search text over SQLite                      | [`@sdxc/search`](/pkg/search)                                                                                                                                     | [Full-text search over SQLite](/docs/data-and-background-work/full-text-search)                  |
| roll out features behind flags               | [`@sdxc/flags`](/pkg/flags), [`@sdxc/flags-engine`](/pkg/flags-engine)                                                                                            | [Feature flags](/docs/data-and-background-work/feature-flags)                                    |
| charge for the app                           | [`@sdxc/billing`](/pkg/billing)                                                                                                                                   | [Charge for your app](/docs/data-and-background-work/billing)                                    |

## Run work in the background and reach people

| I need to…                              | Packages                                             | Guide                                                                               |
| --------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------- |
| run background jobs and cron schedules  | [`@sdxc/jobs`](/pkg/jobs), [`@sdxc/cron`](/pkg/cron) | [Background jobs and cron](/docs/data-and-background-work/jobs-and-cron)            |
| retry on a growing delay                | [`@sdxc/backoff`](/pkg/backoff)                      | [Retry on a growing delay](/docs/data-and-background-work/retry-with-backoff)       |
| send email                              | [`@sdxc/mail`](/pkg/mail)                            | [Send email](/docs/data-and-background-work/send-email)                             |
| send alerts to chat and paging services | [`@sdxc/messaging`](/pkg/messaging)                  | [Send alerts to chat and paging services](/docs/data-and-background-work/messaging) |

## Operate and test

| I need to…                                         | Packages                                                                                                                | Guide                                                                                          |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| log one wide event per request and trace into jobs | [`@sdxc/logger`](/pkg/logger), [`@sdxc/trace-context`](/pkg/trace-context), [`@sdxc/server-timing`](/pkg/server-timing) | [Logs, traces and timings](/docs/operations-and-testing/observability)                         |
| answer `GET /health` for monitors                  | [`@sdxc/health`](/pkg/health)                                                                                           | [Dependency health checks](/docs/operations-and-testing/health-checks)                         |
| hold a package entry to a gzipped size budget      | [`@sdxc/bench`](/pkg/bench)                                                                                             | [Hold a package to a size budget](/docs/operations-and-testing/bundle-size-budgets)            |
| sample HTTP latency against a running app          | [`@sdxc/bench`](/pkg/bench)                                                                                             | [Sample HTTP latency against a running app](/docs/operations-and-testing/http-latency-budgets) |
| build a command line                               | [`@sdxc/cli`](/pkg/cli)                                                                                                 | [Build a command line](/docs/operations-and-testing/build-a-command-line)                      |
| test against Cloudflare bindings in memory         | [`@sdxc/cloudflare-mocks`](/pkg/cloudflare-mocks)                                                                       | [Test Workers apps](/docs/operations-and-testing/testing)                                      |
| generate believable, repeatable test data          | [`@sdxc/sample`](/pkg/sample), [`@sdxc/random`](/pkg/random)                                                            | [Generate believable test data](/docs/operations-and-testing/test-data)                        |
| see a view in any state without a database         | [`@sdxc/stories`](/pkg/stories)                                                                                         | [See every state of a view](/pkg/stories/guides/write-stories)                                 |
| start, generate and upgrade a whole app            | [`@sdxc/kit`](/pkg/kit)                                                                                                 | [The sdxc command](/docs/getting-started/the-sdxc-command)                                     |

## Where to go next

- [Use the packages outside Remix](/docs/getting-started/outside-remix) — which of these run with
  no framework, and how to tell from a package's page.
- [Add packages to an existing app](/docs/getting-started/add-to-an-existing-app) — install the
  packages you picked into the project you have, pinned at one release.
- [`@sdxc` API reference](/pkg) — every package, grouped, with its install line.
