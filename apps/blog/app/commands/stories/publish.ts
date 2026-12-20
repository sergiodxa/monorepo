/**
 * `stories publish`: publishes a story's drafts up to a chapter, dated now, and the story with
 * them when it was not published yet. It announces nothing, which is how a backlog goes out,
 * and chapters already published keep their dates, so running it twice is safe.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createCommand, failure, success } from "@sdxc/cli";
import { Models } from "@sdxc/data-model/cli";
import { isFailure } from "@sdxc/result";

import type { BlogModels } from "~/app/models";

import commandset from "~/app/commands";

/** Prints how many chapters it published; a story without a cover is refused. */
export default createCommand(commandset.stories.publish, async (ctx) => {
	let models = ctx.require(Models) as BlogModels;
	let story = await models.stories.findBySlug(ctx.flags.story);
	if (story === null) return failure(new Error(`No story ${ctx.flags.story}`));
	if (story.cover_id === null) {
		return failure(new Error(`Upload a cover for ${story.title} in the CMS before publishing`));
	}

	let now = new Date().toISOString();
	let published = await models.chapters.publishThrough(story.id, ctx.flags.through, now);
	if (story.published_at === null && published > 0) {
		let updated = await models.stories.update(story.id, { published_at: now });
		if (isFailure(updated)) return failure(updated.error);
	}
	ctx.stdout(`Published ${published} chapter(s) of ${story.title}\n`);
	return success();
});
