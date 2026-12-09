```typescript {% title="app/http/controllers/download.ts" %}
import { isBot } from "@sdxc/user-agent";
import { createAction } from "remix/router";

import routes from "~/routes/web";

const INSTALLERS: Record<string, string> = {
	macOS: "/releases/app.dmg",
	Windows: "/releases/app.msi",
	Linux: "/releases/app.AppImage",
};

export default createAction(routes.download, (ctx) => {
	if (isBot(ctx.request.headers.get("user-agent") ?? "")) {
		return new Response(null, { status: 204 });
	}
	let installer = INSTALLERS[ctx.userAgent.os.name ?? ""] ?? "/releases";
	return Response.redirect(new URL(installer, ctx.url), 302);
});
```
