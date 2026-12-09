```typescript {% title="app/http/controllers/billing/checkout.ts" %}
import { redirect } from "@sdxc/http/response";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.billing.checkout, async (ctx) => {
	let checkout = await ctx.billing.checkouts.create({
		product: "pro",
		customer: { externalId: ctx.user.id },
		returnTo: new URL(routes.billing.thanks.href(), ctx.url).href,
	});

	if (isFailure(checkout) || checkout.data.url === null) {
		return new Response(null, { status: 502 });
	}

	return redirect(checkout.data.url, { status: redirect.Status.SeeOther });
});
```
