/**
 * How a weapon gets from one movement to the next: it turns around the hand that holds it for a few
 * frames, so a blade is seen on its way when a hit begins, falls or ends. The hand itself follows the
 * body, and the rules never wait for any of this.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { Facing } from "~/app/services/game/types";
import type { Held, Stance } from "~/resources/art/wield";

import { fistsOf } from "~/resources/art/wield";

/** The seconds a weapon takes to reach the place of a strike, and to come back to rest. */
const SETTLES = { strike: 0.05, rest: 0.1 } as const;

/** The movement a playthrough was last drawn in, how far from it each weapon began, and its last angles. */
interface Turning {
	movement: string;
	facing: Facing;
	since: number;
	behind: ReadonlyMap<Held["hand"], number>;
	shown: ReadonlyMap<Held["hand"], number>;
}

/** The last frame of each playthrough. */
const TURNING = new WeakMap<Game, Turning>();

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

/** How far each weapon is from its place in a stance, as it was last shown. */
function behindOf({ held }: Stance, shown: Turning["shown"]): Turning["behind"] {
	return new Map(held.map(({ hand, turn }) => [hand, wayTo(turn, shown.get(hand) ?? turn)]));
}

/**
 * The stance to draw at a time, in seconds, called once a frame, and whether its weapons are still on
 * their way. Turning to another side is immediate.
 */
export function settle(game: Game, stance: Stance, time: number): Stance & { isTurning: boolean } {
	let { action, facing } = game.hero;
	let movement = movementOf(game, stance);
	let known = TURNING.get(game);
	let behind: Turning["behind"] = known?.behind ?? new Map<Held["hand"], number>();
	let since = known?.since ?? -Infinity;
	if (known === undefined || known.facing !== facing) since = -Infinity;
	else if (known.movement !== movement) {
		[behind, since] = [behindOf(stance, known.shown), time];
	}
	let share = Math.min(1, (time - since) / SETTLES[action.kind === "free" ? "rest" : "strike"]);
	let isTurning = share < 1;
	let left = 1 - share;
	let held = stance.held.map((one) => ({
		...one,
		turn: one.turn + (behind.get(one.hand) ?? 0) * left,
	}));
	let shown = new Map(held.map(({ hand, turn }) => [hand, turn]));
	TURNING.set(game, { movement, facing, since, behind, shown });
	let weapon = game.progress.gear.main?.weapon;
	let { fists } = stance;
	if (isTurning && weapon !== undefined && fists.length > 1) fists = fistsOf(held, weapon);
	return { ...stance, held, isTurning, fists };
}
