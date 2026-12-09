```typescript {% title="app/services/export-book.ts" %}
import type { Book } from "~/app/models/books";

import { EPUB } from "@sdxc/epub";
import { isFailure } from "@sdxc/result";

export function exportBook(book: Book) {
	let built = EPUB.build({
		metadata: {
			identifier: `urn:uuid:${book.id}`,
			title: book.title,
			language: "en",
			modified: book.updatedAt,
		},
		chapters: book.chapters, // [{ id, title, body }], body as XHTML
	});
	if (isFailure(built)) return new Response(null, { status: 500 });

	return new Response(built.data.stream(), {
		headers: { "content-type": "application/epub+zip" },
	});
}
```
