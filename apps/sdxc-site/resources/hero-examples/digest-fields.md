```typescript {% title="app/http/controllers/webhooks/orders.ts" %}
import { verify } from "@sdxc/digest-fields";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.webhooks.orders, async ({ request }) => {
	let body = await request.bytes();
	let checked = await verify(request.headers, body, {
		field: "content-digest",
	});
	if (isFailure(checked)) {
		return new Response(checked.error.message, { status: 400 });
	}

	let order = JSON.parse(new TextDecoder().decode(body));
	return Response.json({ received: order.id }, { status: 202 });
});
```
