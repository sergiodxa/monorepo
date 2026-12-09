```typescript {% title="app/initializers/router.ts" %}
import { env } from "cloudflare:workers";
import { KVSessionStorage } from "@sdxc/session-storage-kv";
import { createCookie } from "remix/cookie";
import { session } from "remix/middleware/session";
import { createRouter } from "remix/router";

const COOKIE = createCookie("__session", {
	httpOnly: true,
	sameSite: "Lax",
	secure: true,
	secrets: [env.COOKIE_SECRET],
});

export const webRouter = createRouter({
	middleware: [session(COOKIE, new KVSessionStorage(env.SESSIONS))],
});

webRouter.get("/", (ctx) => {
	let userId = ctx.session.get("userId");
	return new Response(userId ? `Hello ${userId}` : "Hello stranger");
});
```
