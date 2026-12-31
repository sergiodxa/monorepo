/**
 * The header, the ground and the footer around every page of Wakaba, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { BandLocale } from "~/app/test/story-bands";

import { STORY_ASSETS } from "~/app/test/stories";
import { WakabaLayout } from "~/resources/layouts/wakaba";
import { WAKABA_COPY } from "~/resources/views/wakaba/parts";

/** An empty page of Wakaba. */
function page(locale: BandLocale) {
	return (
		<WakabaLayout
			assets={STORY_ASSETS}
			title="Wakaba"
			description="A page of Wakaba"
			path="/wakaba"
			copy={WAKABA_COPY[locale]}
		>
			<main />
		</WakabaLayout>
	);
}

export default {
	english: () => page("en"),
	spanish: () => page("es-AR"),
} satisfies Stories;
