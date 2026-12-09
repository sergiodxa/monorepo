```typescript {% title="app/services/settings.ts" %}
import { readFile } from "node:fs/promises";

import * as JSONC from "@sdxc/jsonc";
import { failure, isFailure, success } from "@sdxc/result";
import * as s from "remix/data-schema";

const SETTINGS = s.object({ port: s.number(), hosts: s.array(s.string()) });

export async function loadSettings(path: string) {
	let parsed = JSONC.parse(await readFile(path, "utf8"));
	if (isFailure(parsed)) {
		let { line, column, reason } = parsed.error;
		return failure(new Error(`${path}:${line}:${column} ${reason}`));
	}

	let settings = s.parseSafe(SETTINGS, parsed.data);
	if (!settings.success) return failure(new Error(`${path}: invalid settings`));
	return success(settings.value);
}
```
