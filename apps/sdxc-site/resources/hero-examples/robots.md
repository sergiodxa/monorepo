```typescript {% title="app/services/crawler/can-crawl.ts" %}
import { crawlDelay } from "@sdxc/robots";
import { fetchRobots, isAllowedBy } from "@sdxc/robots/fetch";

const AGENT = "ExampleBot/1.0 (+https://example.com/bot)";

export async function canCrawl(url: string) {
	let outcome = await fetchRobots(url, { userAgent: AGENT });
	if (!isAllowedBy(outcome, AGENT, url)) return { allowed: false };

	let delay = outcome.status === "parsed" ? crawlDelay(outcome.document, AGENT) : undefined;

	return { allowed: true, delay, cacheFor: outcome.lifetimeMs };
}
```
