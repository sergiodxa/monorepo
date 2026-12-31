/**
 * Stories of a chapter's page: every kind of block over three scenes, the newest chapter of an
 * ongoing story, the last of a finished one, and the bar's list of chapters open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories, StoryFrames } from "@sdxc/stories";
import type { RemixNode } from "remix/component";

import { renderPage, STORY_ASSETS } from "~/app/test/stories";
import { BLOCKS, CHAPTER_PAGE, PARTS, STORY } from "~/app/test/story-fiction";
import { CHAPTER_HREF, thread, THREAD_HREF } from "~/app/test/story-threads";
import { ChapterView } from "~/resources/views/stories/chapter";
import { StoryCommentsView } from "~/resources/views/stories/comments";
import { ChapterKudosView } from "~/resources/views/stories/kudos";

/** Where the newest chapter is read. */
const NEWEST_HREF = "/stories/the-lamp-keepers-apprentice/6-low-water";

/** A chapter's kudos, as its page frames them. */
function kudos(count: number): RemixNode {
	return ChapterKudosView()({ model: { action: "/kudos", count, given: 0, limited: false } });
}

/** A chapter's shared thread, as its page frames it. */
function comments(changes: Partial<StoryCommentsView.Model> = {}): RemixNode {
	return StoryCommentsView()({
		model: thread({ part: "published", ...changes }),
		assets: STORY_ASSETS,
	});
}

/** The kudos and the comments of both chapters. */
export const frames = {
	[`${CHAPTER_HREF}/kudos`]: () => kudos(128),
	[THREAD_HREF]: () => comments(),
	[`${NEWEST_HREF}/kudos`]: () => kudos(0),
	[`${NEWEST_HREF}/comments`]: () => comments({ comments: [] }),
} satisfies StoryFrames;

/** The last chapter out, of a story in the state `status`. */
function lastChapter(status: "ongoing" | "complete"): RemixNode {
	let [first, second] = PARTS;
	return renderPage(ChapterView, {
		...CHAPTER_PAGE,
		story: { ...STORY, status },
		chapter: second!.chapters[1]!,
		part: second!.part,
		image: null,
		blocks: BLOCKS.slice(0, 4),
		previous: second!.chapters[0]!,
		next: null,
		contents: [first!, second!],
		quote: null,
	});
}

export default {
	usual: () => renderPage(ChapterView, { ...CHAPTER_PAGE, quote: null }),
	caughtUp: () => lastChapter("ongoing"),
	chapterList: () => (
		<>
			{renderPage(ChapterView, { ...CHAPTER_PAGE, quote: null })}
			<button hidden type="button" popovertarget="chapter-list" data-story-press="" />
		</>
	),
	theEnd: () => lastChapter("complete"),
} satisfies Stories;
