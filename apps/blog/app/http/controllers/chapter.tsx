/**
 * HTTP action for a chapter at `/stories/:story/<number>-<slug>`. The number alone, or a slug
 * the chapter no longer has, redirects permanently to the chapter's current address, so a
 * short link and a link from before a rename both arrive. A link sharing a quote the chapter
 * contains gives the page that quote's card.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createAction } from "remix/router";

import { storyNotFound } from "~/app/http/controllers/story";
import { ChapterParamsSchema, chapterSegment } from "~/app/http/validators/stories";
import { TAGS } from "~/app/initializers/cache";
import { sharedQuote } from "~/app/services/stories/quote";
import { chapterPage, storyCacheControl } from "~/app/services/stories/reading";
import { ChapterView } from "~/resources/views/stories/chapter";
import { chapterHref } from "~/resources/views/stories/story";
import routes from "~/routes/web";

/** Serves the chapter, cached under its story's tag, or redirects to its address. */
export default createAction(routes.chapter, async (ctx) => {
	let params = await validate(
		{ story: ctx.params.story, chapter: ctx.params.chapter },
		ChapterParamsSchema,
	);
	if (isFailure(params)) return storyNotFound(ctx);
	let segment = chapterSegment(params.data.chapter);
	if (segment === null) return storyNotFound(ctx);

	let now = new Date();
	let page = await chapterPage(ctx.models, params.data.story, segment.number, now.toISOString());
	if (page === null) return storyNotFound(ctx);
	if (segment.slug !== page.chapter.slug) {
		return redirect(chapterHref(page.story.slug, page.chapter), {
			status: redirect.Status.Permanent,
		});
	}

	ctx.cache(
		await storyCacheControl(ctx.models, [page.story.id], now),
		TAGS.story(page.story.slug),
		TAGS.chapter(page.chapter.id),
	);
	return ctx.render(ChapterView, {
		...page,
		quote: sharedQuote(page.blocks, ctx.url.searchParams),
	});
});
