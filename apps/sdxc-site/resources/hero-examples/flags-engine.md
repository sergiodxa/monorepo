```typescript {% title="app/services/checkout-flags.ts" %}
import type { FlagDefinition } from "@sdxc/flags-engine";

import { createEngine } from "@sdxc/flags-engine";
import { InMemoryFlagStore } from "@sdxc/flags-engine/store/memory";

const NEW_CHECKOUT: FlagDefinition = {
	variants: { on: true, off: false },
	defaultVariant: "off",
	targeting: [
		{ when: { op: "eq", field: "plan", value: "pro" }, serve: "on" },
		{ when: { op: "always" }, serve: { weights: { on: 10, off: 90 } } },
	],
};

const engine = createEngine({
	store: new InMemoryFlagStore({ flags: { "new-checkout": NEW_CHECKOUT } }),
});

export async function hasNewCheckout(user: { id: string; plan: string }) {
	if (engine.stale) await engine.load();
	let context = { targetingKey: user.id, plan: user.plan };
	return engine.evaluate("new-checkout", false, context).value;
}
```
