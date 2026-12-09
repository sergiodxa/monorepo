```typescript {% title="app/http/controllers/products/update.ts" %}
import * as s from "@sdxc/json-schema";
import * as checks from "@sdxc/json-schema/checks";
import { unwrap } from "@sdxc/result";

import { saveProduct } from "~/app/models/products";

const PRODUCT_UPDATE = s.object({
	name: s.string().pipe(checks.minLength(1), checks.maxLength(255)),
	stock: s.optional(s.integer().pipe(checks.min(0))),
	url: s.string().pipe(checks.url()),
});

export async function updateProduct(request: Request, id: string) {
	let body = s.parseSafe(PRODUCT_UPDATE, await request.json());
	if (!body.success) return Response.json(body.issues, { status: 422 });
	return Response.json(await saveProduct(id, body.value));
}

export function productUpdateSchema() {
	return Response.json(unwrap(s.toJSONSchema(PRODUCT_UPDATE)));
}
```
