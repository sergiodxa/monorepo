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

import { BUILD } from "~/app/initializers/build";
import { STRATA } from "~/app/services/game/world/types";
import { ENEMIES, KINDRED_CATEGORIES, stratumCategory } from "~/app/services/wiki/families";
import { WIKI_BASE, WIKI_NAME } from "~/config/constants";
import { renderWiki } from "~/resources/layouts/wiki-document";
import routes from "~/routes/web";

/** The page that opens each part of the wiki, in the order a player asks for them. */
const MENU = [
	"combat/enemies",
	"weapons/choosing-a-weapon",
	"magic/casting-spells",
	"character/levels",
	"places/floors",
	"town/town",
	"town/people",
	"story/story",
	"guides/first-day",
	"guides/updates",
];

/** A picture that opens a point of a list is an icon beside its words, so it stands as tall as their line. */
const LIST_ICONS = `.wiki .wiki-content li > p:first-child > img:first-child {
	display: inline-block;
	inline-size: 2rem;
	margin-block: -0.25rem;
	margin-inline-end: 0.25rem;
	vertical-align: middle;
}`;

/** The wiki the router maps. */
export const wiki = new Wiki({
	name: WIKI_NAME,
	base: WIKI_BASE,
	language: en,
	translations: [es],
	source: fromPages(async () => (await import("~/app/services/wiki/pages")).wikiPages(), {
		language: en.code,
	}),
	menu: MENU,
	navBoxes: {
		[ENEMIES]: {
			groups: [...STRATA.map(stratumCategory), ...Object.values(KINDRED_CATEGORIES)],
		},
	},
	version: BUILD ?? undefined,
	theme: bestiary(
		{ accent: "#e9b44c", logo: routes.wikiLogo.href(), pixelated: true },
		{ "theme.css": LIST_ICONS },
	),
	render: renderWiki,
});
