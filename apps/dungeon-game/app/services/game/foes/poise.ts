/**
 * The answer of a foe that waits for a careless blow: while it holds its stance, one from its front is turned
 * aside and paid back at once. From behind, from afar or with magic it is open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hit } from "../combat";
import type { Game } from "../engine";
import type { Foe } from "../types";

import { FACINGS } from "../combat";

import { begin } from "./perform";
import { moveOf } from "./state";

/** The narrowest angle its stance covers, as the cosine between its front and the blow. */
const FRONT = 0.35;

/** Whether a foe turns a blow aside, and has already begun to answer it. */
export function standsFirm(game: Game, foe: Foe, { direction }: Hit): boolean {
	let { action } = foe;
	if (action.kind !== "act") return false;
	let move = moveOf(game, foe, action.move);
	if (move.kind !== "poise" || move.id !== action.move) return false;
	let front = FACINGS[foe.facing];
	if (-(front.x * direction.x + front.y * direction.y) <= FRONT) return false;
	begin(game, foe, moveOf(game, foe, move.answer));
	return true;
}
