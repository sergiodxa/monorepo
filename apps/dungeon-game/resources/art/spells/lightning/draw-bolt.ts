/**
 * Draws a jagged line with its light around it. Shared by the animations of the magic of lightning.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";
import type { Effect } from "../effect";

import { limb } from "../../creatures/figure";

/** Draws a jagged line with its light around it. */
export function drawBolt(effect: Effect, joints: ReadonlyArray<Point>, width: number): void {
	effect.draw(limb(joints, width * 2.1, width * 1.7, "v"));
	effect.mark(limb(joints, width * 1.3, width, "y"), limb(joints, width * 0.6, width * 0.45, "w"));
}
