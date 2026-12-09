```typescript {% title="app/services/promotions.ts" %}
import { createLanguage } from "@sdxc/expression";
import { isFailure, isSuccess } from "@sdxc/result";

const rules = createLanguage();

export function compileRule(text: string) {
	let parsed = rules.parse(text);
	if (isFailure(parsed)) return parsed;
	return rules.compile(parsed.data);
}

let rule = compileRule(`ctx.plan.tier == "pro" and ctx.country in ["AR", "UY"]`);

if (isSuccess(rule)) {
	rules.evaluate(rule.data, { plan: { tier: "pro" }, country: "AR" }); // true
	rules.evaluate(rule.data, { plan: { tier: "free" } }); // false
}
```
