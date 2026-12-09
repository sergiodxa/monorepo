```typescript {% title="app/http/controllers/subscribe.ts" %}
import { parseEmailAddress } from "@sdxc/email-address";
import { IP } from "@sdxc/ip";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.subscribe, async (ctx) => {
	let email = parseEmailAddress(String(ctx.formData.get("email")));
	if (isFailure(email)) return new Response("Invalid email", { status: 400 });

	let outcome = await ctx.newsletter.subscribers.subscribe({
		email: email.data,
		tags: ["launch"],
		ip: IP.parse(ctx.request.headers.get("cf-connecting-ip") ?? ""),
	});
	if (isFailure(outcome)) {
		return Response.json({ error: outcome.error.code }, { status: 422 });
	}

	return Response.json({ status: outcome.data.subscriber.status });
});
```
