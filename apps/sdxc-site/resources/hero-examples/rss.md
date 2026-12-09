```typescript {% title="app/http/controllers/feed.ts" %}
import { isFailure } from "@sdxc/result";
import { RSS } from "@sdxc/rss";

export async function feed(): Promise<Response> {
	let posts = await listPublishedPosts();
	let xml = RSS.stringify({
		channel: {
			title: "My Blog",
			description: "Articles about web development",
			link: "https://example.com",
		},
		items: posts.map((post) => ({
			guid: post.url,
			title: post.title,
			link: post.url,
			pubDate: post.publishedAt.toUTCString(),
		})),
	});
	if (isFailure(xml)) return new Response(xml.error.message, { status: 500 });

	return new Response(xml.data, {
		headers: { "Content-Type": "application/rss+xml" },
	});
}
```
