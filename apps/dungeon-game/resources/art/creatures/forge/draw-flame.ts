/**
 * A tongue of fire from its foot, leaning as it climbs. Shared by the drawings of the creatures of the forge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure, Point } from "../figure";

import { ball, limb } from "../figure";

/** A tongue of fire from its foot, leaning as it climbs. */
export function drawFlame(figure: Figure, [x, y]: Point, size: number, leaning: number): void {
	let tip = (share: number): Point => [x + leaning * share, y - size * 2.1 * share];
	figure.draw(limb([[x, y], tip(0.5), tip(1)], size, 0.4, "r"), ball(x, y, size, size * 0.9, "r"));
	figure.mark(limb([[x, y + size * 0.2], tip(0.6)], size * 0.62, 0.4, "y"));
	figure.mark(ball(x, y + size * 0.2, size * 0.36, size * 0.42, "w"));
}
