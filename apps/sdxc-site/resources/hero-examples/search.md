```typescript {% title="app/models/article-search.ts" %}
import type { Database } from "remix/data-table";

import { isFailure } from "@sdxc/result";
import { defineSearch, parseQuery } from "@sdxc/search";

import { articles } from "~/database/schema";

const ARTICLE_SEARCH = defineSearch({
	table: articles,
	columns: [
		{ name: "title", weight: 10, field: "title" },
		{ name: "body", weight: 1 },
	],
	fts: { table: "articles_fts" },
});

export async function searchArticles(db: Database, input: string) {
	let parsed = parseQuery(input, { fields: ARTICLE_SEARCH.fields });
	if (isFailure(parsed) || parsed.data === null) return [];

	return ARTICLE_SEARCH.query(db, parsed.data).limit(10).all();
}
```
