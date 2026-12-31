/**
 * The free chapter's band, with its form as it opens beside the chapter's first page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_COPY, STORY_LINKS, StoryBand } from "~/app/test/stories";
import Sample from "~/resources/views/book/landing/sample";

export default {
	usual: () => (
		<StoryBand>
			<Sample copy={STORY_COPY.sample} action={STORY_LINKS.sample} />
		</StoryBand>
	),
} satisfies Stories;
