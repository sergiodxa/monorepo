```typescript {% title="app/http/controllers/feeds/atom.ts" %}
import { Atom } from "@sdxc/atom";
import { xml } from "@sdxc/http/response";
import { unwrap } from "@sdxc/result";
import { createAction } from "remix/router";

import { recentPosts } from "~/app/models/posts";
import routes from "~/routes/web";

export default createAction(routes.feeds.atom, async (ctx) => {
	let posts = await recentPosts(ctx.db);
	let feed = Atom.stringify({
		feed: { id: ctx.url.href, title: "Example", updated: posts[0].updatedAt },
		entries: posts.map((post) => ({
			id: post.url,
			title: post.title,
			updated: post.updatedAt,
			content: { type: "html", value: post.html },
			link: { href: post.url, rel: "alternate" },
		})),
	});
	return xml(unwrap(feed));
});
```
