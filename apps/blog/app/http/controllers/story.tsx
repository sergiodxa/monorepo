/**
 * HTTP action for a story's page at `/stories/:story`. A draft story, or a slug no story has,
 * answers 404, so a story reaches readers only once it is published.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createAction } from "remix/router";

import type { AppContext } from "~/app/initializers/router";

import { StoryParamsSchema } from "~/app/http/validators/stories";
import { NotFoundViewModel } from "~/app/http/view-models/not-found";
import { TAGS } from "~/app/initializers/cache";
import { storyCacheControl, storyPage } from "~/app/services/stories/reading";
import { NotFoundView } from "~/resources/views/not-found";
import { StoryView } from "~/resources/views/stories/story";
import routes from "~/routes/web";

/**
 * The 404 a story or chapter URL naming nothing a reader can open answers with.
 *
 * @param ctx The request's context.
 */
export function storyNotFound(ctx: AppContext): Promise<Response> {
	return ctx.render(
		NotFoundView,
		NotFoundViewModel.page({
			title: "Story not found",
			description: "This story or chapter is not published, or the link is wrong.",
			emoji: "📖",
		}),
		{ status: 404 },
	);
}

/** How long the edge keeps a story's page, in seconds, so its kudos are at most an hour behind. */
const STORY_PAGE_SECONDS = 60 * 60;

/** Serves the story's page, cached under the story's tag. */
export default createAction(routes.story, async (ctx) => {
	let params = await validate({ story: ctx.params.story }, StoryParamsSchema);
	if (isFailure(params)) return storyNotFound(ctx);
	let now = new Date();
	let page = await storyPage(ctx.models, params.data.story, now.toISOString());
	if (page === null) return storyNotFound(ctx);
	ctx.cache(
		await storyCacheControl(ctx.models, [page.story.id], now, STORY_PAGE_SECONDS),
		TAGS.story(page.story.slug),
		TAGS.storyIndex(page.story.slug),
	);
	return ctx.render(StoryView, page);
});
