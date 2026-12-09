```typescript {% title="app/http/controllers/scim/users.ts" %}
import { isFailure } from "@sdxc/result";
import { errorResponse, parseUser, readBody, scimResponse, userResource } from "@sdxc/scim";

export async function createUser(request: Request): Promise<Response> {
	let body = await readBody(request);
	if (isFailure(body)) return errorResponse(body.error);

	let user = parseUser(body.data);
	if (isFailure(user)) return errorResponse(user.error);

	let stored = await saveUser(user.data);
	return scimResponse(userResource(stored), { status: 201 });
}
```
