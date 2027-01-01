/**
 * Foes that hold on to the character: one that reached them stays on them and slows them, until its time is over or
 * something shakes it off. A roll always does, and so does any hit that puts it off balance.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe } from "../types";

/** The seconds each foe has left of holding on. */
const HOLDING = new WeakMap<Foe, number>();

/** How long the slowness of a grip lasts past its last step, in seconds, and how near the one that holds stays. */
const GRIP = { clings: 0.15, near: 9 } as const;

/** Whether a foe is holding on to the character now. */
export function isHolding(foe: Foe): boolean {
	return HOLDING.has(foe);
}

/** Has a foe that has just reached the character hold on to them for some seconds. */
export function hold(foe: Foe, seconds: number): void {
	HOLDING.set(foe, seconds);
}

/**
 * Keeps a foe on the character for a step.
 * @returns whether it still holds; when it does not any more, it rests for the seconds given.
 */
export function stepHold(
	game: Game,
	foe: Foe,
	{ rests, seconds }: { rests: number; seconds: number },
): boolean {
	let left = HOLDING.get(foe);
	if (left === undefined) return false;
	let { hero } = game;
	let isOff = foe.action.kind === "stagger";
	let isGone = ["dodge", "ram", "fallen"].includes(hero.action.kind);
	if (isOff || left <= 0 || isGone) {
		HOLDING.delete(foe);
		if (!isOff) foe.action = { kind: "rest", time: 0, length: rests };
		return false;
	}
	HOLDING.set(foe, left - seconds);
	let away = Math.hypot(foe.x - hero.x, foe.y - hero.y);
	if (away > GRIP.near) {
		foe.x = hero.x + ((foe.x - hero.x) / away) * GRIP.near;
		foe.y = hero.y + ((foe.y - hero.y) / away) * GRIP.near;
	}
	hero.slowed = Math.max(hero.slowed, GRIP.clings);
	return true;
}
