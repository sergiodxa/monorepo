/**
 * The game's wiki, at `/wiki`: its name, its languages, where its pages come from and how it looks. The pages
 * load with the first one a reader opens, so the game's own page never carries them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { fromPages, Wiki } from "@sdxc/wiki";
import { en, es } from "@sdxc/wiki/localization";
import { bestiary } from "@sdxc/wiki/theme/bestiary";

import { STRATA } from "~/app/services/game/world/types";
import { WIKI_BASE, WIKI_NAME } from "~/config/constants";
import { renderWiki } from "~/resources/layouts/wiki-document";
import routes from "~/routes/web";

/** The wiki the router maps. */
export const wiki = new Wiki({
	name: WIKI_NAME,
	base: WIKI_BASE,
	language: en,
	translations: [es],
	source: fromPages(async () => (await import("~/app/services/wiki/pages")).wikiPages(), {
		language: en.code,
	}),
	menu: STRATA.map((place) => `places/${place}`),
	version: typeof __BUILD_ID__ === "undefined" ? undefined : __BUILD_ID__,
	theme: bestiary({ accent: "#e9b44c", logo: routes.wikiLogo.href(), pixelated: true }),
	render: renderWiki,
});
