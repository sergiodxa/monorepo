/**
 * HTTP action for a story's RSS feed at `/stories/:story.rss`, listing each chapter out as an
 * item, newest first. It is cached under the story's tag, so publishing purges it, and only
 * until the next scheduled chapter, so that chapter reaches subscribers on time.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { text, xml } from "@sdxc/http/response";
import { isFailure } from "@sdxc/result";
import { RSS } from "@sdxc/rss";
import { validate } from "@sdxc/validate";
import { createAction } from "remix/router";

import { storyNotFound } from "~/app/http/controllers/story";
import { StoryParamsSchema } from "~/app/http/validators/stories";
import { TAGS } from "~/app/initializers/cache";
import { storyFeed } from "~/app/services/stories/feed";
import { storyCacheControl } from "~/app/services/stories/reading";
import routes from "~/routes/web";

/** Serves the feed; a draft story or unknown slug answers 404, data RSS refuses a logged 500. */
export default createAction(routes.storyFeed, async (ctx) => {
	let params = await validate({ story: ctx.params.story }, StoryParamsSchema);
	if (isFailure(params)) return storyNotFound(ctx);
	let now = new Date();
	let found = await storyFeed(ctx.models, params.data.story, now.toISOString(), ctx.url);
	if (found === null) return storyNotFound(ctx);

	let rss = RSS.stringify(found.feed);
	if (isFailure(rss)) {
		ctx.log.fail(rss.error, { story: { slug: params.data.story, format: "rss" } });
		return text("Internal Server Error", { status: 500 });
	}
	ctx.cache(
		await storyCacheControl(ctx.models, [found.storyId], now),
		TAGS.story(params.data.story),
		TAGS.storyIndex(params.data.story),
	);
	return xml(rss.data);
});
