```typescript {% title="app/services/content-hash.ts" %}
import { canonicalize } from "@sdxc/json-canonical";
import { isFailure, success } from "@sdxc/result";

export async function contentHash(document: unknown) {
	let canonical = canonicalize(document);
	if (isFailure(canonical)) return canonical;

	let bytes = new TextEncoder().encode(canonical.data);
	let digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
	let hex = Array.from(digest, (byte) => byte.toString(16).padStart(2, "0"));
	return success(hex.join(""));
}
```
