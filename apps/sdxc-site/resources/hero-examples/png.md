```typescript {% title="app/services/avatars/normalize.ts" %}
import type { Result } from "@sdxc/result";

import { decode } from "@sdxc/png/decode";
import { encode } from "@sdxc/png/encode";
import { failure, isFailure, success } from "@sdxc/result";

export async function normalizeAvatar(upload: Uint8Array): Promise<Result<Uint8Array, string>> {
	let decoded = decode(upload);
	let info = await decoded.info(); // reads the header only
	if (isFailure(info)) return failure(info.error.code);

	let { width, height } = info.data;
	if (width !== height) return failure("not-square");
	if (width > 1024) return failure("too-large");

	let bytes = await encode(decoded).bytes(); // decodes the rest while it encodes
	return isFailure(bytes) ? failure(bytes.error.code) : success(bytes.data);
}
```
