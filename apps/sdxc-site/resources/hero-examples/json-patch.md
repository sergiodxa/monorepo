```typescript {% title="app/http/controllers/articles/update.ts" %}
import { apply, parse } from "@sdxc/json-patch";
import { isFailure } from "@sdxc/result";

import { findArticle, saveArticle } from "~/app/models/articles";

export async function updateArticle(request: Request, id: string) {
	let patch = parse(await request.text());
	if (isFailure(patch)) {
		return new Response(patch.error.message, { status: 400 });
	}

	let article = await findArticle(id);
	if (!article) return new Response("Not found", { status: 404 });

	let updated = apply(article, patch.data);
	if (isFailure(updated)) {
		return new Response(updated.error.message, { status: 409 });
	}

	await saveArticle(id, updated.data);
	return Response.json(updated.data);
}
```
