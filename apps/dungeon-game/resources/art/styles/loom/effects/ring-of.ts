/**
 * The stretch of a ring of a web between two threads, drawn in toward the middle as silk is. Shared by the
 * effects of the Loom.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../../creatures/figure";

import { threadEnd } from "./thread-end";

/** The stretch of a ring of a web between two threads, drawn in toward the middle as silk is. */
export function ringOf(index: number, share: number): Point[] {
	let [from, to] = [threadEnd(index, share), threadEnd(index + 1, share)];
	return [from, [(from[0] + to[0]) * 0.43, (from[1] + to[1]) * 0.43], to];
}
