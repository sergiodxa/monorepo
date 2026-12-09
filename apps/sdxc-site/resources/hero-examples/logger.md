```typescript {% title="app/initializers/router.ts" %}
import { createLogger } from "@sdxc/logger";
import { log } from "@sdxc/logger/middleware";
import { env } from "cloudflare:workers";
import { createRouter } from "remix/router";

const logger = createLogger({
	service: "api",
	version: env.CF_VERSION_METADATA?.id,
});

export const apiRouter = createRouter({ middleware: [log(logger)] });

apiRouter.get("/teams/:teamId/members", async (ctx) => {
	ctx.log.set({ team: { id: ctx.params.teamId } });
	let members = await ctx.log.time("db", () => listMembers(ctx.params.teamId));
	ctx.log.set({ members: { count: members.length } });
	return Response.json(members);
});
```
