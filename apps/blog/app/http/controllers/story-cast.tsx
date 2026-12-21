/**
 * HTTP action for a story's characters at `/stories/:story/characters`: every character with a
 * line out, each with their card and the chapter they first speak in. A draft story, or a slug
 * no story has, answers 404.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createAction } from "remix/router";

import { storyNotFound } from "~/app/http/controllers/story";
import { StoryParamsSchema } from "~/app/http/validators/stories";
import { TAGS } from "~/app/initializers/cache";
import { castPage, storyCacheControl } from "~/app/services/stories/reading";
import { StoryCastView } from "~/resources/views/stories/cast";
import routes from "~/routes/web";

/**
 * Serves the characters page under the story's tag, which a profile edit purges; while a
 * chapter is scheduled it expires when that chapter comes out, so its newcomers appear.
 */
export default createAction(routes.storyCast, async (ctx) => {
	let params = await validate({ story: ctx.params.story }, StoryParamsSchema);
	if (isFailure(params)) return storyNotFound(ctx);
	let now = new Date();
	let page = await castPage(ctx.models, params.data.story, now.toISOString());
	if (page === null) return storyNotFound(ctx);
	ctx.cache(await storyCacheControl(ctx.models, [page.story.id], now), TAGS.story(page.story.slug));
	return ctx.render(StoryCastView, page);
});
