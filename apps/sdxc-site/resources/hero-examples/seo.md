```tsx {% title="resources/components/article-head.tsx" %}
import type { Handle } from "remix/component";

import { createSeo, Seo } from "@sdxc/seo";

const seo = createSeo({
	baseUrl: "https://example.com",
	siteName: "Example",
	defaultDescription: "Notes on building for the web.",
});

export function ArticleHead(handle: Handle<{ slug: string; title: string }>) {
	return () => {
		let { slug, title } = handle.props;
		let url = seo.canonical(`/articles/${slug}`);
		let schema = seo.schema.article({
			headline: title,
			datePublished: "2026-12-08",
			author: { name: "Jane Doe" },
			url,
		});

		return <Seo title={title} canonical={url} site={seo.site} schema={schema} />;
	};
}
```
