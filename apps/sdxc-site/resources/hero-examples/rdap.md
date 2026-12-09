```typescript {% title="app/services/domains/days-until-expiry.ts" %}
import { env } from "cloudflare:workers";
import { WorkerKVCache } from "@sdxc/cache/worker-kv";
import { RDAP } from "@sdxc/rdap";
import { isFailure } from "@sdxc/result";

const RDAP_CLIENT = new RDAP({
	cache: new WorkerKVCache(env.CACHE),
	userAgent: "ExampleMonitor/1.0 (+https://monitor.example.com)",
});

export async function daysUntilExpiry(domain: string): Promise<number | null> {
	let looked = await RDAP_CLIENT.domain(domain);
	if (isFailure(looked) || looked.data.expiresAt === null) return null;

	return Math.floor((looked.data.expiresAt - Date.now()) / 86_400_000);
}
```
