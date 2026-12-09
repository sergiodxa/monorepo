```typescript {% title="app/initializers/router.ts" %}
import featureFlags from "@sdxc/flags/middleware/router";
import { createRouter } from "remix/router";

import { flags } from "~/app/initializers/flags";
import { features } from "~/config/flags";

export const webRouter = createRouter({
	middleware: [
		featureFlags(flags, {
			context: (ctx) => ({ targetingKey: ctx.url.hostname }),
		}),
	],
});

webRouter.get("/checkout", async (ctx) => {
	let enabled = await ctx.flags.get(features.newCheckout);
	return new Response(enabled ? "New checkout" : "Classic checkout");
});
```
