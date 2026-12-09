```typescript {% title="app/jobs/webhooks/deliver.ts" %}
import { createBackoff } from "@sdxc/backoff";
import { createJobHandler } from "@sdxc/jobs";

import jobs from "~/app/jobs";

const RETRY = createBackoff({ base: "30 seconds", max: "6 hours", jitter: 0.2 });

export default createJobHandler(jobs.webhooks.deliver, async (ctx) => {
	let response = await fetch(ctx.input.url, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(ctx.input.event),
	});

	if (response.status >= 500 || response.status === 429) {
		return ctx.retry({ delay: RETRY.delay(ctx.attempts) });
	}
});
```
