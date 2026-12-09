```tsx {% title="resources/components/article-body.tsx" %}
import type { Handle } from "remix/component";

import { Markdown } from "@sdxc/markdown";
import { toRemix } from "@sdxc/markdown/remix";
import { math } from "@sdxc/math/markdown";
import { MathTag } from "@sdxc/math/ui";
import { isFailure } from "@sdxc/result";

export function ArticleBody(handle: Handle<{ source: string }>) {
	return () => {
		let parsed = Markdown.parse(handle.props.source);
		if (isFailure(parsed)) return <pre>{handle.props.source}</pre>;

		let walked = Markdown.walk(parsed.data.document, math);
		if (isFailure(walked)) return <pre>{handle.props.source}</pre>;

		return toRemix(walked.data, { components: { math: MathTag } });
	};
}
```
