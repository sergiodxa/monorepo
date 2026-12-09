```typescript {% title="app/services/notify-deploy.ts" %}
import type { Subscription } from "@sdxc/web-push";

import { env } from "cloudflare:workers";
import { isFailure } from "@sdxc/result";
import { WebPush } from "@sdxc/web-push";

import { deleteSubscription } from "~/app/models/push-subscriptions";

export async function notifyDeploy(subs: Subscription[], version: string) {
	let push = new WebPush({
		vapid: {
			publicKey: env.VAPID_PUBLIC_KEY,
			privateKey: env.VAPID_PRIVATE_KEY,
			subject: "mailto:ops@example.com",
		},
	});
	let message = JSON.stringify({ title: "Deploy finished", body: version });
	for (let sub of subs) {
		let sent = await push.send(sub, message, { ttl: "1 day" });
		if (isFailure(sent) && sent.error.code === "gone") await deleteSubscription(sub);
	}
}
```
