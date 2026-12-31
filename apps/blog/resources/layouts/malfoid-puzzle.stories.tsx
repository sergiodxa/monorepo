/**
 * The header, the ground and the footer around every page of Malfoid Puzzle, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { BandLocale } from "~/app/test/story-bands";

import { STORY_ASSETS } from "~/app/test/stories";
import { PUZZLE_COPY } from "~/resources/content/malfoid/puzzle";
import { MalfoidPuzzleLayout } from "~/resources/layouts/malfoid-puzzle";

/** An empty page of Malfoid Puzzle. */
function page(locale: BandLocale) {
	return (
		<MalfoidPuzzleLayout
			assets={STORY_ASSETS}
			title="Malfoid Puzzle"
			description="A page of Malfoid Puzzle"
			path="/malfoid/puzzle"
			copy={PUZZLE_COPY[locale]}
		>
			<main />
		</MalfoidPuzzleLayout>
	);
}

export default {
	english: () => page("en"),
	spanish: () => page("es-AR"),
} satisfies Stories;
