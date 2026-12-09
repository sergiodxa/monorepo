```typescript {% title="bootstrap/worker.ts" %}
import { federation } from "~/app/initializers/federation";
import { webRouter } from "~/app/initializers/router";
import { responses } from "~/app/models/responses";

federation.on(["Create", "Like", "Announce"], async (ctx) => {
	let summary = ctx.summary();
	if (summary) await responses.save(summary);
});

federation.on("Follow", () => "accept");

export default {
	async fetch(request: Request): Promise<Response> {
		let response = await federation.fetch(request);
		return response ?? webRouter.fetch(request);
	},
};
```
