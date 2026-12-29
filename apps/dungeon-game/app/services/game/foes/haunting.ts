/**
 * How a ghost chooses between the walls and its feet: it comes out of a wall when one is near its prey, and walks to
 * somebody who stands far from all of them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe, Vector } from "../types";

import { quarryOf } from "../allies/state";
import { FACINGS } from "../combat";
import { isInSight } from "../world/geometry";

import { mindOf } from "./mind";

/**
 * When a ghost walks instead of going back into the wall: how far from every wall its prey stands, and how near to
 * it, both in units, and the seconds it then waits before it may go in.
 */
export const STAYS_OUT = { wall: 44, near: 110, waits: 0.3 } as const;

/** Whether a wall is near enough to somebody for a ghost to reach them as it comes out of it. */
function isByWall(game: Game, { x, y }: Vector): boolean {
	return Object.values(FACINGS).some((way) => {
		let far = { x: x + way.x * STAYS_OUT.wall, y: y + way.y * STAYS_OUT.wall };
		return !isInSight(game.room, { x, y }, far);
	});
}

/** Keeps a ghost on its feet while its prey is close and no wall would bring it nearer. The move is how it goes in. */
export function haunt(game: Game, foe: Foe, move: string): void {
	let quarry = quarryOf(game, foe);
	let { cooldowns, hidden } = mindOf(foe);
	let far = Math.hypot(quarry.x - foe.x, quarry.y - foe.y);
	if (hidden || foe.action.kind !== "hunt" || far > STAYS_OUT.near) return;
	if (!isByWall(game, quarry))
		cooldowns.set(move, Math.max(cooldowns.get(move) ?? 0, STAYS_OUT.waits));
}

/** The foes that were out of sight at the last step. */
const UNDER = new WeakSet<Foe>();

/** Whether a foe has come back in this step from wherever a dive took it. It has to be asked on every step. */
export function hasSurfaced(foe: Foe): boolean {
	let isUnder = mindOf(foe).hidden;
	let hasRisen = !isUnder && UNDER.has(foe);
	if (isUnder) UNDER.add(foe);
	else UNDER.delete(foe);
	return hasRisen;
}
