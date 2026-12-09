```typescript {% title="app/services/api-reference.ts" %}
import { extract, findTag } from "@sdxc/jsdoc";
import { isFailure } from "@sdxc/result";

export function apiReference(path: string, source: string) {
	let module = extract(source, { path });
	if (isFailure(module)) return [];

	return module.data.children.map((node) => ({
		id: node.id,
		kind: node.kind,
		description: node.comment?.description ?? "",
		returns: node.signatures[0]?.returns ?? null,
		example: findTag(node.comment, "example")?.text ?? null,
		deprecated: node.flags.deprecated,
	}));
}
```
