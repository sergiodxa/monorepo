```tsx {% title="resources/components/message-body.tsx" %}
import type { Handle } from "remix/component";

import { indexEntries, tokenize } from "@sdxc/emoji";
import { emojis } from "@sdxc/emoji/catalog";

const INDEX = indexEntries([
	...emojis,
	{ shortcodes: ["shipit"], src: "/shipit.png", category: "custom" },
]);

export function MessageBody(handle: Handle<{ text: string }>) {
	return () => (
		<p>
			{tokenize(handle.props.text, INDEX).map((segment) => {
				if (segment.type === "text") return segment.value;
				if (segment.type === "unicode") return segment.emoji;
				return <img src={segment.src} alt={segment.name} />;
			})}
		</p>
	);
}
```
