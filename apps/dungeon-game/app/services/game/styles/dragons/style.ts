/**
 * The groups that wait in the lair of the dragons and the vents it opens in its rooms. A lair is of one color: only the
 * dragons and the whelps of that color live in it, with the beasts that go anywhere there is one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Party } from "../../world/types";

import { defineStyle } from "../style";

import type { DragonColor } from "./colors";
import type { Vents } from "./vents";

import { DRAGON_COLORS } from "./colors";
import { layVents, VENTS } from "./vents";

/** The groups of the lairs of a color. */
function broodOf(color: DragonColor): Party[] {
	let [dragon, whelp] = [`${color}-dragon`, `${color}-whelp`] as const;
	return [
		{ from: 1, species: [whelp], dragons: color },
		{ from: 1, species: [whelp, whelp], dragons: color },
		{ from: 1, species: [dragon], dragons: color },
		{ from: 2, species: [dragon, whelp], dragons: color },
		{ from: 3, species: ["wyvern", whelp, whelp], dragons: color },
	];
}

/** The style, as the generator of the floors reads it. */
export const DRAGONS = defineStyle<Vents>({
	id: "dragons",
	parties: [
		{ from: 1, species: ["wyvern"] },
		{ from: 1, species: ["manticore"] },
		{ from: 1, species: ["chimera"] },
		{ from: 1, species: ["sphinx"] },
		{ from: 2, species: ["wyvern", "manticore"] },
		...DRAGON_COLORS.flatMap(broodOf),
	],
	numbers: VENTS,
	lay: layVents,
});
