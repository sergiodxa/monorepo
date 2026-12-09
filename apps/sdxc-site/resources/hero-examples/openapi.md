```typescript {% title="app/http/openapi/books.ts" %}
import * as s from "@sdxc/json-schema";
import { createDocument, defineOperation } from "@sdxc/openapi";

import { PROBLEMS } from "~/config/problems";
import routes from "~/routes/api";

export const BOOK_UPDATE = defineOperation("bookUpdate", routes.books.update, {
	summary: "Update a book",
	params: s.object({ bookId: s.string() }),
	body: s.object({ title: s.optional(s.string()) }),
	responses: { 200: { description: "The updated book" } },
	problems: ["validationError", "notFound"],
});

export function buildApiDocument() {
	return createDocument({
		info: { title: "Books API", version: "1" },
		servers: [{ url: "https://api.example.com" }],
		problems: PROBLEMS,
	}).add(BOOK_UPDATE);
}
```
