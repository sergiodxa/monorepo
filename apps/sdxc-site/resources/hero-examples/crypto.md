```typescript {% title="app/http/controllers/webhooks/orders.ts" %}
import { hmac } from "@sdxc/crypto";
import { isSuccess } from "@sdxc/result";
import { env } from "cloudflare:workers";
import { createAction } from "remix/router";

import jobs from "~/app/jobs";
import routes from "~/routes/web";

export default createAction(routes.webhooks.orders, async (ctx) => {
	let body = await ctx.request.text();
	let signature = ctx.request.headers.get("X-Signature") ?? "";

	let valid = await hmac.verify(env.WEBHOOK_SECRET, body, signature);
	if (!isSuccess(valid) || !valid.data) return new Response(null, { status: 401 });

	await ctx.jobs.enqueue(jobs.orders.sync, JSON.parse(body));
	return new Response(null, { status: 202 });
});
```
