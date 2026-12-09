```typescript {% title="app/http/controllers/avatars/upload.ts" %}
import { toBytes } from "@sdxc/bytes";
import { createAction } from "remix/router";

import routes from "~/routes/web";

const MAX_AVATAR_BYTES = toBytes("2 MiB");

export default createAction(routes.avatars.upload, async (ctx) => {
	let file = ctx.formData.get("avatar");
	if (!(file instanceof File)) return new Response(null, { status: 400 });
	if (file.size > MAX_AVATAR_BYTES) {
		return new Response("Avatars can be up to 2 MiB", { status: 413 });
	}

	await ctx.storage.put(`avatars/${ctx.user.id}`, file.stream());
	return new Response(null, { status: 204 });
});
```
