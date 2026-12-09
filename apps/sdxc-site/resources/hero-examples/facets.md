```typescript {% title="app/http/controllers/posters/index.ts" %}
import type { Poster } from "~/config/catalog";

import { createFacets } from "@sdxc/facets";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { POSTERS } from "~/config/catalog";
import routes from "~/routes/web";

const facets = createFacets<Poster>()
	.terms("style", (poster) => poster.style)
	.terms("color", (poster) => poster.colors)
	.range("price", (poster) => poster.price, { buckets: [0, 2500, 5000] })
	.toggle("inStock", (poster) => poster.stock > 0, { param: "in_stock" });

export default createAction(routes.posters.index, ({ url }) => {
	let filters = facets.parse(url.searchParams);
	if (isFailure(filters)) return new Response("Bad Request", { status: 400 });
	let { items, total, counts } = facets.apply(POSTERS, filters.data);
	return Response.json({ items, total, counts });
});
```
