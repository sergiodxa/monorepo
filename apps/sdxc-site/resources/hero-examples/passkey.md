```typescript {% title="app/http/controllers/passkeys/create.ts" %}
import { RelyingParty } from "@sdxc/passkey/server";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

const RELYING_PARTY = new RelyingParty({ id: "example.com", name: "Example" });

export default createAction(routes.passkeys.create, async (ctx) => {
	let challenge = ctx.session.get("passkeyChallenge");
	ctx.session.unset("passkeyChallenge");
	if (typeof challenge !== "string") return new Response(null, { status: 400 });

	let result = await RELYING_PARTY.verifyRegistration(ctx.request, { challenge });
	if (isFailure(result)) return new Response(null, { status: 400 });

	await ctx.db.passkeys.insert({ accountId: ctx.user.id, ...result.data });
	return new Response(null, { status: 201 });
});
```
