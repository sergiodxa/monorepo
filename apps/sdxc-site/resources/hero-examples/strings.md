```typescript {% title="app/services/posts.ts" %}
import { excerpt, pluralize, slugify, titleize } from "@sdxc/strings";

export function summarizePost(title: string, body: string, comments: number) {
	let heading = titleize(title);
	return {
		heading,
		slug: slugify(heading),
		excerpt: excerpt(body, { length: 160, words: true }),
		comments: `${comments} ${pluralize("comment", comments)}`,
	};
}

summarizePost("the state of javascript in 2026", body, 1);
// heading: "The State of JavaScript in 2026"
// slug: "the-state-of-javascript-in-2026"
// comments: "1 comment"
```
