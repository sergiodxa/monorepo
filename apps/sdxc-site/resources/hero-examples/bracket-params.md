```typescript {% title="app/http/controllers/orders/create.ts" %}
import { parse } from "@sdxc/bracket-params";
import { isFailure } from "@sdxc/result";
import * as s from "remix/data-schema";
import * as coerce from "remix/data-schema/coerce";
import { createAction } from "remix/router";

import { Orders } from "~/app/models/orders";
import routes from "~/routes/web";

const ORDER = s.object({
	items: s.array(s.object({ sku: s.string(), quantity: coerce.number() })),
});

export default createAction(routes.orders.create, async (ctx) => {
	let order = parse(ctx.formData, ORDER);
	if (isFailure(order)) return Response.json(order.error.issues, { status: 400 });

	await Orders.create(ctx.db, order.data.items);
	return new Response(null, { status: 201 });
});
```
