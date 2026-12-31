/**
 * Stories of the cover on a story's page: a picture, the plain one with a long title, and one
 * with no chapter to start reading.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { RemixNode } from "remix/component";

import { STORY_ASSETS } from "~/app/test/stories";
import { COVER, PARTS, STORY } from "~/app/test/story-fiction";
import { StoryShell } from "~/resources/views/stories/parts";
import { Cover } from "~/resources/views/stories/story/cover";

/** The cover in the page's first column. */
function onPage(cover: RemixNode): RemixNode {
	return (
		<StoryShell assets={STORY_ASSETS} title={STORY.title} description={STORY.title}>
			<main class="story-page">{cover}</main>
		</StoryShell>
	);
}

/** The chapter the button opens. */
const FIRST = PARTS[0]!.chapters[0]!;

export default {
	picture: () => onPage(<Cover story={STORY} cover={COVER} first={FIRST} />),
	plain: () =>
		onPage(
			<Cover
				story={{
					...STORY,
					title: "An Incomplete Inventory of Things the Tide Has Brought Back to Cape Merrow",
				}}
				cover={null}
				first={FIRST}
			/>,
		),
	nothingToRead: () => onPage(<Cover story={STORY} cover={COVER} first={undefined} />),
} satisfies Stories;
