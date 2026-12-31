/**
 * The footer of a book's pages: with every page linked, and for a book with no free chapter and no
 * upgrade.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_BOOK, STORY_COPY, STORY_LINKS, STORY_YEAR, StoryDocument } from "~/app/test/stories";
import BookFooter from "~/resources/views/site/footer";

/** The facts every footer names. */
const FOOTER = {
	landing: STORY_LINKS.landing,
	title: STORY_COPY.shortTitle,
	tagline: STORY_BOOK.description,
	year: STORY_YEAR,
};

export default {
	everyPage: () => (
		<StoryDocument>
			<BookFooter {...FOOTER} sample={STORY_LINKS.sample} upgrade={STORY_LINKS.upgrade} />
		</StoryDocument>
	),
	landingOnly: () => (
		<StoryDocument>
			<BookFooter {...FOOTER} />
		</StoryDocument>
	),
} satisfies Stories;
