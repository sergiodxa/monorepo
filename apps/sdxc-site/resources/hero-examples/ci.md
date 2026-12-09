```typescript {% title="ci.ts" %}
import { defineCI } from "@sdxc/ci";

export default defineCI(async (ci) => {
	await ci.step("Install", "npm ci", { halt: true });

	await ci.parallel("Checks", [
		() => ci.step("Types", "tsc --noEmit"),
		() => ci.step("Lint", "npm run lint"),
	]);

	await ci.matrix("Workspaces", await ci.workspaces(), async (ws) => {
		await ci.step(`Test ${ws.name}`, "npm test", { cwd: ws.path, cache: true });
	});

	if (ci.status === "passing") await ci.signoff("All systems go.");
	else ci.failure("CI failed. Do not push.", "Fix the steps above.");
});
```
