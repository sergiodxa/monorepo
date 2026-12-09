```typescript {% title="app/policies/reports.ts" %}
import { abilities, ability, allow, definePolicy, deny, fact } from "@sdxc/authz";

export const ABILITIES = abilities({
	reports: { read: ability(), export: ability() },
});

export const POLICY = definePolicy(ABILITIES, {
	facts: { billing: fact<{ features: string[] }>() },
	roles: {
		viewer: [allow("reports.read")],
		analyst: { inherits: ["viewer"], grants: [allow("reports.export")] },
	},
	guards: [
		deny("reports.export", {
			when: {
				op: "not",
				of: { op: "includes", field: "billing.features", value: "exports" },
			},
		}),
	],
});
```
