```typescript {% title="bootstrap/server.ts" %}
import { serve } from "@sdxc/desktop";
import * as clipboard from "@sdxc/desktop/macos/clipboard";
import * as dock from "@sdxc/desktop/macos/dock";
import { createRouter } from "remix/router";

const NOTES: string[] = [];
const router = createRouter();

router.get("/", () => Response.json(NOTES));

router.post("/", async ({ request }) => {
	let form = await request.formData();
	let body = String(form.get("body") ?? "");
	NOTES.push(body);
	await clipboard.writeText(body);
	await dock.setBadge(NOTES.length);
	return Response.redirect(new URL("/", request.url), 303);
});

serve(router);
```
