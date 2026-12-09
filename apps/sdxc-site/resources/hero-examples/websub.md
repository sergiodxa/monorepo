```typescript {% title="app/http/controllers/websub/callback.ts" %}
import { isFailure } from "@sdxc/result";
import { gone, received, verifyDelivery } from "@sdxc/websub/subscriber";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.websub.callback, async (ctx) => {
	let feed = await ctx.models.feeds.findByCallback(ctx.url);
	if (!feed) return gone();

	let delivery = await verifyDelivery(ctx.request, feed.secret);
	if (!isFailure(delivery)) {
		let xml = new TextDecoder().decode(delivery.data.body);
		await ctx.models.entries.ingest(feed.id, xml);
	}
	return received();
});
```
