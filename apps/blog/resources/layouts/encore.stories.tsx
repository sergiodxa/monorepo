/**
 * The header, the ground and the footer around every page of Encore, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { EncoreLocale } from "~/config/encore";

import { STORY_ASSETS } from "~/app/test/stories";
import { EncoreLayout } from "~/resources/layouts/encore";

/** An empty page of Encore. */
function page(locale: EncoreLocale) {
	return (
		<EncoreLayout
			assets={STORY_ASSETS}
			title="Encore"
			description="A page of Encore"
			path="/encore"
			locale={locale}
		>
			<main />
		</EncoreLayout>
	);
}

export default {
	english: () => page("en"),
	spanish: () => page("es-AR"),
	japanese: () => page("ja"),
} satisfies Stories;
