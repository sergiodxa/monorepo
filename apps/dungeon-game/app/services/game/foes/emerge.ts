/**
 * How a foe comes back from a dive: on top of the mark it left, or at the moment its hit is given back,
 * so whoever returns the landing always reaches the one that dived.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe, Vector } from "../types";

import { directionTo, facingOf } from "../combat";
import { isDoorway, isSolid, SCREEN, TILE } from "../floor";

import type { MarkKind } from "./mind";

import { mindOf } from "./mind";

/** Comes back from a dive on top of its mark, inside the room. */
export function emerge(game: Game, foe: Foe, dive: MarkKind): void {
	let mind = mindOf(foe);
	mind.hidden = false;
	let mark = mind.marks.filter(({ kind }) => kind === dive).at(-1) ?? foe;
	let x = Math.min(SCREEN.width - TILE - 6, Math.max(TILE + 6, mark.x));
	let y = Math.min(SCREEN.height - TILE - 2, Math.max(TILE * 3 + 8, mark.y));
	if (!isBlocked(game, { x, y })) Object.assign(foe, { x, y });
	foe.facing = facingOf(directionTo(foe, game.hero));
	game.emit("emerged", foe);
}

/** Whether a foe cannot stand somewhere. */
export function isBlocked(game: Game, { x, y }: Vector): boolean {
	return [-5, 5].some((side) =>
		[0, -6].some((up) => isSolid(game.room, x + side, y + up) || isDoorway(x + side, y + up)),
	);
}
