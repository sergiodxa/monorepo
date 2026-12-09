```typescript {% title="app/http/controllers/dashboard.ts" %}
import { TimingCollector } from "@sdxc/server-timing";

export async function dashboard(userId: string): Promise<Response> {
	let timing = new TimingCollector();

	let user = await timing.measure("db", "findUser", () => findUser(userId));
	let stats = await timing.measure("cache", "stats", () => loadStats(userId));

	return Response.json({ user, stats }, { headers: timing.toHeaders() });
	// Server-Timing: db;desc="findUser";dur=8.12, cache;desc="stats";dur=1.04
}
```
