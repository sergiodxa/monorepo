```typescript {% title="test/budgets.test.ts" %}
import { sampleHttp, weigh } from "@sdxc/bench";
import { unwrap } from "@sdxc/result";
import { expect, test } from "vitest";

test("the browser entry stays under 25 KB gzipped", async () => {
	let weight = unwrap(await weigh("bootstrap/browser.ts"));
	expect(weight.gzipped).toBeLessThan(25 * 1024);
});

test("the home page answers within budget", async () => {
	let report = await sampleHttp({
		url: "http://127.0.0.1:8787/",
		requests: 20,
		concurrency: 5,
		timeoutMs: 5_000,
	});
	expect(report.failures).toBe(0);
	expect(report.p95).toBeLessThan(200);
});
```
