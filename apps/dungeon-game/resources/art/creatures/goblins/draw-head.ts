/**
 * A pointed hood that leaves the face and the ears out. Shared by the drawings of the goblins.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../creature";
import type { Figure, Point } from "../figure";

import { flip } from "../../sprite";
import { ball, choose, flat, limb, pixels } from "../figure";

/** A goblin's head around its middle, with a hood on the archer. */
export function drawHead(figure: Figure, [x, y]: Point, moment: Moment, hasHood: boolean): void {
	let { isHurt, thrust, view } = moment;
	let droop = choose(0, [isHurt, 4], [thrust < 0, -2]);
	let ear = (side: number): void => {
		figure.draw(
			flat(
				[
					[x + side * 5, y - 3],
					[x + side * 14, y - 4 + droop],
					[x + side * 6, y + 3],
				],
				"b",
			),
		);
		if (view !== "up") {
			figure.mark(
				limb(
					[
						[x + side * 7, y - 0.5],
						[x + side * 11, y - 2.5 + droop * 0.8],
					],
					0.6,
					0.6,
					"f",
				),
			);
		}
	};
	if (view === "side") {
		figure.draw(ball(x, y, 6.6, 6, "abc"), ball(x + 7, y + 1.5, 2.6, 1.5, "ab"));
		if (hasHood) hood(figure, [x, y], view);
		figure.draw(
			flat(
				[
					[x - 1, y - 2],
					[x - 11, y - 6 + droop],
					[x - 2, y + 3],
				],
				"a",
			),
		);
		figure.mark(
			pixels(
				isHurt ? ["o.o", ".o.", "o.o"] : ["oo.", "xxo", "xo."],
				Math.round(x + 1),
				Math.round(y - 2),
			),
			pixels(["oooo", "w..."], Math.round(x + 2), Math.round(y + 3)),
		);
		return;
	}
	ear(-1);
	ear(1);
	figure.draw(ball(x, y, 7.4, 6.2, "abc"));
	if (hasHood) hood(figure, [x, y], view);
	if (view === "up") return;
	let eye = isHurt ? ["o.o", ".o.", "o.o"] : ["oo.", "xoo", "xx."];
	let top = Math.round(y - 2);
	figure.mark(
		pixels(eye, Math.round(x - 5), top),
		pixels(flip(eye), Math.round(x + 2), top),
		pixels(["oooooooo", ".wo..ow."], Math.round(x - 4), Math.round(y + 3)),
	);
	figure.draw(ball(x, y + 1.5, 1.3, 1.9, "ab"));
}

/** A pointed hood that leaves the face and the ears out. */
function hood(figure: Figure, [x, y]: Point, view: Moment["view"]): void {
	let tip = view === "side" ? -7 : 0;
	figure.draw(
		flat(
			[
				[x - 7.5, y - 1],
				[x - 6, y - 5],
				[x + tip - 1, y - 10],
				[x + 1, y - 8],
				[x + 6, y - 4],
				[x + 7.5, y - 1],
			],
			"e",
		),
		...(view === "up" ? [ball(x, y, 7.4, 6, "def")] : []),
	);
	figure.mark(
		limb(
			[
				[x - 5, y - 4],
				[x - 1, y - 7],
			],
			0.8,
			0.8,
			"d",
		),
	);
}
