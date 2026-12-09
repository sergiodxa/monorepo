```typescript {% title="app/http/controllers/signup.ts" %}
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import * as s from "remix/data-schema";
import { email, minLength } from "remix/data-schema/checks";
import { createAction } from "remix/router";

import routes from "~/routes/web";

const SIGNUP = s.object({
	email: s.string().pipe(email()),
	name: s.string().pipe(minLength(2)),
});

export default createAction(routes.signup, async (ctx) => {
	let result = await validate(ctx.request, SIGNUP);
	if (isFailure(result)) {
		return Response.json({ errors: result.error.issues }, { status: 400 });
	}
	return Response.json({ welcome: result.data.name }, { status: 201 });
});
```
