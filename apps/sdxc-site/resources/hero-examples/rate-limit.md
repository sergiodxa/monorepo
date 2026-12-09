```typescript {% title="app/http/middleware/api-rate-limit.ts" %}
import { env } from "cloudflare:workers";
import { CloudflareAdapter } from "@sdxc/rate-limit";
import { rateLimit } from "@sdxc/rate-limit/middleware";

export const apiRateLimit = rateLimit({
	adapter: new CloudflareAdapter(env.API_RATE_LIMITER, {
		limit: 20,
		window: "1 minute",
	}),
	prefix: "api",
	key: (context) => context.request.headers.get("X-Client-Id") ?? "anonymous",
});
```
