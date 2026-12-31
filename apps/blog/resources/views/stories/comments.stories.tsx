/**
 * Stories of a comment thread: the one every reader shares, a signed-in reader's with their own
 * comments and forms, the signed-out and closed ones, every notice, and a paragraph's thread.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { RemixNode } from "remix/component";

import { renderPage, STORY_ASSETS } from "~/app/test/stories";
import { comment, COMMENTS } from "~/app/test/story-fiction";
import { thread } from "~/app/test/story-threads";
import { StoryCommentsView } from "~/resources/views/stories/comments";
import { StoryShell } from "~/resources/views/stories/parts";

/** The thread as the reading page frames it, under the story's text. */
function framed(
	changes: Partial<StoryCommentsView.Model> = {},
	after: RemixNode = null,
): RemixNode {
	return (
		<StoryShell assets={STORY_ASSETS} title="Comments" description="Comments">
			<main class="comment-page">
				<section class="story-comments" aria-label="Comments">
					{StoryCommentsView()({ model: thread(changes), assets: STORY_ASSETS })}
				</section>
				{after}
			</main>
		</StoryShell>
	);
}

/** The reader's own comments: one waiting for review and one they can still edit. */
const OWN = [
	comment("own-1", "Ada Lovelace", "Is there a map of the island? https://example.com/map", {
		own: true,
		waiting: true,
	}),
	comment("own-2", "Ada Lovelace", "The two stairs never meet, do they?", {
		own: true,
		editable: true,
		likes: 2,
	}),
];

export default {
	shared: () => framed({ part: "published" }),
	sharedAndClosed: () => framed({ part: "published", closed: true }),
	signedIn: () => framed({ comments: [...COMMENTS, ...OWN] }),
	signedOut: () => framed({ viewer: null, honeypot: null }),
	empty: () => framed({ comments: [] }),
	closed: () => framed({ closed: true }),
	replying: () => framed({ replyTo: "c1" }),
	replyingToAReply: () => framed({ replyTo: "c3" }),
	refused: () =>
		framed({
			notice: "limited",
			draft: { parent: null, body: "A comment that was not posted, back in its box." },
		}),
	waitingForReview: () => framed({ notice: "held", comments: OWN }),
	deleting: () =>
		framed(
			{ comments: OWN },
			<button data-story-press="" commandfor="delete-own-2" command="show-modal">
				Delete
			</button>,
		),
	paragraph: () =>
		framed({
			block: { anchor: "p-2v", text: "Nobody on the island had ever read as far as that word." },
			comments: COMMENTS.slice(0, 1),
		}),
	pageOfItsOwn: () => renderPage(StoryCommentsView, thread({ part: "page" })),
} satisfies Stories;
