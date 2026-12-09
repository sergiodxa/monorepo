```typescript {% title="app/http/controllers/security-txt.ts" %}
import { readPrivateKey, signCleartext } from "@sdxc/openpgp";
import { isFailure } from "@sdxc/result";
import { env } from "cloudflare:workers";
import { createAction } from "remix/router";

import { SECURITY_TXT } from "~/config/security-txt";
import routes from "~/routes/web";

export default createAction(routes.securityTxt, async () => {
	let key = await readPrivateKey(env.SECURITY_TXT_SIGNING_KEY);
	if (isFailure(key)) return new Response(SECURITY_TXT);

	let signed = await signCleartext(SECURITY_TXT, key.data);
	if (isFailure(signed)) return new Response(SECURITY_TXT);

	return new Response(signed.data, {
		headers: { "Content-Type": "text/plain; charset=utf-8" },
	});
});
```
