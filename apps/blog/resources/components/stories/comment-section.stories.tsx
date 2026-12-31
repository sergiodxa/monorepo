/**
 * Stories of a paragraph's comments: the drawer a paragraph's button opens over the chapter,
 * holding that paragraph's thread.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories, StoryFrames } from "@sdxc/stories";

import { STORY_ASSETS } from "~/app/test/stories";
import { COMMENTS } from "~/app/test/story-fiction";
import { thread, THREAD_HREF } from "~/app/test/story-threads";
import {
	CommentSection,
	PARAGRAPH_COMMENTS_ID,
	ParagraphComments,
} from "~/resources/components/stories/comment-section";
import { StoryCommentsView } from "~/resources/views/stories/comments";
import { StoryShell } from "~/resources/views/stories/parts";

/** The words the drawer's comments are about. */
const PARAGRAPH = "Nobody on the island had ever read as far as the word address.";

/** The chapter's thread, or one paragraph's when the drawer asks for it. */
export const frames = {
	[THREAD_HREF]: (url) => {
		let anchor = url.searchParams.get("block");
		let model = anchor
			? thread({ block: { anchor, text: PARAGRAPH }, comments: COMMENTS.slice(0, 1) })
			: thread({ part: "published" });
		return StoryCommentsView()({ model, assets: STORY_ASSETS });
	},
} satisfies StoryFrames;

export default {
	chapter: () => (
		<StoryShell assets={STORY_ASSETS} title="Comments" description="Comments">
			<main class="chapter">
				<CommentSection href={THREAD_HREF} />
			</main>
		</StoryShell>
	),
	paragraph: () => (
		<StoryShell assets={STORY_ASSETS} title="Comments" description="Comments">
			<main class="chapter">
				<div class="chapter-body">
					<p>
						{PARAGRAPH}{" "}
						<button
							type="button"
							data-block="p-2v"
							data-count="3"
							commandfor={PARAGRAPH_COMMENTS_ID}
							command="show-modal"
							data-story-press=""
						>
							3 comments
						</button>
					</p>
				</div>
			</main>
			<ParagraphComments href={THREAD_HREF} />
		</StoryShell>
	),
} satisfies Stories;
