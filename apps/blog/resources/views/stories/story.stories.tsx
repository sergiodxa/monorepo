/**
 * Stories of a story's page: one with a cover, two parts and kudos, and one just started, with
 * nothing out yet and no comments loaded.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories, StoryFrames } from "@sdxc/stories";

import { renderPage, STORY_ASSETS } from "~/app/test/stories";
import { STORY, STORY_PAGE } from "~/app/test/story-fiction";
import { thread } from "~/app/test/story-threads";
import { StoryCommentsView } from "~/resources/views/stories/comments";
import { StoryView } from "~/resources/views/stories/story";
import routes from "~/routes/web";

/** The comments of the story, which the page frames. */
export const frames = {
	[routes.storyComments.index.href({ story: STORY.slug })]: () =>
		StoryCommentsView()({ model: thread({ part: "published" }), assets: STORY_ASSETS }),
} satisfies StoryFrames;

export default {
	usual: () => renderPage(StoryView, STORY_PAGE),
	nothingOutYet: () =>
		renderPage(StoryView, {
			...STORY_PAGE,
			story: { ...STORY, summary: "" },
			cover: null,
			parts: [],
			chapters: 0,
			words: 0,
			kudos: new Map<string, number>(),
		}),
} satisfies Stories;
