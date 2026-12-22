# @sdxc/rolling-cookie-middleware

Router middleware that renews a cookie on every request, so it expires after a time without any.

## Installation

```sh
npm add @sdxc/rolling-cookie-middleware
```

It goes on a `remix/router` middleware chain, so [`@remix-run/fetch-router`](https://www.npmjs.com/package/@remix-run/fetch-router) and [`@remix-run/cookie`](https://www.npmjs.com/package/@remix-run/cookie) install alongside it.

## Usage

### Expire a cookie after 30 minutes without a request

Give the cookie the `maxAge` it lives without a request, and set it in a handler as usual. Each later response sends it again with the same value and a whole `maxAge`.

```typescript
import { rollingCookie } from "@sdxc/rolling-cookie-middleware";
import { createCookie } from "remix/cookie";
import { createRouter } from "remix/router";

let visit = createCookie("visit", { maxAge: 30 * 60, httpOnly: true, secure: true });

let router = createRouter({ middleware: [rollingCookie(visit)] });

// Cookie: visit=abc -> Set-Cookie: visit=abc; Max-Age=1800; …
// no cookie         -> no Set-Cookie
```

### Change or clear it in a handler

A response that sets the cookie itself is sent as it is, so a handler's new value or `Max-Age=0` wins.

```typescript
router.post("/sign-out", async () => {
	let cleared = await visit.serialize("", { maxAge: 0 });
	return new Response("Signed out", { headers: { "Set-Cookie": cleared } });
});
```

## API

### `rollingCookie(cookie: Cookie): Middleware`

Returns a middleware that adds `Set-Cookie` with the value the request carried. It throws when the cookie has no positive `maxAge`. The response goes out unchanged when:

- the request has no such cookie, or one whose signature is wrong
- the response already sets a cookie with that name
- a shared cache may keep the response: `Cache-Control`, `CDN-Cache-Control` or `Cloudflare-CDN-Cache-Control` names a lifetime or `public`, without `private` or `no-store`
- the response switches protocols (`101`)

## Pattern: Give Every Visit An Id

Start the cookie in a middleware after `rollingCookie()`. The id lasts as long as someone keeps using the site, and a new one starts after 30 minutes away.

```typescript
import type { Middleware } from "remix/router";

import { rollingCookie } from "@sdxc/rolling-cookie-middleware";
import { generateUUID } from "@sdxc/uuid/v4";
import { createCookie } from "remix/cookie";
import { createRouter } from "remix/router";

let visit = createCookie("visit", { maxAge: 30 * 60, httpOnly: true, secure: true });

let startVisit: Middleware = async (context, next) => {
	let current = await visit.parse(context.request.headers.get("Cookie"));
	let response = await next();
	if (current) return response;

	let started = new Response(response.body, response);
	started.headers.append("Set-Cookie", await visit.serialize(generateUUID()));
	return started;
};

let router = createRouter({ middleware: [rollingCookie(visit), startVisit] });
```

## Pattern: Remember A Draft While Someone Is Active

Keep the id of an unfinished form in the cookie. It is forgotten an hour after the last page view, with no job to clean it up.

```typescript
import { rollingCookie } from "@sdxc/rolling-cookie-middleware";
import { createCookie } from "remix/cookie";
import { createRouter } from "remix/router";

let draft = createCookie("draft", { maxAge: 60 * 60, httpOnly: true, secrets: ["s3cr3t"] });
let router = createRouter({ middleware: [rollingCookie(draft)] });

router.post("/drafts/:id", async ({ params }) => {
	return new Response("Saved", {
		headers: { "Set-Cookie": await draft.serialize(params.id) },
	});
});
```

## Pattern: Renew Several Cookies

Call it once per cookie. Each keeps its own `maxAge`.

```typescript
import { rollingCookie } from "@sdxc/rolling-cookie-middleware";
import { createCookie } from "remix/cookie";
import { createRouter } from "remix/router";

let visit = createCookie("visit", { maxAge: 30 * 60 });
let campaign = createCookie("campaign", { maxAge: 7 * 24 * 60 * 60 });

let router = createRouter({ middleware: [rollingCookie(visit), rollingCookie(campaign)] });
```

## Pattern: Pages Kept By A CDN

A CDN that stores a response stores its `Set-Cookie` too, and would hand it to everybody. A response marked as shared is therefore left alone, and the cookie is renewed by the next one that is not.

```typescript
import { rollingCookie } from "@sdxc/rolling-cookie-middleware";
import { createCookie } from "remix/cookie";
import { createRouter } from "remix/router";

let visit = createCookie("visit", { maxAge: 30 * 60 });
let router = createRouter({ middleware: [rollingCookie(visit)] });

router.get("/logo.svg", () => {
	return new Response("<svg />", { headers: { "Cache-Control": "public, max-age=3600" } });
});

// GET /logo.svg -> no Set-Cookie
```

A cache told to store responses that say nothing about caching needs `Cache-Control` on them, so put middleware that adds it after this one in the chain.

## Pattern: Limits The Server Enforces

The browser is what drops the cookie, so somebody can keep sending an old one. When the limit protects something, store the time in the value as well and check it.

```typescript
import { createCookie } from "remix/cookie";

let unlocked = createCookie("unlocked", { maxAge: 15 * 60, secrets: ["s3cr3t"] });

/** Whether the page was unlocked less than eight hours ago, however active the visitor is. */
export async function isUnlocked(request: Request): Promise<boolean> {
	let since = Number(await unlocked.parse(request.headers.get("Cookie")));
	return since > Date.now() - 8 * 60 * 60 * 1000;
}
```

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published, written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/rolling-cookie-middleware": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
