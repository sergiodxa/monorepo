```typescript {% title="app/initializers/router.ts" %}
import { createD1DatabaseAdapter } from "@sdxc/data-table-d1";
import { database } from "@sdxc/database-middleware";
import { env } from "cloudflare:workers";
import { Database } from "remix/data-table";
import { createRouter } from "remix/router";

import { posts } from "~/database/schema";

export const webRouter = createRouter({
	middleware: [database(new Database(createD1DatabaseAdapter(env.DB)))],
});

webRouter.get("/posts", async (ctx) => {
	let latest = await ctx.db.findMany(posts, {
		orderBy: ["published_at", "desc"],
		limit: 20,
	});
	return Response.json(latest);
});
```
