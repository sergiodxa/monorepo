```typescript {% title="app/services/alerts.ts" %}
import type { Message } from "@sdxc/messaging";

import { SlackWebhook } from "@sdxc/messaging/slack";

import type { Monitor } from "~/app/models/monitors";

export async function alertDown(monitor: Monitor, webhookUrl: string) {
	let message: Message = {
		title: `${monitor.host} is down`,
		text: `The check from **${monitor.region}** timed out after \`30s\`.`,
		severity: "critical",
		fields: [{ label: "Region", value: monitor.region, inline: true }],
		links: [{ label: "Open dashboard", url: monitor.dashboardUrl }],
		timestamp: new Date(),
	};

	return await new SlackWebhook({ url: webhookUrl }).send(message, {
		timeout: "10 seconds",
	});
}
```
