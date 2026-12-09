```typescript {% title="app/services/revisions.ts" %}
import { diffLines, stringifyPatch } from "@sdxc/diff";

export function compareRevisions(path: string, before: string, after: string) {
	let { hunks, additions, deletions } = diffLines(before, after);

	let patch = stringifyPatch([
		{ oldPath: path, newPath: path, status: "modified", binary: false, hunks },
	]);

	return { additions, deletions, patch };
}

compareRevisions("notes.md", "Ship it\nLater\n", "Ship it\nToday\n");
// { additions: 1, deletions: 1, patch: "diff --git a/notes.md b/notes.md\n…" }
```
