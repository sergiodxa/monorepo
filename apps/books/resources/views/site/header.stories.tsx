/**
 * The masthead of a book's pages: with every section, without the free chapter, and with the menu
 * a phone keeps the sections in open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_COPY, STORY_LINKS, StoryDocument } from "~/app/test/stories";
import BookHeader from "~/resources/views/site/header";

/** The book every masthead names. */
const HEADER = { landing: STORY_LINKS.landing, title: STORY_COPY.shortTitle };

export default {
	everySection: () => (
		<StoryDocument>
			<BookHeader {...HEADER} sample />
		</StoryDocument>
	),
	withoutSample: () => (
		<StoryDocument>
			<BookHeader {...HEADER} sample={false} />
		</StoryDocument>
	),
	menuOpen: () => (
		<StoryDocument>
			<div data-story-press="[aria-label='Open the section menu']">
				<BookHeader {...HEADER} sample />
			</div>
		</StoryDocument>
	),
} satisfies Stories;
