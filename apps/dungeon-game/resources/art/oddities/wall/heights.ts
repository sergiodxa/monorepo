/**
 * The marks of how somebody grew.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";

import { loop, scrawl } from "./chalk";
import { WALL_COLORS } from "./colors";

/** Somebody made of sticks who is so many pixels tall, by the column of their middle. */
function stickFigure(sketch: Sketch, column: number, tall: number): void {
	let keys = ["o", "O"] as const;
	let foot = 60;
	let head = Math.min(3.4, 1.4 + tall / 16);
	let neck = Math.round(foot - tall + head * 2);
	let hip = Math.round(foot - tall * 0.42);
	let half = Math.max(2, Math.round(tall / 12));
	loop(sketch, [column, neck - head, head], "o");
	scrawl(sketch, [column, neck, column, hip], { keys, salt: tall });
	scrawl(sketch, [column, hip, column - half, foot], { keys, salt: tall + 1 });
	scrawl(sketch, [column, hip, column + half, foot], { keys, salt: tall + 2 });
	let arm = Math.round(neck + (hip - neck) * 0.3);
	scrawl(sketch, [column - half - 1, arm + 2, column + half + 1, arm], { keys, salt: tall + 3 });
}

/** The same one drawn each year beside a mark for how tall they were, until the last, at the top of the wall. */
export function drawHeights(): Bitmap {
	let sketch = new Sketch(TILE * 2, TILE * 2);
	for (let [index, tall] of [13, 16, 19, 22].entries()) {
		stickFigure(sketch, 7 + index * 10, tall);
		sketch.fill(3 + index * 10, 58 - tall, 8, 1, "O");
	}
	stickFigure(sketch, 52, 52);
	return drawn(sketch.fill(45, 5, 14, 1, "O"), WALL_COLORS);
}
