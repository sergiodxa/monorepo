```tsx {% title="resources/components/member-card.tsx" %}
import type { Handle } from "remix/component";

import * as u from "@sdxc/u";

export function MemberCard(handle: Handle<{ name: string; role: string }>) {
	return () => (
		<article
			mix={[
				u.vstack({ gap: 1 }),
				u.p(4),
				u.rounded("lg"),
				u.surface(),
				u.hover(u.shadow("md")),
				u.motionSafe(u.transition("box-shadow")),
			]}
		>
			<strong mix={u.weight("semibold")}>{handle.props.name}</strong>
			<span mix={[u.text("sm"), u.fg("neutral.muted")]}>{handle.props.role}</span>
		</article>
	);
}
```
