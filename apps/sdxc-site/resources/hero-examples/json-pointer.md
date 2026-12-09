```typescript {% title="app/http/controllers/settings/update.ts" %}
import { get, set } from "@sdxc/json-pointer";
import { isFailure } from "@sdxc/result";

import { readSettings, writeSettings } from "~/app/models/settings";

export async function updateSetting(request: Request, teamId: string) {
	let form = await request.formData();
	let pointer = String(form.get("pointer") ?? ""); // "/notifications/email"
	let settings = await readSettings(teamId);

	let current = get(settings, pointer);
	if (isFailure(current)) return new Response("Not found", { status: 404 });

	let next = set(settings, pointer, form.get("value"));
	if (isFailure(next)) return new Response(next.error.message, { status: 422 });

	await writeSettings(teamId, next.data);
	return Response.json({ pointer, value: form.get("value") });
}
```
