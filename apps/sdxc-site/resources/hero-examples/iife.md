```tsx {% title="resources/components/plan-badge.tsx" %}
import type { Handle } from "remix/component";

import { iife } from "@sdxc/iife";

interface Team {
	plan: "free" | "pro" | "enterprise";
	trialEndsAt: Date | null;
}

export function PlanBadge(handle: Handle<{ team: Team }>) {
	return () => {
		let { team } = handle.props;
		let label = iife(() => {
			if (team.plan === "enterprise") return "Priority support";
			let ends = team.trialEndsAt?.toDateString();
			if (ends) return `Trial ends ${ends}`;
			return "Standard support";
		});
		return <p>{label}</p>;
	};
}
```
