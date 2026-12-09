```typescript {% title="app/http/controllers/events/import.ts" %}
import * as JSONL from "@sdxc/jsonl";
import { isFailure } from "@sdxc/result";
import * as s from "remix/data-schema";

import { recordEvent } from "~/app/models/events";

const EVENT = s.object({ type: s.string(), at: s.number() });

export async function importEvents(request: Request) {
	if (!request.body) return new Response("Empty body", { status: 400 });

	let imported = 0;
	let errors: string[] = [];
	for await (let entry of JSONL.read(request.body, { schema: EVENT })) {
		if (isFailure(entry)) {
			errors.push(entry.error.message);
			continue;
		}
		await recordEvent(entry.data.value);
		imported++;
	}
	return Response.json({ imported, errors });
}
```
