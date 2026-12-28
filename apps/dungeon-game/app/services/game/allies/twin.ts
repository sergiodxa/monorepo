/**
 * Gives the double the weapon the character holds: how far it reaches, how fast it strikes and what damage it
 * does. A slow weapon hits harder, so every one is worth about the same over a fight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Gear, Hand } from "../types";
import type { Fighting } from "../weapons/moves";

import { WEAPONS } from "../balance";
import { WEAPON_DAMAGE } from "../damage";
import { guardOf, twoHanderOf, weaponIn } from "../gear";
import { isShooting } from "../weapons/moves";

import type { AllyData } from "./ally";
import type { AllyKind } from "./kinds/index";

import { TWIN } from "./balance";
import { ALLIES } from "./kinds/index";

/** The numbers with each weapon, made the first time somebody fights with it. */
const ARMED = new Map<string, AllyData>();

/** The hand a double strikes with: the right one, unless only the left has a weapon. */
export function handOfTwin(gear: Gear): Hand {
	return weaponIn(gear, "right") === null && weaponIn(gear, "left") !== null ? "left" : "right";
}

/** What a double strikes with. */
export function weaponOfTwin(gear: Gear): Fighting {
	return twoHanderOf(gear)?.weapon ?? weaponIn(gear, handOfTwin(gear))?.weapon ?? "fists";
}

/** The numbers of a double with a weapon, and with a shield beside it. */
function armedWith(weapon: Fighting, isCovered: boolean): AllyData {
	let plain = ALLIES.double;
	let damage = WEAPON_DAMAGE[weapon];
	let guards = isCovered ? { ...plain.guards, front: TWIN.covered } : plain.guards;
	if (isShooting(weapon)) return { ...plain, ...TWIN.bow, damage, guards };
	let { arc, reach, time } = weapon === "fists" ? TWIN.fists : WEAPONS[weapon].chain[0]!;
	let windup = TWIN.windup.least + time * TWIN.windup.each;
	let rest = TWIN.rest.least + time * TWIN.rest.each;
	let share = (windup + plain.strike + rest) / TWIN.cycle;
	return { ...plain, damage, guards, reach, arc: Math.max(TWIN.arc, arc), windup, rest, share };
}

/** The numbers an ally fights with now: its own, or those of the character's weapon for their double. */
export function numbersFor(gear: Gear, kind: AllyKind): AllyData {
	let own: AllyData = ALLIES[kind];
	if (own.isTwin !== true) return own;
	let weapon = weaponOfTwin(gear);
	let isCovered = guardOf(gear).condition > 0;
	let key = `${weapon}/${isCovered}`;
	let known = ARMED.get(key) ?? armedWith(weapon, isCovered);
	ARMED.set(key, known);
	return known;
}
