```typescript {% title="app/http/middleware/priority.ts" %}
import { isSuccess } from "@sdxc/result";
import { getField, setField } from "@sdxc/structured-fields";
import { sf } from "@sdxc/structured-fields/schema";
import * as s from "remix/data-schema";

const PRIORITY = s.object({
	u: s.optional(sf.value(sf.integer())),
	i: s.optional(sf.value(s.boolean())),
});

export function urgency(request: Request): number {
	let result = getField(request.headers, "Priority", "dictionary", PRIORITY);
	if (isSuccess(result) && result.data) return result.data.u ?? 3;
	return 3;
}

let headers = new Headers();
let limit = [{ value: "default", params: { r: 0, t: 7 } }];
setField(headers, "RateLimit", limit, "list");
// RateLimit: "default";r=0;t=7
```
