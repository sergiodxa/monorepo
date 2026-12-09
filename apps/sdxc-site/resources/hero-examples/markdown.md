```tsx {% title="app/http/controllers/posts/show.tsx" %}
import { Markdown } from "@sdxc/markdown";
import { toRemix } from "@sdxc/markdown/remix";
import { isFailure } from "@sdxc/result";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import routes from "~/routes/web";

const FRONTMATTER = s.object({ title: s.string() });

export default createAction(routes.posts.show, async (ctx) => {
	let source = await ctx.db.posts.source(ctx.params.slug);
	let parsed = Markdown.parse(source, { frontmatter: FRONTMATTER });
	if (isFailure(parsed)) return new Response(null, { status: 500 });

	let { frontmatter, document } = parsed.data;
	return ctx.render(
		<article>
			<h1>{frontmatter.title}</h1>
			{toRemix(document)}
		</article>,
	);
});
```
