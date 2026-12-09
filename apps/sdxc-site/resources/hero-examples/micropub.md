```typescript {% title="app/http/controllers/micropub/create.ts" %}
import { created, error, parseOperation, requiredScopes } from "@sdxc/micropub";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { verifyToken } from "~/app/services/indieauth";
import routes from "~/routes/web";

export default createAction(routes.micropub.create, async (ctx) => {
	let parsed = await parseOperation(ctx.request);
	if (isFailure(parsed)) return error("invalid_request", parsed.error.message);

	let { body: operation, accessToken } = parsed.data;
	let granted = accessToken ? await verifyToken(accessToken) : null;
	if (granted === null) return error("unauthorized");

	let scopes = requiredScopes(operation);
	if (!scopes.some((scope) => granted.includes(scope))) {
		return error("insufficient_scope", undefined, { scope: scopes });
	}
	if (operation.action !== "create") return error("invalid_request");

	return created(await ctx.db.posts.create(operation.type, operation.properties));
});
```
