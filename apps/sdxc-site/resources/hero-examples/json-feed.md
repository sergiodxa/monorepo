```typescript {% title="app/http/controllers/feed.ts" %}
import { JSONFeed } from "@sdxc/json-feed";
import { isFailure } from "@sdxc/result";

import { listPublishedPosts } from "~/app/models/posts";

export async function feed() {
	let posts = await listPublishedPosts();
	let json = JSONFeed.stringify({
		feed: { title: "Acme Blog", homePageUrl: "https://acme.com" },
		items: posts.map((post) => ({
			id: post.url,
			url: post.url,
			title: post.title,
			contentHtml: post.html,
			datePublished: post.publishedAt.toISOString(),
		})),
	});
	if (isFailure(json)) return new Response(json.error.message, { status: 500 });

	return new Response(json.data, {
		headers: { "Content-Type": JSONFeed.mediaType },
	});
}
```
