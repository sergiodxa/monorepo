/**
 * The families the bestiary keeps together wherever they live: the dragons and the elementals. Each has its
 * own order, so a player finds a color or an element in the same place among the small and the great.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FoeSpecies } from "../types";

import { BOSS_OF } from "../foes/bosses";
import { NAMED_DRAGONS } from "../foes/named-dragons";
import { LORDS } from "../lords/kinds";
import { lordOf } from "../lords/lords";
import { DRAGON_COLORS } from "../styles/dragons/colors";

/** The families, in the order they are listed. */
export const KINDRED = ["dragons", "elementals"] as const;

/** One of the families. */
export type KindredId = (typeof KINDRED)[number];

/**
 * Who is in a family, in order. Dragons go from the young to the grown by color, then the ones with a name
 * and Fafnir last; the elementals go in the order of their lords, who come after them.
 */
export function kindredOf(id: KindredId): FoeSpecies[] {
	if (id === "elementals") return [...LORDS.map((lord) => lordOf(lord)!.servant), ...LORDS];
	return [
		...DRAGON_COLORS.map((color) => `${color}-whelp` as const),
		...DRAGON_COLORS.map((color) => `${color}-dragon` as const),
		...NAMED_DRAGONS,
		BOSS_OF.abyss,
	];
}

/** The family of a kind, or null for one listed by its place. */
export function kindredWith(species: FoeSpecies): KindredId | null {
	return KINDRED.find((id) => kindredOf(id).includes(species)) ?? null;
}
