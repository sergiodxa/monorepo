/**
 * Turning to stone: a foe stays as it was, with whatever it was about to do undone, until it is flesh again. It is
 * safe from another gaze for a while then, and a great one only slows down.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Cast } from "../magic/field";
import type { Foe } from "../types";

import { GAZE } from "../magic/branches/protection/balance";
import { isHead } from "../tiamat/kinds";
import { leave } from "../weapons/effects";

import { mindOf } from "./mind";
import { isBeaten, isUnseen } from "./state";
import { isGreat } from "./stray";

/** Whether a foe is made of stone right now. */
export function isStone(foe: Foe): boolean {
	return (foe.mind?.stone ?? null) !== null;
}

/** Turns a foe to stone, unless it was not long ago; a great one goes slower for a moment. */
export function petrify(foe: Foe, { effects, lasts = 1, power }: Cast): void {
	if (isBeaten(foe) || isUnseen(foe) || foe.isDummy === true) return;
	let mind = mindOf(foe);
	if (mind.supple > 0) return;
	if (isGreat(foe)) {
		mind.supple = GAZE.safe;
		leave(foe, { slow: GAZE.slows });
		return;
	}
	harden(foe, {
		left: (effects.has("endure") ? GAZE.longer : GAZE.time) * lasts,
		shards: effects.has("explode") ? power : 0,
		slows: effects.has("slow") ? GAZE.slows : 0,
	});
}

/** Leaves a foe of stone, and safe from another gaze until a while after it is flesh again. */
function harden(foe: Foe, stone: { left: number; shards: number; slows: number }): void {
	let mind = mindOf(foe);
	foe.slowed = 0;
	mind.supple = stone.left + GAZE.safe;
	mind.stone = stone;
}

/**
 * Turns a foe to stone with its own reflection, and a great one too, for less. Who moves with others, as a head of
 * Tiamat does, only slows down.
 * @returns whether it felt it.
 */
export function mirror(foe: Foe, { great, time }: { great: number; time: number }): boolean {
	if (isBeaten(foe) || isUnseen(foe) || foe.isDummy === true) return false;
	let mind = mindOf(foe);
	if (mind.supple > 0) return false;
	if (isHead(foe.species)) {
		mind.supple = GAZE.safe;
		leave(foe, { slow: GAZE.slows });
		return true;
	}
	harden(foe, { left: isGreat(foe) ? great : time, shards: 0, slows: 0 });
	return true;
}

/** Runs out the time a foe is of stone, and the one it is safe from it for. */
export function soften(foe: Foe, seconds: number): void {
	let mind = mindOf(foe);
	mind.supple = Math.max(0, mind.supple - seconds);
	if (mind.stone === null) return;
	mind.stone.left -= seconds;
	if (mind.stone.left > 0) return;
	if (mind.stone.slows > 0) leave(foe, { slow: mind.stone.slows });
	mind.stone = null;
}

/** Has a foe of stone stand where it is for a step, and answers whether it did. */
export function standStill(foe: Foe): boolean {
	let mind = mindOf(foe);
	if (mind.stone === null) return false;
	let { action } = foe;
	let still = { x: 0, y: 0 };
	if (action.kind === "stagger") {
		action.push = still;
		action.length = Math.max(action.length, action.time + mind.stone.left);
		return true;
	}
	foe.action = { kind: "stagger", time: 0, length: mind.stone.left, push: still };
	mind.marks = mind.marks.filter((mark) => !mark.tied);
	mind.guarding = false;
	return true;
}
