/**
 * How an ally that no foe notices moves around a fight: out of the dark right behind a foe, one blow, and
 * then on to a second foe, once its spell has learned to, or back into hiding.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe, Vector } from "../types";

import { directionTo, facingOf, FACINGS } from "../combat";
import { isAwake, isBeaten, isDodging, isUnseen } from "../foes/state";
import { isLeftToHero } from "../growth/missions";
import { isBlocked } from "../movement";
import { isBehind } from "../trophies";
import { isInSight } from "../world/geometry";

import type { StalkNumbers } from "./ally";
import type { Ally } from "./state";

import { hasEffect } from "./state";

/** The foes an ally that gives no number of its own goes for before it hides, at first and once it has learned to. */
const VISITS = { from: 1, to: 2 } as const;

/** The free spot nearest to a foe's back: right behind it, or else at one of its sides. */
function backOf(game: Game, foe: Foe, behind: number): Vector | null {
	let { x, y } = FACINGS[foe.facing];
	let ways = [
		{ x: -x, y: -y },
		{ x: -y, y: x },
		{ x: y, y: -x },
	];
	let spots = ways.map((way) => ({ x: foe.x + way.x * behind, y: foe.y + way.y * behind }));
	return spots.find((spot) => !isBlocked(game, spot) && isInSight(game.room, foe, spot)) ?? null;
}

/**
 * Brings an ally out behind a foe near enough, with its signal begun, which is the time that foe has to turn
 * around or get away. Answers whether it did.
 */
export function comeOut(game: Game, ally: Ally, foe: Foe): boolean {
	let { stalks } = ally.form;
	if (stalks === undefined || isDodging(foe)) return false;
	if (Math.hypot(foe.x - ally.x, foe.y - ally.y) > stalks.within) return false;
	let spot = backOf(game, foe, stalks.behind);
	if (spot === null) return false;
	Object.assign(ally, spot, { target: foe });
	let aim = directionTo(ally, foe);
	ally.facing = facingOf(aim);
	ally.action = { kind: "windup", time: 0, aim };
	game.emit("ally-appear", ally, { ally: ally.kind });
	game.emit("ally-ready", ally, { ally: ally.kind });
	return true;
}

/** Goes on from one foe to the next with a signal of its own. Answers whether there was one. */
export function goOn(game: Game, ally: Ally): boolean {
	let { stalks } = ally.form;
	let { from, to } = stalks?.visits ?? VISITS;
	let most = hasEffect(ally, "multiply") ? to : from;
	if (stalks === undefined || ally.leapt.length >= most) return false;
	let near = game.room.foes.filter(
		(foe) =>
			!ally.leapt.includes(foe) &&
			isAwake(foe) &&
			!isBeaten(foe) &&
			!isUnseen(foe) &&
			foe.isDummy !== true &&
			!isLeftToHero(game, foe),
	);
	let far = ({ x, y }: Foe): number => Math.hypot(x - ally.x, y - ally.y);
	return near.sort((one, other) => far(one) - far(other)).some((foe) => comeOut(game, ally, foe));
}

/** The share of its power a blow of an ally lands with, which is more on the back of a foe. */
export function shareOn(ally: Ally, foe: Foe, direction: Vector): number {
	let stalks: StalkNumbers | undefined = ally.form.stalks;
	return stalks !== undefined && isBehind(foe, direction) ? stalks.power : 1;
}
