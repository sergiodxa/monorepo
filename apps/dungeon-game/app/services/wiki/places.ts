/**
 * The wiki's page of every stratum: what its rule does on the first floors and on the last ones, by the
 * engine's own numbers, and everyone who lives there. The text of each page is written apart.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { InfoboxRow, Page } from "@sdxc/wiki";

import type { FoeSpecies } from "~/app/services/game/types";
import type { Language } from "~/app/services/play/language";

import { BOSS_OF, isBoss } from "~/app/services/game/foes/bosses";
import { isHomeless } from "~/app/services/game/foes/guardian";
import { SPECIES } from "~/app/services/game/types";
import { DEPTHS, RULES } from "~/app/services/game/world/balance";
import { harshnessOf } from "~/app/services/game/world/strata";
import { STRATA } from "~/app/services/game/world/types";
import { LANGUAGES } from "~/app/services/play/language";
import routes from "~/routes/web";

import { BOSS_FLOOR, slugOf, stratumOf } from "./enemies";
import { CATEGORIES, stratumCategory } from "./families";
import { PLACE_COLORS } from "./place-colors";
import { changingFloors } from "./styles";
import { linkTo, rounded, WORDS } from "./words";

/** A stratum with a place of its own among floors 1 to 75. */
export type PlaceId = (typeof STRATA)[number];

/** The floors the rule is told for: the first, the end of the first stratum, and the last. */
const TOLD_FLOORS = [1, DEPTHS.stratum, DEPTHS.last];

/** Gives the written text of a stratum's page, in Markdown. */
export type PlaceTextOf = (place: PlaceId, language: Language) => string;

/** The address of a stratum's page, the same in every language. */
export function placeSlugOf(place: PlaceId): string {
	return `places/${place}`;
}

/** Everyone who lives in a stratum, its boss last. */
export function dwellersOf(place: PlaceId): FoeSpecies[] {
	return SPECIES.filter((species) => stratumOf(species) === place && !isHomeless(species)).sort(
		(one, other) => Number(isBoss(one)) - Number(isBoss(other)),
	);
}

/** What the rule of a stratum takes on a floor, as its page prints it. */
function ruleOn(place: PlaceId, floor: number): string | number {
	let harshness = harshnessOf(floor);
	if (place === "forest") return rounded(RULES.poison.drain * harshness);
	let most = {
		caves: RULES.dark,
		ruins: RULES.water.slow,
		forge: RULES.heat,
		frozen: RULES.cold,
	}[place];
	return `${rounded(most * harshness * 100)}%`;
}

/**
 * The page of a stratum, with the floors of it that change, its rule in numbers and its enemies in cards and side by side. It also answers to the name
 * its enemies are grouped by, which is the same in every language.
 */
export function placePage(place: PlaceId, language: Language, text: string): Page {
	let words = WORDS[language];
	let { places } = words.wiki;
	let title = words.game.story.strata[place].name;
	let group = stratumCategory(place);
	let dwellers = dwellersOf(place);
	let pages = JSON.stringify(dwellers.map(slugOf));
	let table = `<page-list category="${group}" columns={["role", "life", "protection", "power"]} />`;
	let rule: InfoboxRow[] = TOLD_FLOORS.map((floor) => ({
		id: `rule-${floor}`,
		label: `${places.onFloor} ${floor}`,
		value: ruleOn(place, floor),
		highlight: true,
	}));
	return {
		slug: placeSlugOf(place),
		language,
		title,
		body: `${text}\n\n${changingFloors(place, words)}## ${places.enemies}\n\n<cards pages={${pages}} />\n\n${table}\n`,
		categories: [CATEGORIES.places],
		aliases: title === group ? [] : [group],
		color: PLACE_COLORS[place],
		group,
		icon: routes.enemyPicture.href({ species: dwellers[0]!, posture: "rest" }),
		spoiler: false,
		infobox: {
			groups: [
				{
					rows: [
						{ id: "boss", label: places.boss, value: linkTo(words, BOSS_OF[place]) },
						{ id: "floors", label: places.floors, value: DEPTHS.stratum },
						{ id: "boss-floor", label: places.bossFloor, value: BOSS_FLOOR },
					],
				},
				{ title: places.rules[place], rows: rule },
			],
		},
	};
}

/** The page of every stratum in every language of the game. */
export function placePages(textOf: PlaceTextOf): Page[] {
	return LANGUAGES.flatMap((language) =>
		STRATA.map((place) => placePage(place, language, textOf(place, language))),
	);
}
