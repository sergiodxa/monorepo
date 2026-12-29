/**
 * What makes a foe with a name harder to beat than the rest of its species, shared by everyone who earned
 * one so they are all as readable: they stand in sight and take a known number of wounds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe } from "../types";

import { mindOf } from "../foes/mind";
import { SPECIES } from "../foes/species";

import type { RankPower } from "./balance";

/** Gives a foe that has just been made the power of its name, which never leaves it with less life than its species has. */
export function empower(foe: Foe, { life: lives, might, protection }: RankPower): Foe {
	let { keeps, life: own } = SPECIES[foe.species];
	let life = Math.max(own, keeps === undefined ? lives.near : lives.far);
	foe.life = life;
	foe.might *= might;
	foe.armor.protection *= protection;
	Object.assign(mindOf(foe), { life, whole: life, hidden: false });
	mindOf(foe).protection = foe.armor.protection;
	return foe;
}
