/**
 * How a weapon gets from one movement to the next: it turns around the hand that holds it for a few
 * steps of the game, so a blade is seen on its way when a hit begins, falls or ends. The hand itself
 * follows the body, and the rules never wait for any of this.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { Facing } from "~/app/services/game/types";
import type { Held, Stance } from "~/resources/art/wield";

import { FIXED_STEP } from "~/app/services/game/balance";
import { twoHanderOf } from "~/app/services/game/gear";
import { fistsOf } from "~/resources/art/wield";

import { stanceFor } from "./stance";

/** The seconds a weapon takes to reach the place of a strike, and to come back to rest. */
const SETTLES = { strike: 0.05, rest: 0.1 } as const;

/** An angle for what each hand holds, in radians. */
type Turns = ReadonlyMap<Held["hand"], number>;

/** The movement a playthrough is in, for how many steps, and how far from it each weapon began. */
interface Turning {
	movement: string;
	facing: Facing;
	steps: number;
	behind: Turns;
}

/** The movement of each playthrough at its last step. */
const TURNING = new WeakMap<Game, Turning>();

/** The angles of each playthrough's weapons at its last step. */
const SHOWN = new WeakMap<Game, Turns>();

/** A name for the part of an action that has a movement of its own. The sword all around is a single one. */
function movementOf({ hero }: Game, { frame, pose }: Stance): string {
	let { action } = hero;
	let step = action.kind === "swing" ? `${action.hand}-${action.step}` : "";
	let isAround = action.kind === "spin" && action.weapon === "long-sword";
	let part = pose === "walk" || isAround ? "" : `${pose}-${frame}`;
	return `${action.kind}-${step}-${part}`;
}

/** The turn from an angle to another, by the shortest way. */
function wayTo(from: number, to: number): number {
	return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

/** The part of the way that is left, from 1 when a movement begins to 0 once its weapon is there. */
function leftOf({ hero }: Game, turning: Turning | undefined): number {
	if (turning === undefined || turning.facing !== hero.facing) return 0;
	let whole = SETTLES[hero.action.kind === "free" ? "rest" : "strike"];
	return Math.max(0, 1 - (turning.steps * FIXED_STEP) / whole);
}

/**
 * Keeps the way of the weapons after a step of the game, called once for each. A slow frame runs several
 * steps before it is drawn, and its weapons are then as far along as in a quick one.
 */
export function follow(game: Game): void {
	let { facing } = game.hero;
	let stance = stanceFor(game, 0);
	let movement = movementOf(game, stance);
	let known = TURNING.get(game);
	let next: Turning = { movement, facing, steps: 0, behind: new Map() };
	if (known?.facing === facing) {
		let shown = SHOWN.get(game);
		let ways = stance.held.map(
			({ hand, turn }) => [hand, wayTo(turn, shown?.get(hand) ?? turn)] as const,
		);
		next.behind = new Map(ways);
		if (known.movement === movement) next = { ...known, steps: known.steps + 1 };
	}
	TURNING.set(game, next);
	SHOWN.set(game, new Map(settle(game, stance).held.map(({ hand, turn }) => [hand, turn])));
}

/**
 * The stance to draw, with its weapons as far along as the last step left them, and whether they are
 * still on their way. Turning to another side is immediate.
 */
export function settle(game: Game, stance: Stance): Stance & { isTurning: boolean } {
	let turning = TURNING.get(game);
	let left = leftOf(game, turning);
	let isTurning = left > 0;
	let held = stance.held.map((one) => ({
		...one,
		turn: one.turn + (turning?.behind.get(one.hand) ?? 0) * left,
	}));
	let weapon = twoHanderOf(game.progress.gear)?.weapon;
	let { fists } = stance;
	if (isTurning && weapon !== undefined && fists.length > 1) fists = fistsOf(held, weapon);
	return { ...stance, held, isTurning, fists };
}
