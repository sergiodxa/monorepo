/**
 * Draws a dome over the top of a slime, as a cap or a helmet, as wide and tall as it says. Shared by the
 * variants of the slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure } from "../../../creatures/figure";
import type { Within } from "../slime";

import { ball } from "../../../creatures/figure";

/** Draws a dome over the top of a slime, as a cap or a helmet, as wide and tall as it says. */
export function drawDome(
	figure: Figure,
	at: Within,
	dome: { wide: number; tall: number; tones: string },
): void {
	let [x, y] = at(0, 0.84);
	figure.draw((px, py) =>
		py > y + 1 ? null : ball(x, y + 1, dome.wide, dome.tall, dome.tones)(px, py),
	);
}
