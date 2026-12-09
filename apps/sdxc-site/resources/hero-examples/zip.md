```typescript {% title="app/http/controllers/account/export.ts" %}
import { Zip } from "@sdxc/zip";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.account.export, async (ctx) => {
	let posts = await ctx.models.posts.byAuthor(ctx.user.id);

	let zip = new Zip();
	zip.add("profile.json", JSON.stringify(ctx.user, null, 2));
	for (let post of posts) zip.add(`posts/${post.slug}.md`, post.body);

	return new Response(zip.stream(), {
		headers: {
			"Content-Type": "application/zip",
			"Content-Disposition": 'attachment; filename="export.zip"',
		},
	});
});
```
