/**
 * Stories of a story's table of contents: two parts with kudos on some chapters, and chapters
 * that belong to no part.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { RemixNode } from "remix/component";

import { STORY_ASSETS } from "~/app/test/stories";
import { PARTS, STORY, STORY_PAGE } from "~/app/test/story-fiction";
import { StoryShell } from "~/resources/views/stories/parts";
import { Chapters } from "~/resources/views/stories/story/chapters";

/** The list in the page's second column. */
function onPage(chapters: RemixNode): RemixNode {
	return (
		<StoryShell assets={STORY_ASSETS} title={STORY.title} description={STORY.title}>
			<main class="story-page">
				<div>{chapters}</div>
			</main>
		</StoryShell>
	);
}

export default {
	parts: () => onPage(<Chapters story={STORY} parts={PARTS} kudos={STORY_PAGE.kudos} />),
	withoutParts: () =>
		onPage(
			<Chapters
				story={STORY}
				parts={[{ part: null, chapters: PARTS[0]!.chapters }]}
				kudos={new Map<string, number>()}
			/>,
		),
} satisfies Stories;
