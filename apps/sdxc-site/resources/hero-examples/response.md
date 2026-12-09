```typescript {% title="app/http/controllers/api/articles.ts" %}
import { created, noContent, notFound, ok } from "@sdxc/response";

export async function show(slug: string) {
	let article = await findArticle(slug);
	if (!article) return notFound({ error: "Article not found" });
	return ok({ article }); // 200 { article, ok: true }
}

export async function create(input: ArticleInput) {
	let article = await insertArticle(input);
	return created({ article }, { headers: { Location: `/articles/${article.id}` } });
}

export async function destroy(id: string) {
	await deleteArticle(id);
	return noContent(); // 204, no body
}
```
