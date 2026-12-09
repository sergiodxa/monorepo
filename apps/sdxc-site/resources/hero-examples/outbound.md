```typescript {% title="app/services/fetch-feed.ts" %}
import { follow, readText } from "@sdxc/outbound";
import { isFailure, success } from "@sdxc/result";

export async function fetchFeed(feedUrl: string) {
	let followed = await follow(feedUrl, {
		headers: { accept: "application/atom+xml", "user-agent": "Reader/1.0" },
		timeout: "8 seconds",
	});
	if (isFailure(followed)) return followed;

	let { response, url } = followed.data;
	let body = await readText(response, { maxBytes: 2 * 1024 * 1024 });
	if (isFailure(body)) return body;

	return success({ url, xml: body.data.text });
}
```
