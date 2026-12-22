```tsx {% title="resources/components/finish-button.tsx" %}
import type { Handle } from "remix/component";

import { confetti } from "@sdxc/confetti";
import { clientEntry, on } from "remix/component";

export const FinishButton = clientEntry(import.meta.url, function FinishButton(handle: Handle) {
	return () => (
		<button
			mix={on("click", (event) => {
				void confetti({ from: event.currentTarget, shapes: "star", colors: "gold" });
			})}
		>
			Finish the course
		</button>
	);
});
```
