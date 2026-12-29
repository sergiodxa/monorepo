/**
 * The foes a blow has just thrown, which hurt whoever they are thrown against. Each one flies for a moment and
 * reaches every other foe once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DamageType } from "../damage";
import type { Game } from "../engine";
import type { Foe } from "../types";

import { directionTo } from "../combat";
import { isBeaten, isUnseen } from "../foes/state";
import { hurt } from "../strikes";

/** A foe that is being thrown. */
export interface Thrown {
	foe: Foe;
	left: number;
	damage: DamageType | undefined;
	power: number;
	/** How close another one has to be, in pixels. */
	radius: number;
	struck: Set<number>;
}

/** Notes that a blow threw a foe, for whoever is in its way. */
export function fling(
	game: Game,
	foe: Foe,
	{ damage, power, radius, time }: Pick<Thrown, "damage" | "power" | "radius"> & { time: number },
): void {
	if (isBeaten(foe)) return;
	game.thrown.push({ foe, left: time, damage, power, radius, struck: new Set([foe.id]) });
}

/** Has every foe that is being thrown hurt the ones it meets. */
export function stepThrown(game: Game, seconds: number): void {
	if (game.thrown.length === 0) return;
	for (let thrown of game.thrown) {
		thrown.left -= seconds;
		let { damage, foe: from, power, radius, struck } = thrown;
		for (let foe of game.room.foes.slice()) {
			if (struck.has(foe.id) || isBeaten(foe) || isUnseen(foe) || foe.isDummy === true) continue;
			if (Math.hypot(foe.x - from.x, foe.y - from.y) > radius) continue;
			struck.add(foe.id);
			let hit = { power, direction: directionTo(from, foe) };
			hurt(game, foe, damage === undefined ? hit : { ...hit, damage }, 0);
			game.emit("slammed", foe);
		}
	}
	game.thrown = game.thrown.filter(({ left }) => left > 0);
}
