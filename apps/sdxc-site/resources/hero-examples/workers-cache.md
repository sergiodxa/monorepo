```typescript {% title="app/initializers/router.ts" %}
import { env } from "cloudflare:workers";
import { createTags } from "@sdxc/workers-cache";
import cache from "@sdxc/workers-cache/middleware";
import { createRouter } from "remix/router";

const TAGS = createTags({ post: (id: string) => `post:${id}` });

export const webRouter = createRouter({
	middleware: [cache({ cache: env.CACHE })],
});

webRouter.get("/posts/:id", async (ctx) => {
	let post = await findPost(ctx.params.id);
	ctx.cache("public, max-age=86400", TAGS.post(post.id));
	return Response.json(post);
});

webRouter.post("/posts/:id", async (ctx) => {
	await updatePost(ctx.params.id, await ctx.request.formData());
	await ctx.cache.purge(TAGS.post(ctx.params.id));
	return Response.redirect(new URL(`/posts/${ctx.params.id}`, ctx.url), 303);
});
```
