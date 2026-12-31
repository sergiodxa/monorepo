/**
 * The header, the ground and the footer around every page of Malfoid, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { BandLocale } from "~/app/test/story-bands";

import { STORY_ASSETS } from "~/app/test/stories";
import { LANDING_COPY } from "~/resources/content/malfoid/landing";
import { MalfoidLayout } from "~/resources/layouts/malfoid";

/** An empty page of Malfoid. */
function page(locale: BandLocale) {
	return (
		<MalfoidLayout
			assets={STORY_ASSETS}
			title="Malfoid"
			description="A page of Malfoid"
			path="/malfoid"
			copy={LANDING_COPY[locale]}
		>
			<main />
		</MalfoidLayout>
	);
}

export default {
	english: () => page("en"),
	spanish: () => page("es-AR"),
} satisfies Stories;
