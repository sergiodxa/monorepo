/**
 * HTTP action for `/stories`, the index of every published story with how far it has come.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { TAGS } from "~/app/initializers/cache";
import { storyCacheControl, storyIndex } from "~/app/services/stories/reading";
import { StoriesView } from "~/resources/views/stories/index";
import routes from "~/routes/web";

/** Serves the index, cached under the post-list tag, which every story write purges. */
export default createAction(routes.stories, async (ctx) => {
	let now = new Date();
	let entries = await storyIndex(ctx.models, now.toISOString());
	let ids = entries.map((entry) => entry.story.id);
	ctx.cache(await storyCacheControl(ctx.models, ids, now), TAGS.postList());
	return ctx.render(StoriesView, { entries });
});
