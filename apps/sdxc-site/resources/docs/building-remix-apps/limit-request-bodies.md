---
title: Limit the size of request bodies
description: Answer 413 to a body that is too large, for the whole router, for one route, and with a higher limit where people upload files.
section:
    title: Routing & forms
    order: 4
order: 4.5
lastUpdated: 2026-12-24
outcomes:
    - "How to cap every request body with one middleware"
    - "How to lower the limit on one route and raise it on another"
    - "How to answer an oversized body in your API's error format"
---

`await ctx.request.json()` holds the whole body in memory, whatever its size. `bodyLimit()` from
[`@sdxc/http`](/pkg/http) sets a ceiling: a larger body is answered `413`, and no handler reads past
the limit.

```bash
npm add @sdxc/http @sdxc/lazy-route remix
```

## Cap every body

Add it to the router ahead of anything that reads the body, `formData()` included:

```typescript {% title="app/initializers/router.ts" %}
import { bodyLimit } from "@sdxc/http/middleware/body-limit";
import { formData } from "remix/middleware/form-data";
import { createRouter } from "remix/router";

const MAX_BODY_BYTES = 1024 * 1024;

export function createWebRouter() {
	return createRouter({
		middleware: [bodyLimit({ maxBytes: MAX_BODY_BYTES }), formData()],
	});
}
```

A request whose `Content-Length` is over the limit is refused before your handler runs. One that
streams without a length is counted as it is read, and answered `413` even if the handler catches
the error. Requests with no body pass straight through.

> [!NOTE]
> A streamed body can cross the limit partway through a handler. Read the body before you write
> anything.

## Lower the limit on one route

An endpoint that takes small messages can have a smaller limit of its own. When two limits apply,
the smaller one wins:

```typescript {% title="app/initializers/router.ts" %}
router.map(
	routes.pings,
	lazy(
		() => import("~/app/http/controllers/pings"),
		[bodyLimit({ maxBytes: 16 * 1024 })],
	),
);
```

## Raise it for uploads

The router's limit runs before any route's middleware, so a higher limit is decided there. Pass a
function, which receives the request context:

```typescript {% title="app/initializers/router.ts" %}
import { createMatcher } from "remix/route-pattern/match";

const PHOTO_UPLOAD = createMatcher(routes.photos.create.pattern);
const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;

bodyLimit({
	maxBytes: (ctx) =>
		PHOTO_UPLOAD.match(ctx.url) ? MAX_UPLOAD_BYTES : MAX_BODY_BYTES,
});
```

A multipart form carries its fields and boundaries beside the file, so leave some room above the
largest file you accept. `formData()` has a limit for each file too, 2 MiB unless you pass
`maxFileSize`.

## Answer in your API's format

The default answer is plain text. `refuse` builds your own:

```typescript
bodyLimit({
	maxBytes: MAX_BODY_BYTES,
	refuse: () => Response.json({ error: "too_large" }, { status: 413 }),
});
```

## Test the limit

Send one byte more than you accept:

```typescript {% title="app/initializers/router.test.ts" %}
import { expect, test } from "vitest";

import { createWebRouter } from "~/app/initializers/router";

test("refuses a body over the limit", async () => {
	let response = await createWebRouter().fetch(
		new Request("https://example.com/pings", {
			method: "POST",
			headers: { "Content-Type": "text/plain" },
			body: "a".repeat(16 * 1024 + 1),
		}),
	);

	expect(response.status).toBe(413);
});
```

## Where to go next

- [Validate forms and route params](/docs/building-remix-apps/forms-and-params): check what a body
  within the limit says.
- [Fetch URLs a stranger chose](/docs/identity-and-security/fetch-untrusted-urls): the same ceiling
  for responses you download.
