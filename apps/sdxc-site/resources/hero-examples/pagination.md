```typescript {% title="app/http/controllers/api/articles/index.ts" %}
import { Pagination, paginate, parsePageParams } from "@sdxc/pagination";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { articles } from "~/database/schema";
import routes from "~/routes/api";

export default createAction(routes.articles.index, async (ctx) => {
	let params = parsePageParams(ctx.url.searchParams);
	if (isFailure(params)) return new Response("Bad Request", { status: 400 });

	let page = await Pagination.byOffset(ctx.db.query(articles), params.data);
	if (isFailure(page)) return new Response(null, { status: 500 });

	return Response.json(page.data.items, {
		headers: paginate(new Headers(), page.data, { url: ctx.url }),
	});
});
```
