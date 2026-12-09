```typescript {% title="app/http/controllers/events/preview.ts" %}
import { parse } from "@sdxc/jscalendar";
import { occurrences } from "@sdxc/jscalendar/recurrence";
import { isFailure } from "@sdxc/result";

const MONTH_MS = 30 * 86_400_000;

export async function previewEvent(request: Request) {
	let parsed = parse(await request.text());
	if (isFailure(parsed)) {
		return Response.json({ issues: parsed.error.issues }, { status: 422 });
	}
	if (parsed.data["@type"] === "Group") {
		return new Response("Send one event", { status: 422 });
	}

	let now = Date.now();
	let next = occurrences(parsed.data, { from: now, to: now + MONTH_MS });
	if (isFailure(next)) return new Response(next.error.message, { status: 422 });
	return Response.json(next.data.map(({ start, end }) => ({ start, end })));
}
```
