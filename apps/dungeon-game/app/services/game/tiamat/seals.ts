/**
 * The seals on the door of Tiamat: one for each dragon whose color she carries on a head, and the key Fafnir leaves. All
 * of them are read from the guards the character has already beaten, so they can never be lost nor sold.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { NamedDragon } from "../foes/named-dragons";
import type { FoeSpecies } from "../types";
import type { WorldProgress } from "../world/types";

import { BOSS_OF } from "../foes/bosses";
import { FIRST_GUARDED, guardOf } from "../foes/guards";
import { DEPTHS } from "../world/balance";

/** The dragon each seal waits for, from the left of the door to its right. */
export const SEALS = [
	"typhon",
	"leviathan",
	"lindorm",
	"nidhogg",
	"ladon",
] as const satisfies ReadonlyArray<NamedDragon>;

/** How many guards of the Abyss are looked at for the first of Fafnir, which one of the first always is. */
const LOOKED = 12;

/** The floor whose stairs Fafnir guards for the first time, where the door is, or null in a dungeon without one. */
export function lairFloor(seed: number, world: WorldProgress): number | null {
	for (let turn = 0; turn < LOOKED; turn++) {
		let floor = FIRST_GUARDED + turn * DEPTHS.stratum;
		if (guardOf(seed, floor, world) === BOSS_OF.abyss) return floor;
	}
	return null;
}

/** The guards of the Abyss the character has beaten at least once. */
function beaten(seed: number, world: WorldProgress): ReadonlySet<FoeSpecies> {
	let floors = world.bosses.filter(({ floor }) => floor >= FIRST_GUARDED);
	return new Set(floors.map(({ floor }) => guardOf(seed, floor, world)));
}

/** Whether the character has the key, which is also what lets them see the door. */
export function hasKey(seed: number, world: WorldProgress): boolean {
	return beaten(seed, world).has(BOSS_OF.abyss);
}

/**
 * How deep Tiamat fights: where the last of the dragons of her seals waits for the first time, since nobody meets her
 * before getting that far. It is always the same one in a playthrough.
 */
export function depthOf(seed: number, world: WorldProgress): number {
	let left = new Set<FoeSpecies>(SEALS);
	let floor = FIRST_GUARDED;
	for (; ; floor += DEPTHS.stratum) {
		left.delete(guardOf(seed, floor, world));
		if (left.size === 0) return floor;
	}
}

/** Whether each seal is lit, in the order of {@link SEALS}. */
export function sealsOf(seed: number, world: WorldProgress): boolean[] {
	let fallen = beaten(seed, world);
	return SEALS.map((dragon) => fallen.has(dragon));
}

/** How many seals are still dark. */
export function sealsLeft(seed: number, world: WorldProgress): number {
	return sealsOf(seed, world).filter((isLit) => !isLit).length;
}
