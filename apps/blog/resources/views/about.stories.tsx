/**
 * The about page in each of its languages, with the content the site publishes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { PageLocale } from "~/app/services/page-locale";

import { aboutPageFor } from "~/app/services/about-page";
import { renderPage, STORY_PICTURE } from "~/app/test/stories";
import { AboutView } from "~/resources/views/about";

/** The page in one language, with a portrait that needs no request. */
function about(locale: PageLocale) {
	let page = aboutPageFor(locale);
	return renderPage(AboutView, {
		page: { ...page, portrait: { ...page.portrait, src: STORY_PICTURE } },
	});
}

export default {
	english: () => about("en"),
	spanish: () => about("es-AR"),
} satisfies Stories;
