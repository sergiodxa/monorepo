```typescript {% title="app/http/controllers/sitemap.ts" %}
import { fromRoutes } from "@sdxc/sitemap/remix";

import { routes } from "~/routes/web";

export async function sitemap(url: URL): Promise<Response> {
	let posts = await listPublishedPosts();

	let pages = fromRoutes(routes, url, {
		home: { priority: 1, frequency: "weekly" },
		about: true,
		post: posts.map((post) => ({
			params: { slug: post.slug },
			updatedAt: post.updatedAt,
		})),
		admin: false,
	});

	return new Response(pages.toString(), {
		headers: { "Content-Type": "application/xml" },
	});
}
```
