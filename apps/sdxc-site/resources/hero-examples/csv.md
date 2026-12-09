```typescript {% title="app/http/controllers/orders/export.ts" %}
import { streamify } from "@sdxc/csv";
import { createAction } from "remix/router";

import { Orders } from "~/app/models/orders";
import routes from "~/routes/web";

export default createAction(routes.orders.export, async (ctx) => {
	let orders = Orders.each(ctx.db, { teamId: ctx.team.id });

	let body = streamify(orders, {
		columns: [
			{ key: "id", header: "Order" },
			{ key: "createdAt", header: "Created (UTC)" },
			{ key: "total", header: "Total" },
		],
	});

	return new Response(body, {
		headers: {
			"Content-Type": "text/csv; charset=utf-8",
			"Content-Disposition": 'attachment; filename="orders.csv"',
		},
	});
});
```
