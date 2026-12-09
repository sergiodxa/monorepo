```typescript {% title="app/models/cache.ts" %}
import type { JSONSerializable, JSONSerialized } from "@sdxc/types";

export async function remember<T extends JSONSerializable>(
	kv: KVNamespace,
	key: string,
	load: () => Promise<T>,
): Promise<JSONSerialized<T>> {
	let stored = await kv.get<JSONSerialized<T>>(key, "json");
	if (stored) return stored;
	let text = JSON.stringify(await load());
	await kv.put(key, text);
	return JSON.parse(text);
}

let post = await remember(env.CACHE, "post:1", () => findPost(1));
post.publishedAt; // string: the Date as it comes back from JSON
```
