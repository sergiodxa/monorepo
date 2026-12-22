```tsx {% title="resources/components/post-list.tsx" %}
import type { Handle } from "remix/component";

import { LazyFrame } from "@sdxc/lazy-frame/ui";

interface Props {
	posts: { id: string; title: string }[];
	older: string;
}

export function PostList(handle: Handle<Props>) {
	return () => (
		<section>
			<ol>
				{handle.props.posts.map((post) => (
					<li key={post.id}>{post.title}</li>
				))}
			</ol>
			<LazyFrame src={`${handle.props.older}&frame`}>
				<a href={handle.props.older}>Older posts</a>
			</LazyFrame>
		</section>
	);
}
```
