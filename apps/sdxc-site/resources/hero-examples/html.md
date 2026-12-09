```typescript {% title="app/services/link-preview.ts" %}
import { HTML } from "@sdxc/html";
import { isFailure, isSuccess } from "@sdxc/result";

export async function linkPreview(url: string) {
	let page = await HTML.fetch(url);
	if (isFailure(page)) return null;

	let doc = page.data;
	let description = doc.meta("og:description");
	let heading = doc.query({ role: "heading", at: "first" });

	return {
		title: doc.title ?? (isSuccess(heading) ? heading.data.text : url),
		description: isSuccess(description) ? description.data : null,
	};
}
```
