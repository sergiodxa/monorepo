/**
 * The end of a thread of a web, by its number and the share of the way out; no two reach equally far. Shared
 * by the effects of the Loom.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../../creatures/figure";

import { scatter } from "../../../spells/effect";

import { SPOKES } from "./spokes";

/** The end of a thread of a web, by its number and the share of the way out; no two reach equally far. */
export function threadEnd(index: number, share: number): Point {
	let turn = ((index % SPOKES) / SPOKES) * Math.PI * 2 + 0.2;
	let far = (19.4 + scatter(index % SPOKES, 3) * 3) * share;
	return [Math.cos(turn) * far, Math.sin(turn) * far];
}
