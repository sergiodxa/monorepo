/**
 * A belt over the tunic. Shared by the drawings of the goblins.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../creature";
import type { Figure, Point } from "../figure";

import { limb, pixels } from "../figure";

/** A belt over the tunic. */
export function drawBelt(figure: Figure, [x, y]: Point, { view }: Moment): void {
	figure.mark(
		limb(
			[
				[x - 4, y + 2],
				[x + 4, y + 2],
			],
			0.7,
			0.7,
			"K",
		),
	);
	if (view === "down") figure.mark(pixels(["yy"], x - 1, Math.floor(y + 1.6)));
}
