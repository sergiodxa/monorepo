/**
 * The things the neighbors collect as they lie on the floor below, the same ones that are in sight in the
 * town once the set is whole.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { KeepsakeId } from "~/app/services/game/neighborhood/state";

import type { Plate } from "./bitmap";

import { KEEPSAKE_SETS } from "./town/keepsakes/things";

/** The drawing of one thing of a set, by its place in it. */
export function keepsakeDrawing(set: KeepsakeId, index: number): Plate {
	return { bitmap: KEEPSAKE_SETS[set].frame(String(index)), detail: 2 };
}
