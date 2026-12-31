/**
 * The landing's first band: with the free chapter to read and a reader's quote, and for a book with
 * neither, where the buy button stands alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_BOOK, STORY_COPY, StoryBand } from "~/app/test/stories";
import Hero from "~/resources/views/book/landing/hero";

/** The hero of a book with no free chapter and no quote. */
const HERO = {
	copy: STORY_COPY.hero,
	Cover: STORY_COPY.Cover,
	pages: STORY_BOOK.pages,
	from: "$49",
	sample: false,
};

export default {
	usual: () => (
		<StoryBand>
			<Hero {...HERO} quote={STORY_COPY.quote} sample />
		</StoryBand>
	),
	buyOnly: () => (
		<StoryBand>
			<Hero {...HERO} />
		</StoryBand>
	),
} satisfies Stories;
