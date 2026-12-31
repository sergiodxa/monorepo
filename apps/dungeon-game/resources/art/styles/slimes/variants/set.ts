/**
 * Puts a sign with its middle on a place. Shared by the variants of the slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art";

import type { Figure, Point } from "../../../creatures/figure";

import { pixels } from "../../../creatures/figure";

/** Puts a small grid with its middle on a place. */
export function set(figure: Figure, sign: Bitmap<any, any>, [x, y]: Point): void {
	figure.mark(pixels(sign, Math.round(x - sign.width / 2), Math.round(y - sign.height / 2)));
}
