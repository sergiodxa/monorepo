```typescript {% title="app/services/health-check.ts" %}
import type { JSONValue } from "@sdxc/jsonpath";

import { JSONPath } from "@sdxc/jsonpath";
import { failure, isFailure, success } from "@sdxc/result";

export async function checkHealth(url: string, assertion: string) {
	let query = JSONPath.parse(assertion);
	if (isFailure(query)) return query;

	let response = await fetch(url);
	let body = (await response.json()) as JSONValue;
	let down = query.data.values(body);
	if (down.length > 0) return failure(new Error(`Down: ${down.join(", ")}`));
	return success(response.status);
}
```
