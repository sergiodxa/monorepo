```typescript {% title="app/http/controllers/uploads/create.ts" %}
import { R2FileStorage } from "@sdxc/file-storage-r2";
import { generateUUID } from "@sdxc/uuid/v7";
import { env } from "cloudflare:workers";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.uploads.create, async ({ request }) => {
	let form = await request.formData();
	let upload = form.get("file");
	if (!(upload instanceof File)) return new Response(null, { status: 400 });

	let storage = new R2FileStorage(env.UPLOADS);
	let key = `uploads/${generateUUID()}`;
	let file = await storage.put(key, upload);

	return Response.json({ key, name: file.name, size: file.size });
});
```
