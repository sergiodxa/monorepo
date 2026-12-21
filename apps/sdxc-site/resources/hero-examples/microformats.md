```tsx {% title="resources/components/post-entry.tsx" %}
import type { Handle } from "remix/component";

import { mf, MicroTime } from "@sdxc/microformats/ui";

import type { Post } from "~/app/models/posts";

export function PostEntry(handle: Handle<{ post: Post }>) {
	return () => {
		let { post } = handle.props;
		return (
			<article mix={[mf("h-entry")]}>
				<h1 mix={[mf("p-name")]}>{post.title}</h1>
				<a href={post.url} mix={[mf("u-url", "u-uid")]}>
					<MicroTime property="dt-published" value={post.publishedAt}>
						{post.publishedLabel}
					</MicroTime>
				</a>
				<div mix={[mf("e-content")]}>{post.body}</div>
			</article>
		);
	};
}
```
