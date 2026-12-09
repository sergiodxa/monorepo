```typescript {% title="app/http/controllers/orders/create.ts" %}
import { DataTableStore } from "@sdxc/idempotency/data-table";
import { idempotency } from "@sdxc/idempotency/middleware";
import { createRouter } from "remix/router";

import { createOrder } from "~/app/services/orders";

const IDEMPOTENT = idempotency({
	store: (ctx) => new DataTableStore(ctx.db),
	scope: (ctx) => ctx.user.id,
	ttl: "24 hours",
	required: true,
});

export const router = createRouter();

router.post("/orders", {
	middleware: [IDEMPOTENT],
	async handler(ctx) {
		let order = await createOrder(ctx.db, await ctx.request.json());
		return Response.json(order, { status: 201 });
	},
});
```
