```typescript {% title="app/http/middleware/rate-limit.ts" %}
import type { Middleware } from "remix/router";

import { getClientIP } from "@sdxc/get-client-ip";
import { env } from "cloudflare:workers";

export default function rateLimit(limit = 100): Middleware {
	return async (ctx, next) => {
		let ip = getClientIP(ctx.request);
		let client = ip?.network({ v4: 32, v6: 64 }).toString() ?? "unknown";
		let key = `rate-limit:${client}`;

		let spent = Number((await env.LIMITS.get(key)) ?? "0");
		if (spent >= limit) return new Response(null, { status: 429 });

		await env.LIMITS.put(key, String(spent + 1), { expirationTtl: 60 });
		return next();
	};
}
```
