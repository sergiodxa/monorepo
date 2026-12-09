```typescript {% title="app/services/feeds.ts" %}
import { isFailure } from "@sdxc/result";
import { XML } from "@sdxc/xml";

export async function readFeed(url: string) {
	let response = await fetch(url);
	let parsed = XML.parse(await response.text());
	if (isFailure(parsed)) return [];

	return parsed.data.queryAll("channel/item").map((element) => {
		let item = new XML({ root: element });
		return {
			title: item.query("title")?.children?.[0],
			link: item.query("link")?.children?.[0],
		};
	});
}

await readFeed("https://example.com/feed.xml");
// [{ title: "Hello, world", link: "https://example.com/posts/hello" }]
```
