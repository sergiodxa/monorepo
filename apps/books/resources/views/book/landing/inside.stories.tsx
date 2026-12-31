/**
 * What the book holds: on its first code sample, and with a single one, so the tabs hold one entry.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_BOOK, STORY_COPY, StoryBand } from "~/app/test/stories";
import Inside from "~/resources/views/book/landing/inside";

export default {
	usual: () => (
		<StoryBand>
			<Inside copy={STORY_COPY.inside} pages={STORY_BOOK.pages} />
		</StoryBand>
	),
	oneSample: () => (
		<StoryBand>
			<Inside
				copy={{ ...STORY_COPY.inside, samples: STORY_COPY.inside.samples.slice(0, 1) }}
				pages={STORY_BOOK.pages}
			/>
		</StoryBand>
	),
} satisfies Stories;
