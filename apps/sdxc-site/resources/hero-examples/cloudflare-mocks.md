```typescript {% title="test/sign-up.test.ts" %}
import {
	createD1Database,
	createEnv,
	createExecutionContext,
	createQueue,
} from "@sdxc/cloudflare-mocks";
import { expect, test } from "vitest";

import worker from "../src/worker";

test("a sign-up queues the welcome email", async () => {
	let emails = createQueue<{ to: string }>();
	let env = createEnv<Env>({ DB: createD1Database(), EMAILS: emails });
	let ctx = createExecutionContext();
	let body = new URLSearchParams({ email: "ada@example.com" });
	let request = new Request("https://example.com/sign-up", { method: "POST", body });

	let response = await worker.fetch(request, env, ctx);
	await ctx.settled();

	expect(response.status).toBe(303);
	expect(emails.messages[0]?.body).toEqual({ to: "ada@example.com" });
});
```
