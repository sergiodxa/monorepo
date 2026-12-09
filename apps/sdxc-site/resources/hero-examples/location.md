```typescript {% title="app/http/controllers/session/create.ts" %}
import { Location } from "@sdxc/location";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.session.create, async (ctx) => {
	let target = ctx.url.searchParams.get("returnTo");
	let returnTo = Location.safe(target, { fallback: "/dashboard" });

	return new Response(null, {
		status: 303,
		headers: { Location: returnTo.toString() },
	});
});
```
