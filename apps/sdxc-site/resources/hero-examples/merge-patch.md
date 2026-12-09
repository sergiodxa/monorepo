```typescript {% title="app/http/controllers/monitors/update.ts" %}
import { applyValidated } from "@sdxc/merge-patch";
import { mergePatchProblem, readMergePatch } from "@sdxc/merge-patch/request";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { MonitorSchema } from "~/app/http/validators/monitor";
import routes from "~/routes/web";

export default createAction(routes.monitors.update, async (ctx) => {
	let patch = await readMergePatch(ctx.request);
	if (isFailure(patch)) return mergePatchProblem(patch.error);

	let monitor = await ctx.db.monitors.find(ctx.params.id);
	let updated = applyValidated(monitor, patch.data, MonitorSchema);
	if (isFailure(updated)) {
		return Response.json({ issues: updated.error.issues }, { status: 422 });
	}

	return Response.json(await ctx.db.monitors.save(updated.data));
});
```
