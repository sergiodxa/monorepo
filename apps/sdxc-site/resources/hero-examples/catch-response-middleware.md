```typescript {% title="app/initializers/router.ts" %}
import { catchResponse } from "@sdxc/catch-response-middleware";
import { redirect } from "remix/response/redirect";
import { createRouter } from "remix/router";

import { readSession } from "~/app/services/session";

export const webRouter = createRouter({ middleware: [catchResponse()] });

async function requireUser(request: Request) {
	let session = await readSession(request);
	if (!session?.user) throw redirect("/login", 303);
	return session.user;
}

webRouter.get("/dashboard", async ({ request }) => {
	let user = await requireUser(request);
	return Response.json({ id: user.id, name: user.name });
});
```
