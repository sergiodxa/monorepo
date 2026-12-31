/**
 * The band of each app in the showcase, with its picture of the app at work, on the side it takes
 * down the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { PageLocale } from "~/app/services/page-locale";

import { appsFor } from "~/app/services/apps-page";
import { showcaseBand } from "~/app/test/story-bands";
import { AppBand } from "~/resources/views/apps/app-band";

/** The band of the app called `id`, where the showcase puts it. */
function band(id: string, locale: PageLocale = "en") {
	let page = appsFor(locale);
	let index = page.apps.findIndex((app) => app.id === id);
	let app = page.apps[index];
	return app ? showcaseBand(<AppBand app={app} page={page} index={index} />, locale) : null;
}

export default {
	wakaba: () => band("wakaba"),
	encore: () => band("encore"),
	malfoid: () => band("malfoid"),
	malfoidPuzzle: () => band("malfoid-puzzle"),
	uptime: () => band("uptime"),
	reader: () => band("reader"),
	spanish: () => band("wakaba", "es-AR"),
} satisfies Stories;
