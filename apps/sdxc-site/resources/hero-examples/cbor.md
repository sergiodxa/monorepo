```typescript {% title="app/http/controllers/telemetry/ingest.ts" %}
import * as CBOR from "@sdxc/cbor";
import { isFailure, unwrap } from "@sdxc/result";
import { createAction } from "remix/router";

import { Readings } from "~/app/models/readings";
import routes from "~/routes/web";

export default createAction(routes.telemetry.ingest, async (ctx) => {
	let body = new Uint8Array(await ctx.request.arrayBuffer());
	let reading = CBOR.decode(body, { maxDepth: 8, maxItems: 1_000 });
	if (isFailure(reading)) {
		return new Response(reading.error.code, { status: 400 });
	}

	let id = await Readings.save(ctx.db, reading.data);
	let ack = unwrap(CBOR.encode(new Map([["id", id]])));
	return new Response(ack, { headers: { "Content-Type": "application/cbor" } });
});
```
