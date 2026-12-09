```tsx {% title="app/http/controllers/auth/callback.tsx" %}
import { contextOf } from "@sdxc/auth/remix/context";
import { redirect } from "@sdxc/http/response";
import { isFailure, wrap } from "@sdxc/result";
import { createAction } from "remix/router";

import { relyingParty } from "~/app/initializers/relying-party";
import { Users } from "~/app/models/users";
import { LoginPage } from "~/resources/views/login";
import routes from "~/routes/web";

export default createAction(routes.auth.callback, async (ctx) => {
	let rp = relyingParty(ctx.url);
	let result = await wrap(() => rp.callback(contextOf(ctx)));
	if (isFailure(result)) return ctx.render(<LoginPage error="Try again" />);

	let grant = result.data;
	await Users.upsertFromLogin(ctx.db, grant.subject, grant.profile);
	return redirect(grant.returnTo, { status: redirect.Status.SeeOther });
});
```
