```tsx {% title="resources/components/code-block.tsx" %}
import type { Handle } from "remix/component";

import { tokenize } from "@sdxc/highlight";

interface CodeBlockProps {
	code: string;
	language: string;
}

export function CodeBlock(handle: Handle<CodeBlockProps>) {
	return () => (
		<pre>
			<code class={`language-${handle.props.language}`}>
				{tokenize(handle.props.code, handle.props.language).map((token) => {
					if (token.type === "plain") return token.value;
					return <span class={`token ${token.type}`}>{token.value}</span>;
				})}
			</code>
		</pre>
	);
}
```
