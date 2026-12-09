```typescript {% title="app/http/controllers/inbox.ts" %}
import { verify } from "@sdxc/http-signatures";
import { isFailure, success } from "@sdxc/result";

import { findActorKey } from "~/app/models/actors";
import { receiveActivity } from "~/app/services/activities";

export async function inbox(request: Request) {
	let body = await request.bytes();
	let verified = await verify(request, {
		body,
		maxAge: "1 hour",
		key: async (keyId) => success(await findActorKey(keyId)),
	});
	if (isFailure(verified)) {
		return new Response(verified.error.code, { status: 401 });
	}

	await receiveActivity(verified.data.keyId, body);
	return new Response(null, { status: 202 });
}
```
