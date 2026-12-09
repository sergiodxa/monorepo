```typescript {% title="app/http/controllers/webhooks/billing.ts" %}
import { env } from "cloudflare:workers";
import { isFailure } from "@sdxc/result";
import * as Webhooks from "@sdxc/webhooks";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import routes from "~/routes/web";

const PAID = s.object({ type: s.literal("invoice.paid"), amount: s.number() });

export default createAction(routes.webhooks.billing, async (ctx) => {
	let result = await Webhooks.verify(ctx.request, {
		secret: env.BILLING_WEBHOOK_SECRET,
		schema: PAID,
		store: new Webhooks.KVReplayStore(env.WEBHOOKS),
	});
	if (isFailure(result)) return new Response(null, { status: 401 });

	let { id, payload } = result.data;
	ctx.log.set({ invoice: { id, amount: payload.amount } });
	return new Response(null, { status: 204 });
});
```
