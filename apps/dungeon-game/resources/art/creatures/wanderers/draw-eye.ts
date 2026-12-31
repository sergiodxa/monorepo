/**
 * An eye of light, crossed out in pain and half shut without breath. Shared by the drawings of those who
 * wander the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../creature";
import type { Figure, Point } from "../figure";

import { pixels } from "../figure";

/** An eye of light, crossed out in pain and half shut without breath. */
export function drawEye(figure: Figure, [x, y]: Point, { isHurt, isTired }: Moment): void {
	let open = isTired ? ["xx"] : ["xw", "xx"];
	let grid = isHurt ? ["x.x", ".x.", "x.x"] : open;
	figure.mark(pixels(grid, Math.round(x - 1), Math.round(y - 1)));
}
