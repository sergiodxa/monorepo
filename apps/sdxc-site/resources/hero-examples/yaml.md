```typescript {% title="app/services/redirects.ts" %}
import { isFailure } from "@sdxc/result";
import { parse } from "@sdxc/yaml";
import * as s from "remix/data-schema";

const REDIRECTS = s.array(s.object({ from: s.string(), to: s.string() }));

export async function loadRedirects(bucket: R2Bucket) {
	let file = await bucket.get("redirects.yaml");
	if (!file) return [];

	let parsed = parse(await file.text());
	if (isFailure(parsed)) return [];
	let redirects = s.parseSafe(REDIRECTS, parsed.data);
	return redirects.success ? redirects.value : [];
}

// redirects.yaml
// - from: /blog
//   to: /posts
```
