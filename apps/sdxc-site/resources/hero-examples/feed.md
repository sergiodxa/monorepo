```typescript {% title="app/services/subscriptions.ts" %}
import { Feed } from "@sdxc/feed";
import { isFailure } from "@sdxc/result";

interface Subscription {
	url: string;
	etag?: string;
	lastModified?: string;
}

export async function refresh(subscription: Subscription) {
	let result = await Feed.fetch(subscription.url, {
		etag: subscription.etag,
		lastModified: subscription.lastModified,
	});
	if (isFailure(result)) return { subscription, items: [] };

	let { etag, lastModified } = result.data;
	let items = result.data.notModified ? [] : result.data.feed.items;
	return { subscription: { ...subscription, etag, lastModified }, items };
}
```
