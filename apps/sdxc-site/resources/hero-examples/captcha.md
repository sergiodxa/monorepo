```typescript {% title="app/http/controllers/sign-up/create.ts" %}
import { captcha } from "@sdxc/captcha/middleware";
import { Turnstile } from "@sdxc/captcha/turnstile";
import { redirect } from "@sdxc/http/response";
import { env } from "cloudflare:workers";
import { createAction } from "remix/router";

import { Users } from "~/app/models/users";
import routes from "~/routes/web";

const TURNSTILE = new Turnstile({ secretKey: env.TURNSTILE_SECRET_KEY });

export default createAction(routes.signUp.create, {
	middleware: [captcha(TURNSTILE, { action: "sign-up" })],
	async handler(ctx) {
		await Users.create(ctx.db, { email: String(ctx.formData.get("email")) });
		return redirect(routes.welcome.href(), { status: redirect.Status.SeeOther });
	},
});
```
