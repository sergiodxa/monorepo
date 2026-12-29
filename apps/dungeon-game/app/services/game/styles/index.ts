/**
 * Every style that came after the five strata, for the generator of the floors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { NewStyleId, Stratum, StyleId } from "../world/types";

import type { Style } from "./style";

import { AERIE } from "./aerie/style";
import { BRONZE } from "./bronze/style";
import { BURROW } from "./burrow/style";
import { CASTLE } from "./castle/style";
import { CATACOMBS } from "./catacombs/style";
import { CRYPT } from "./crypt/style";
import { DRAGONS } from "./dragons/style";
import { FORTRESS } from "./fortress/style";
import { GARDEN } from "./garden/style";
import { GATE } from "./gate/style";
import { LABYRINTH } from "./labyrinth/style";
import { LAIR } from "./lair/style";
import { LOOM } from "./loom/style";
import { MARSH } from "./marsh/style";
import { MINE } from "./mine/style";
import { MOUNTAIN } from "./mountain/style";
import { REEF } from "./reef/style";
import { RIVERS } from "./rivers/style";
import { SERPENTS } from "./serpents/style";
import { SWAMP } from "./swamp/style";
import { TEMPLE } from "./temple/style";

/** The styles by name. */
export const STYLES: Readonly<Record<NewStyleId, Style>> = {
	mine: MINE,
	labyrinth: LABYRINTH,
	marsh: MARSH,
	loom: LOOM,
	temple: TEMPLE,
	reef: REEF,
	rivers: RIVERS,
	bronze: BRONZE,
	crypt: CRYPT,
	lair: LAIR,
	mountain: MOUNTAIN,
	castle: CASTLE,
	gate: GATE,
	fortress: FORTRESS,
	serpents: SERPENTS,
	swamp: SWAMP,
	aerie: AERIE,
	garden: GARDEN,
	catacombs: CATACOMBS,
	burrow: BURROW,
	dragons: DRAGONS,
};

/** What a style adds to its stratum, or null for the look a stratum always had. */
export function styleNamed(id: StyleId): Style | null {
	let known: Partial<Record<StyleId, Style>> = STYLES;
	return known[id] ?? null;
}

/**
 * The style a floor shows, by its stratum: null while it is dressed as its stratum always was, which goes for
 * the first of its three and for any still without monsters.
 */
export function wornBy({ style }: Pick<Stratum, "style">): NewStyleId | null {
	let named = styleNamed(style);
	return named === null || named.parties.length === 0 ? null : named.id;
}
