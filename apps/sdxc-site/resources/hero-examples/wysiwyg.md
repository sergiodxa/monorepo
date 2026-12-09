```tsx {% title="resources/components/post-form.tsx" %}
import type { Handle } from "remix/component";

import { Markdown } from "@sdxc/markdown";
import { WysiwygEditor } from "@sdxc/wysiwyg/ui";

export function PostForm(handle: Handle<{ body: string }>) {
	return () => {
		let parsed = Markdown.parse(handle.props.body);
		if (parsed.status !== "success") return <p>This post could not be read.</p>;
		return (
			<form method="post">
				<WysiwygEditor document={parsed.data.document} name="body" aria-label="Post body" />
				<button>Save</button>
			</form>
		);
	};
}
```
