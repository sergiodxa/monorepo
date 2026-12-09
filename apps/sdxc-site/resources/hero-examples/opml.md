```typescript {% title="app/http/controllers/subscriptions/import.ts" %}
import { parse } from "@sdxc/opml";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.subscriptions.import, async (ctx) => {
	let file = ctx.formData.get("opml");
	if (!(file instanceof File)) return new Response(null, { status: 400 });

	let outlines = parse(await file.text());
	if (isFailure(outlines)) {
		return new Response(outlines.error.message, { status: 422 });
	}

	for (let { feedUrl, title, folder } of outlines.data) {
		await ctx.db.subscriptions.add(feedUrl, { title, folder });
	}

	return new Response(null, { status: 303, headers: { Location: "/feeds" } });
});
```
