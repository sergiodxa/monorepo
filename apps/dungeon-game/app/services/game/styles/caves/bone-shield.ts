/**
 * The bones a skeleton mage sends around another foe: who has them, and the one blow they stop. They fall to the
 * floor with the mage they belong to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hit } from "../../combat";
import type { Game } from "../../engine";
import type { Foe } from "../../types";

import { companyOf } from "../../foes/state";

/** The mage whose bones each foe has around it. */
const AROUND = new WeakMap<Foe, Foe>();

/** Whether a foe has bones around it whose mage still stands. */
export function hasBones(game: Game, foe: Foe): boolean {
	let mage = AROUND.get(foe);
	return mage !== undefined && game.room.foes.includes(mage);
}

/** The nearest of the company of a mage without bones around it, or null; they do nothing for another mage. */
export function unguarded(game: Game, mage: Foe): Foe | null {
	let bare = companyOf(game, mage).filter(
		(foe) => foe.species !== mage.species && !hasBones(game, foe),
	);
	let farFrom = ({ x, y }: Foe) => Math.hypot(x - mage.x, y - mage.y);
	return bare.sort((one, other) => farFrom(one) - farFrom(other))[0] ?? null;
}

/** Sends the bones of a mage around a foe. */
export function sendBones(foe: Foe, mage: Foe): void {
	AROUND.set(foe, mage);
}

/** What a blow does to a foe that may have bones around it: they stop it, and break. */
export function guardWithBones(game: Game, foe: Foe, hit: Hit): Hit | null {
	if (!hasBones(game, foe)) return hit;
	AROUND.delete(foe);
	game.emit("shattered", foe);
	return null;
}
