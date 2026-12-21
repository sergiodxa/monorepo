```typescript {% title="scripts/make-flag.ts" %}
import { readFile } from "node:fs/promises";

import * as blueprint from "@sdxc/blueprint";
import { unwrap } from "@sdxc/result";
import * as s from "remix/data-schema";

const SCHEMA = s.object({ to: s.string() });

export async function makeFlag(name: string, variants: string[]) {
	let text = await readFile("stubs/flag.stub", "utf8");
	let stub = unwrap(blueprint.parse(text, { schema: SCHEMA, source: "flag.stub" }));

	let values = { name, variants };
	let path = unwrap(blueprint.render(stub.frontmatter.to, values));
	let content = unwrap(blueprint.render(stub, values));

	let files = [{ path, content }];
	let plan = unwrap(await blueprint.plan(files, { root: process.cwd() }));
	if (plan.conflicts.length > 0) return plan.conflicts;
	return unwrap(await blueprint.write(plan));
}
```
