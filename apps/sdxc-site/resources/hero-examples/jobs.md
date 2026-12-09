```typescript {% title="app/jobs/send-receipt.ts" %}
import { createJobHandler } from "@sdxc/jobs";

import jobs from "~/app/jobs";
import { findOrder } from "~/app/models/orders";
import { mailReceipt } from "~/app/services/receipts";

export default createJobHandler(jobs.sendReceipt, async (ctx) => {
	let order = await findOrder(ctx.input.orderId);
	if (order === null) return ctx.exit("Order no longer exists");

	ctx.log.set({ order: { id: order.id, total: order.total } });
	let response = await mailReceipt(order, { signal: ctx.signal });
	if (response.status === 429) {
		return ctx.retry({ delay: "5 minutes", reason: "Rate limited" });
	}
});
```
