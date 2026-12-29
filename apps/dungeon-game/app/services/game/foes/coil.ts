/**
 * A coil that closes on whoever a lunge catches: it keeps the character in place and squeezes them every so often until
 * they roll out of it, or a hit on its owner opens it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe } from "../types";

import { blowOf } from "../last-blow";

import { hold, isHolding, stepHold } from "./grip";
import { powerOf } from "./state";

/** A coil in numbers. */
export interface Coil {
	/** The run that closes it on whoever it reaches. */
	move: string;
	/** The seconds it holds for. */
	holds: number;
	/** The seconds between two squeezes. */
	squeezes: number;
	/** What each squeeze multiplies the power of its owner by. */
	power: number;
	/** The seconds its owner rests for once it is open. */
	rests: number;
}

/** The share of the way to its next squeeze that each coil that holds somebody has gone. */
const SQUEEZED = new WeakMap<Foe, number>();

/** How near the next squeeze of a foe that holds the character is, from 0 to 1, or null while it holds nobody. */
export function squeezeOf(foe: Foe): number | null {
	if (!isHolding(foe)) return null;
	return Math.min(1, SQUEEZED.get(foe) ?? 0);
}

/** Hurts whoever a coil holds each time it squeezes. */
function squeeze(game: Game, foe: Foe, { power, squeezes }: Coil, seconds: number): void {
	let share = (SQUEEZED.get(foe) ?? 0) + seconds / squeezes;
	SQUEEZED.set(foe, share);
	if (share < 1) return;
	SQUEEZED.set(foe, 0);
	game.strikeHero({
		power: powerOf(foe, { power }),
		direction: { x: 0, y: 0 },
		damage: "blunt",
		by: blowOf(game.room, foe),
	});
}

/**
 * Closes the coil of a foe around whoever it has just caught, and squeezes until they are out of it.
 * @returns whether it holds the character, which leaves no time for anything else.
 */
export function stepCoil(game: Game, foe: Foe, coil: Coil, seconds: number): boolean {
	let { action } = foe;
	let isCaught =
		action.kind === "charge" && action.move === coil.move && action.struck && game.hero.slowed > 0;
	if (isCaught && !isHolding(foe)) {
		SQUEEZED.set(foe, 0);
		hold(foe, coil.holds);
	}
	if (!stepHold(game, foe, { rests: coil.rests, seconds })) return false;
	squeeze(game, foe, coil, seconds);
	return true;
}

/** Opens the coil of a foe with a hit, even one its scales stop. */
export function openCoil(foe: Foe): void {
	if (isHolding(foe)) hold(foe, 0);
}
