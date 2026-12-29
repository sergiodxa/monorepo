/**
 * What a few species do instead of falling the first time: split into small ones, or turn to ashes that rise again
 * unless somebody strikes them. Neither counts as beaten until it falls for good.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DamageType } from "../damage";
import type { Game } from "../engine";
import type { Foe, FoeSpecies } from "../types";

import { directionTo, facingOf } from "../combat";
import { isBlocked } from "../movement";

import type { Falls } from "./species";

import { createFoe } from "./create";
import { mindOf } from "./mind";
import { fullLifeOf, statsOf } from "./state";

/** What a foe that lies in its ashes is doing. */
export const ASHES = "ashes";

/** What each small one keeps of the power, the life and the protection of the one it came from, and how far apart they land. */
const SMALL = { might: 0.6, life: 0.5, protection: 0.5, apart: 14, rest: 0.8 } as const;

/** The life ashes have: any hit scatters them. */
const EMBER = 0.01;

/**
 * How a foe outlives its first fall, or null once it has, for a small one and for most species. One that serves a
 * king falls whole, since another comes in its place and each half would leave a crystal every time.
 */
export function fallsOf(foe: Foe): Falls | null {
	if (foe.isSmall === true || mindOf(foe).hasFallen) return null;
	let falls = foe.falls ?? statsOf(foe.species).falls ?? null;
	return falls?.kind === "split" && foe.serves === true ? null : falls;
}

/** Leaves a foe in its ashes for some seconds, where any hit ends it. */
export function turnToAshes(game: Game, foe: Foe, after: number): void {
	let mind = mindOf(foe);
	mind.hasFallen = true;
	mind.marks = [];
	mind.rite = null;
	Object.assign(foe, { life: EMBER, burning: 0, poisoned: 0, slowed: 0, soaked: 0 });
	foe.armor.condition = 0;
	foe.action = { kind: "act", time: 0, length: after, move: ASHES, aim: { x: 0, y: 0 } };
	game.emit("hid", foe);
}

/** Whether a foe lies in its ashes. */
export function isAshes({ action }: Foe): boolean {
	return action.kind === "act" && action.move === ASHES;
}

/** Gets a foe out of its ashes, whole again. */
export function riseAgain(game: Game, foe: Foe): void {
	foe.life = fullLifeOf(foe);
	foe.armor.condition = 1;
	foe.stamina = 100;
	foe.action = { kind: "hunt", time: 0 };
	game.emit("emerged", foe);
}

/**
 * Puts the small ones a foe splits into around where it stands, of its own species and close to it unless it
 * says otherwise.
 */
export function split(
	game: Game,
	foe: Foe,
	into: number,
	{ apart = SMALL.apart, species = foe.species }: { apart?: number; species?: FoeSpecies } = {},
): void {
	let { room } = game;
	let id = Math.max(foe.id, ...room.foes.map((other) => other.id));
	for (let index = 0; index < into; index++) {
		let angle = (index / into) * Math.PI * 2;
		let at = { x: foe.x + Math.cos(angle) * apart, y: foe.y + Math.sin(angle) * apart };
		let place = isBlocked(game, at) ? { x: foe.x, y: foe.y } : at;
		let small = createFoe(id + index + 1, species, place, {
			floor: Math.max(1, game.floor),
			rare: foe.rare,
		});
		small.isSmall = true;
		small.isSpawned = true;
		small.might *= SMALL.might;
		small.life *= SMALL.life;
		small.armor.protection *= SMALL.protection;
		let mind = mindOf(small);
		Object.assign(mind, { hidden: false, whole: small.life, life: small.life });
		mind.protection = small.armor.protection;
		if (foe.isMission === true) small.isMission = true;
		small.facing = facingOf(directionTo(small, game.hero));
		small.action = { kind: "rest", time: 0, length: SMALL.rest + index * 0.3 };
		room.foes.push(small);
	}
	game.emit("emerged", foe);
}

/** Has what is left of one that split grow back to the size of its species, ready to split again. */
export function growBack(game: Game, foe: Foe): void {
	if (foe.isSmall !== true) return;
	let mind = mindOf(foe);
	delete foe.isSmall;
	foe.might /= SMALL.might;
	foe.life = mind.whole / SMALL.life;
	foe.armor.protection = mind.protection / SMALL.protection;
	foe.armor.condition = 1;
	Object.assign(mind, { whole: foe.life, life: foe.life, protection: foe.armor.protection });
	game.emit("emerged", foe);
}

/**
 * Has a foe that ran out of life do what its species does instead of falling.
 * @returns whether it is still in the fight as itself, in its ashes.
 */
export function outlive(game: Game, foe: Foe, damage: DamageType | null): boolean {
	let falls = fallsOf(foe);
	if (falls === null) return false;
	if (falls.kind === "rise") {
		turnToAshes(game, foe, falls.after);
		return true;
	}
	let isRoomy = game.room.foes.length < (falls.crowd ?? Infinity);
	if (damage !== falls.unless && isRoomy) split(game, foe, falls.into);
	return false;
}
