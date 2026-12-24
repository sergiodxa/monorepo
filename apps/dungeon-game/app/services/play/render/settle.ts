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

/** The movement a playthrough was last drawn in, and the angles it began from and got to. */
interface Turning {
	movement: string;
	facing: Facing;
	since: number;
	from: ReadonlyMap<Held["hand"], number>;
	shown: ReadonlyMap<Held["hand"], number>;
}

/** The last frame of each playthrough. */
const TURNING = new WeakMap<Game, Turning>();

/** A name for the part of an action that has a movement of its own. The sword all around is a single one. */
function movementOf({ hero }: Game, { frame, pose }: Stance): string {
	let { action } = hero;
	let step = action.kind === "swing" ? action.step : 0;
	let isAround = action.kind === "spin" && action.weapon === "long-sword";
	let part = pose === "walk" || isAround ? "" : `${pose}-${frame}`;
	return `${action.kind}-${step}-${part}`;
}

/** An angle between two, by the shortest way. */
function between(from: number, to: number, share: number): number {
	let way = Math.atan2(Math.sin(to - from), Math.cos(to - from));
	return to - way * (1 - share);
}

/**
 * The stance to draw at a time, in seconds, called once a frame. Turning to another side is immediate.
 */
export function settle(game: Game, stance: Stance, time: number): Stance {
	let { action, facing } = game.hero;
	let movement = movementOf(game, stance);
	let known = TURNING.get(game);
	let { from = new Map<Held["hand"], number>(), since = -Infinity } = known ?? {};
	if (known === undefined || known.facing !== facing) since = -Infinity;
	else if (known.movement !== movement) [from, since] = [known.shown, time];
	let share = Math.min(1, (time - since) / SETTLES[action.kind === "free" ? "rest" : "strike"]);
	let held = stance.held.map((one) => {
		let before = from.get(one.hand);
		return before === undefined || share >= 1
			? one
			: { ...one, turn: between(before, one.turn, share) };
	});
	let shown = new Map(held.map(({ hand, turn }) => [hand, turn]));
	TURNING.set(game, { movement, facing, since, from, shown });
	let weapon = game.progress.gear.main?.weapon;
	if (share >= 1 || weapon === undefined || stance.fists.length < 2) return { ...stance, held };
	return { ...stance, held, fists: fistsOf(held, weapon) };
}
