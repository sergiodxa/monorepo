/**
 * The table of contents: as it opens, and with entries unfolded to show what they cover.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_COPY, StoryBand } from "~/app/test/stories";
import Contents from "~/resources/views/book/landing/contents";

export default {
	usual: () => (
		<StoryBand>
			<Contents copy={STORY_COPY.contents} />
		</StoryBand>
	),
	entryOpen: () => (
		<StoryBand>
			<div data-story-press="summary">
				<Contents copy={STORY_COPY.contents} />
			</div>
		</StoryBand>
	),
} satisfies Stories;
