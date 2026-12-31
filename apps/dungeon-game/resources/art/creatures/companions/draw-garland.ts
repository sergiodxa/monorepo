/**
 * A garland along a line, with a leaf to each side in turn and a flower on it. Shared by the drawings of the
 * beasts of the grove.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure, Point } from "../figure";

import { ball, curve, limb } from "../figure";

/** A garland along a line, with a leaf to each side in turn and a flower on it. */
export function drawGarland(figure: Figure, joints: ReadonlyArray<Point>, flower: Point): void {
	let line = curve(joints);
	figure.draw(limb(line, 1.5, 1.5, "Gk"));
	for (let [index, [x, y]] of line.entries()) {
		if (index % 2 === 1) continue;
		let side = index % 4 === 0 ? 1 : -1;
		figure.draw(ball(x + side * 1.1, y + 0.4, 1.9, 1.5, index % 3 === 0 ? "gG" : "gGk"));
	}
	figure.draw(ball(flower[0], flower[1], 1.6, 1.6, "y"));
}
