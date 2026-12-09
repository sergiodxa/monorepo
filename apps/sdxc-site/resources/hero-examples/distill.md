```typescript {% title="app/services/read-later.ts" %}
import { distill } from "@sdxc/distill";
import { isFailure } from "@sdxc/result";

const USER_AGENT = "ReadLater/1.0 (+https://read-later.example.com/bot)";

export async function saveForLater(url: string) {
	let article = await distill(url, { userAgent: USER_AGENT });
	if (isFailure(article)) {
		return { url, saved: false, reason: article.error.outcome };
	}

	let { title, byline, excerpt, html } = article.data;
	return { url, saved: true, title, byline, excerpt, html };
}
```
