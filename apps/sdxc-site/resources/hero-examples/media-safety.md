```typescript {% title="app/services/accept-upload.ts" %}
import type { MediaSafety } from "@sdxc/media-safety";

import { failure, isFailure, success } from "@sdxc/result";

export async function acceptUpload(safety: MediaSafety, file: File) {
	let data = new Uint8Array(await file.arrayBuffer());

	let scan = await safety.scan({ data, type: file.type });
	if (isFailure(scan)) return failure(new Error("Try again in a moment"));
	if (scan.data.match) return failure(new Error("This file cannot be used"));

	return success(data);
}
```
