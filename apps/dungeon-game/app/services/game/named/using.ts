/**
 * The powers at work: those of the pieces with a name the character wears and holds. What needs to know only
 * what is in use reads it from here, the gods and the magic included, and the fight runs it in `named.ts`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Equipment, Gear } from "../types";

import { SLOTS } from "../types";

import type { NamedPower } from "./powers";

import { NAMED } from "./powers";

/** A piece with a name in use, with what it does. */
export interface InUse {
	piece: Equipment;
	power: NamedPower;
}

/** The pieces with a name in use, from the right hand to the ring or the amulet. */
export function inUse(gear: Gear): InUse[] {
	let used: InUse[] = [];
	for (let slot of SLOTS) {
		let piece = gear[slot];
		if (piece !== null && piece.unique !== null) used.push({ piece, power: NAMED[piece.unique] });
	}
	return used;
}

/** What the piece itself does, or nothing for one without a name. */
export function powerOfPiece(piece: Equipment | null | undefined): NamedPower {
	return piece?.unique === null || piece?.unique === undefined ? {} : NAMED[piece.unique];
}

/** One of the things a power may do, from the first piece in use that does it. */
export function powerWith<Key extends keyof NamedPower>(
	gear: Gear,
	key: Key,
): NonNullable<NamedPower[Key]> | null {
	return inUse(gear).find(({ power }) => power[key] !== undefined)?.power[key] ?? null;
}
