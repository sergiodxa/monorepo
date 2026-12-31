/**
 * Stories of a comment's heart: nobody's, one, the reader's own among many, and a count in the
 * thousands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { RemixNode } from "remix/component";

import { STORY_ASSETS } from "~/app/test/stories";
import { CommentLike } from "~/resources/components/stories/comment-like";
import { StoryShell } from "~/resources/views/stories/parts";

/** The heart on a comment's heading line. */
function heart(count: number, liked: boolean): RemixNode {
	return (
		<StoryShell assets={STORY_ASSETS} title="Like" description="Like">
			<main class="comment-page">
				<div class="comment">
					<article>
						<header>
							<div class="comment-byline">
								<strong>Nadia</strong>
							</div>
							<CommentLike comment="c1" action="/like" count={count} liked={liked} personal />
						</header>
					</article>
				</div>
			</main>
		</StoryShell>
	);
}

export default {
	none: () => heart(0, false),
	one: () => heart(1, false),
	liked: () => heart(13, true),
	thousands: () => heart(12_480, false),
} satisfies Stories;
