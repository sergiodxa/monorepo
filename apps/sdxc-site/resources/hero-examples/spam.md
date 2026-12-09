```typescript {% title="app/services/comments/screen.ts" %}
import { env } from "cloudflare:workers";
import { createSpamFilter, DEFAULT_RULES } from "@sdxc/spam";
import { akismet } from "@sdxc/spam/akismet";
import { stopForumSpam } from "@sdxc/spam/stop-forum-spam";

const SPAM_FILTER = createSpamFilter({
	checks: [
		...DEFAULT_RULES,
		stopForumSpam(),
		akismet({ apiKey: env.AKISMET_KEY, blog: "https://example.com" }),
	],
	thresholds: { unsure: 5, spam: 10 },
});

export async function screen(content: string, email: string, ip: string) {
	let assessment = await SPAM_FILTER.check({ content, author: { email, ip } });

	if (assessment.verdict === "spam") return "rejected";
	if (assessment.verdict === "unsure") return "held-for-review";
	return "published";
}
```
