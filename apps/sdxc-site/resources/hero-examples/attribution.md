```typescript {% title="app/initializers/router.ts" %}
import { attribution } from "@sdxc/attribution/middleware";
import { env } from "cloudflare:workers";
import { createCookie } from "remix/cookie";
import { createRouter } from "remix/router";

import { createSubscriber } from "~/app/models/subscribers";

const cookie = createCookie("attribution", {
	maxAge: 60 * 60 * 24 * 90,
	httpOnly: true,
	secure: true,
	secrets: [env.COOKIE_SECRET],
});

export const webRouter = createRouter({
	middleware: [attribution({ store: cookie })],
});

webRouter.post("/subscribe", async (ctx) => {
	let { first, last } = ctx.attribution;
	await createSubscriber({ firstTouch: first?.channel, lastTouch: last?.channel });
	return new Response(null, { status: 204 });
});
```
