```typescript {% title="app/services/webhooks.ts" %}
import { IP } from "@sdxc/ip";
import { isSuccess } from "@sdxc/result";

export async function deliverWebhook(target: string, payload: unknown) {
	let url = new URL(target);
	let ip = IP.parse(url.hostname);
	if (isSuccess(ip) && !ip.data.isPublic) {
		return { delivered: false, refused: ip.data.classification };
	}

	let response = await fetch(url, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(payload),
	});
	return { delivered: response.ok, refused: null };
}
```
