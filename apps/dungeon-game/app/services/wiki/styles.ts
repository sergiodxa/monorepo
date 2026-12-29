/**
 * The pages of the styles of floors, one for each three floors that look and fight another way. A style has its
 * page from the moment it has monsters; until then its floors are told on the page of their stratum.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { InfoboxRow, Page } from "@sdxc/wiki";

import type { FoeSpecies } from "~/app/services/game/types";
import type { NewStyleId, StratumId } from "~/app/services/game/world/types";
import type { Language } from "~/app/services/play/language";

import { STYLES } from "~/app/services/game/styles/index";
import { MONSTERS } from "~/app/services/game/styles/monsters";
import { STYLE_SPECIES } from "~/app/services/game/styles/species";
import { DEPTHS } from "~/app/services/game/world/balance";
import { stratumOfStyle } from "~/app/services/game/world/strata";
import { LAIR_STYLE, NEW_STYLES, STYLES_OF } from "~/app/services/game/world/types";
import { LANGUAGES } from "~/app/services/play/language";
import routes from "~/routes/web";

import type { Words } from "./words";

import { CATEGORIES, stratumCategory } from "./families";
import { ABYSS_COLOR, PLACE_COLORS } from "./place-colors";
import { capitalized, WORDS } from "./words";

/** The styles that are finished, stratum by stratum from their first floors to their last. */
export const FINISHED: ReadonlyArray<NewStyleId> = NEW_STYLES.filter(
	(id) => STYLES[id].parties.length > 0,
);

/** The address of the page of a style, the same in every language. */
export function styleSlugOf(id: NewStyleId): string {
	return `places/${id}`;
}

/** The style a monster came with, or null for one that lives in the whole stratum. */
export function homeOf(species: FoeSpecies): NewStyleId | null {
	return FINISHED.find((id) => nativesOf(id).includes(species)) ?? null;
}

/** The monsters that came with a style. */
export function nativesOf(id: NewStyleId): FoeSpecies[] {
	let met = new Set<FoeSpecies>(STYLES[id].parties.flatMap(({ species }) => species));
	return STYLE_SPECIES.filter((one) => met.has(one) && one in MONSTERS);
}

/** The stratum a style is in; null for the lair of the dragons, which is only in the Abyss. */
function stratumWith(id: NewStyleId): StratumId | null {
	return id === LAIR_STYLE ? null : stratumOfStyle(id);
}

/** The floors of its stratum a style is on, as a page writes them; the lair takes any three of the Abyss. */
function floorsOf(id: NewStyleId): string {
	if (id === LAIR_STYLE) return `${DEPTHS.last + 1}+`;
	let place = STYLES_OF[stratumOfStyle(id)].findIndex((one) => one === id);
	let from = place * DEPTHS.style;
	return `${from + 1}–${from + DEPTHS.style}`;
}

/** A link to the page of a style. */
export function styleLink({ game }: Words, id: NewStyleId): string {
	return `[[${game.styles[id].name}]]`;
}

/** The part of a stratum's page about the floors that change, or nothing while none of them does. */
export function changingFloors(stratum: StratumId, words: Words): string {
	let { places } = words.wiki;
	let changed = FINISHED.filter((id) => stratumWith(id) === stratum);
	if (changed.length === 0) return "";
	let lines = changed.map((id) => `- ${places.floors} ${floorsOf(id)}: ${styleLink(words, id)}`);
	return `## ${places.changing}\n\n${lines.join("\n")}\n\n`;
}

/** The page of a style, with what is only there and who lives there. */
export function stylePage(id: NewStyleId, language: Language, text: string): Page {
	let words = WORDS[language];
	let { places } = words.wiki;
	let stratum = stratumWith(id);
	let { name, wound } = words.game.styles[id];
	let natives = nativesOf(id);
	let cards = JSON.stringify(natives.map((species) => `enemies/${species}`));
	let rows: InfoboxRow[] = [
		{
			id: "stratum",
			label: words.wiki.rows.stratum,
			value: `[[${words.game.story.strata[stratum ?? "abyss"].name}]]`,
		},
		{ id: "floors", label: places.floorsWithin, value: floorsOf(id) },
		{ id: "danger", label: places.danger, value: capitalized(wound) },
	];
	return {
		slug: styleSlugOf(id),
		language,
		title: name,
		body: `${text}\n\n## ${places.enemies}\n\n<cards pages={${cards}} />\n`,
		categories: [CATEGORIES.places],
		aliases: [],
		color: stratum === null ? ABYSS_COLOR : PLACE_COLORS[stratum],
		group: stratum === null ? CATEGORIES.places : stratumCategory(stratum),
		icon: routes.enemyPicture.href({ species: natives[0]!, posture: "rest" }),
		spoiler: stratum === null,
		infobox: { groups: [{ rows }] },
	};
}

/** The page of every finished style in every language of the game. */
export function stylePages(textOf: (id: NewStyleId, language: Language) => string): Page[] {
	return LANGUAGES.flatMap((language) =>
		FINISHED.map((id) => stylePage(id, language, textOf(id, language))),
	);
}
