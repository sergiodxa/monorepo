```typescript {% title="app/http/controllers/status-page.ts" %}
import { Liquid } from "@sdxc/liquid";
import { toHTML } from "@sdxc/liquid/html";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.statusPage, async (ctx) => {
	let page = await ctx.db.statusPages.bySlug(ctx.params.slug);
	let template = Liquid.parse(page.template);
	if (isFailure(template)) return new Response(null, { status: 500 });

	let output = Liquid.evaluate(template.data, {
		variables: { page, monitors: await ctx.db.monitors.of(page) },
	});
	if (isFailure(output)) return new Response(null, { status: 500 });

	return new Response(toHTML(output.data), {
		headers: { "Content-Type": "text/html; charset=utf-8" },
	});
});
```
