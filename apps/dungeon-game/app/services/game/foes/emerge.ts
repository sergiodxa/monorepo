/**
 * How a foe comes back from a dive: on top of the mark it left, or at the moment its hit is given back,
 * so whoever returns the landing always reaches the one that dived.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe } from "../types";

import { quarryOf } from "../allies/state";
import { directionTo, facingOf } from "../combat";
import { sizeOf, TILE } from "../floor";
import { isBlocked } from "../movement";

import type { MarkKind } from "./mind";

import { mindOf } from "./mind";

/** Comes back from a dive on top of its mark, inside the room. */
export function emerge(game: Game, foe: Foe, dive: MarkKind): void {
	let mind = mindOf(foe);
	mind.hidden = false;
	let mark = mind.marks.filter(({ kind }) => kind === dive).at(-1) ?? foe;
	let { columns, rows } = sizeOf(game.room);
	let x = Math.min((columns - 1) * TILE - 6, Math.max(TILE + 6, mark.x));
	let y = Math.min((rows - 1) * TILE - 2, Math.max(TILE * 3 + 8, mark.y));
	if (!isBlocked(game, { x, y })) Object.assign(foe, { x, y });
	foe.facing = facingOf(directionTo(foe, quarryOf(game, foe)));
	game.emit("emerged", foe);
}
