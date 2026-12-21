```typescript {% title="scripts/rename-imports.ts" %}
import { glob, readFile, writeFile } from "node:fs/promises";

import { rewriteSpecifiers } from "@sdxc/codemod";
import { unwrap } from "@sdxc/result";

for await (let file of glob("app/**/*.{ts,tsx}")) {
	let source = await readFile(file, "utf8");

	let edit = unwrap(
		rewriteSpecifiers(file, source, ({ specifier }) => {
			if (!specifier.startsWith("@acme/")) return null;
			return specifier.replace("@acme/", "acme/");
		}),
	);

	if (edit.changed) await writeFile(file, edit.source);
}
```
