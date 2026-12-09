```typescript {% title="app/initializers/mcp.ts" %}
import * as s from "@sdxc/json-schema";
import { createHandler, tool, tools, ToolError } from "@sdxc/mcp/server";

import { searchDocuments } from "~/app/models/documents";

const toolset = tools({
	search: tool("search_documents", {
		description: "Searches published documents by title, excerpt and tags.",
		input: s.object({ query: s.string() }),
		annotations: { readOnlyHint: true },
	}),
});

export const mcp = createHandler({ name: "documents", version: "1.0.0" });

mcp.tools.map(toolset.search, async (ctx) => {
	let documents = await searchDocuments(ctx.input.query);
	if (documents.length === 0) throw new ToolError("Nothing matched.");
	return documents;
});
```
