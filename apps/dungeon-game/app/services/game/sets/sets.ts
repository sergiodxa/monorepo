/**
 * The sets on the character: which one is complete and what is missing of each. A set works only with every one of
 * its pieces worn at once, and nothing stands in for any of them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Gear, Slot, UniqueId } from "../types";

import type { SetId, SetPart } from "./kinds";

import { partsOf, pieceIn, piecesOf, setOf } from "./kinds";

/** The slot each place of a set is worn in. */
const SLOT_OF: Readonly<Record<SetPart, Slot>> = {
	head: "head",
	body: "body",
	feet: "feet",
	jewel: "accessory",
};

/** Whether a place of a set is filled by its own piece. */
function isWorn(gear: Gear, set: SetId, part: SetPart): boolean {
	return gear[SLOT_OF[part]]?.unique === pieceIn(set, part);
}

/** The set the character wears whole, or null. Every set has something for the head, so there is one at most. */
export function completeSet(gear: Gear): SetId | null {
	let set = setOf(gear.head?.unique);
	return set !== null && partsOf(set).every((part) => isWorn(gear, set, part)) ? set : null;
}

/** The pieces of a set the character has on. */
export function wornOf(gear: Gear, set: SetId): UniqueId[] {
	return partsOf(set)
		.filter((part) => isWorn(gear, set, part))
		.map((part) => pieceIn(set, part));
}

/** The pieces of a set that are not among some, from the head down. */
export function missingOf(set: SetId, had: ReadonlySet<UniqueId>): UniqueId[] {
	return piecesOf(set).filter((piece) => !had.has(piece));
}
