```typescript {% title="app/services/tenant-cost.ts" %}
import { centsPerGbDay, centsPerUnit, defineRateCard } from "@sdxc/cloudflare-pricing";
import * as D1 from "@sdxc/cloudflare-pricing/d1";
import * as R2 from "@sdxc/cloudflare-pricing/r2";
import * as Workers from "@sdxc/cloudflare-pricing/workers";

const RATES = defineRateCard({
	requests: centsPerUnit(Workers.REQUESTS),
	cpuMs: centsPerUnit(Workers.CPU_MS),
	rowsRead: centsPerUnit(D1.ROWS_READ),
	rowsWritten: centsPerUnit(D1.ROWS_WRITTEN),
	storageGb: centsPerGbDay(R2.STORAGE),
});

export function dailyCostInCents(usage: {
	requests: number;
	cpuMs: number;
	rowsRead: number;
	rowsWritten: number;
	storageGb: number;
}): number {
	return RATES.price(usage);
}
```
