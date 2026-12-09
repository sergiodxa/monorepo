```typescript {% title="app/http/controllers/repositories/show.ts" %}
import { WorkerKVCache } from "@sdxc/cache/worker-kv";
import { isFailure } from "@sdxc/result";
import { env } from "cloudflare:workers";
import { createAction } from "remix/router";

import { fetchRepository } from "~/app/services/github";
import routes from "~/routes/web";

export default createAction(routes.repositories.show, async (ctx) => {
	let cache = new WorkerKVCache(env.CACHE);
	let name = ctx.params.name;

	let repository = await cache.fetch(
		`repository:${name}`,
		async () => await fetchRepository(name),
		{ ttl: "1 hour" },
	);

	if (isFailure(repository)) return new Response(null, { status: 502 });
	return Response.json(repository.data);
});
```
