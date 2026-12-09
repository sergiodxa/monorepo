```typescript {% title="app/services/avatars/normalize.ts" %}
import type { Result } from "@sdxc/result";

import { decode, encode } from "@sdxc/png";
import { failure, isFailure, success } from "@sdxc/result";

export async function normalizeAvatar(upload: Uint8Array): Promise<Result<Uint8Array, string>> {
	let image = await decode(upload);
	if (isFailure(image)) return failure(image.error.code);

	let { width, height } = image.data;
	if (width !== height) return failure("not-square");
	if (width > 1024) return failure("too-large");

	return success(await encode(image.data));
}
```
