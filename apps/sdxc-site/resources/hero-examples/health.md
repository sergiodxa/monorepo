```typescript {% title="app/http/controllers/health.ts" %}
import type { AppContext } from "~/app/initializers/router";

import { HealthCheck } from "@sdxc/health";
import { env } from "cloudflare:workers";
import { createAction } from "remix/router";

import routes from "~/routes/web";

const PAYMENTS_URL = "https://payments.example.com/healthz";
const health = new HealthCheck<AppContext>({ serviceId: "shop" });

health.probe("database", (ctx) => ctx.db.exec("SELECT 1"), {
	componentType: "datastore",
});
health.probe("cache", () => env.CACHE.get("health"));
health.probe("payments", (_, signal) => fetch(PAYMENTS_URL, { signal }), {
	critical: false,
});

export default createAction(routes.health, (ctx) => health.respond(ctx));
```
