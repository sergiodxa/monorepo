/**
 * The snowman on holiday.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { ground, outline } from "../../town/shapes";

import { STANDING_COLORS } from "./colors";
import { LEFT_ARM } from "./snowman/left-arm";
import { RIGHT_ARM } from "./snowman/right-arm";
import { SCARF } from "./snowman/scarf";

/** A snowman with sunglasses, a carrot, a scarf and a cold drink. */
export function drawSnowman(): Bitmap {
	let sketch = new Sketch(TILE * 2);
	let ball = (cx: number, cy: number, radius: number, salt: number) => {
		sketch.each((x, y) => {
			let [across, down] = [x - cx, y - cy];
			if (Math.hypot(across, down) > radius) return null;
			let light = (across + down * 1.4) / radius + (grain(x >> 1, y >> 1, salt) - 0.5) * 0.3;
			if (light > 1.05) return "s";
			return light > 0.35 ? "M" : "m";
		});
	};
	ball(15, 50, 12, 441);
	ball(15, 30, 9, 442);
	sketch.fill(7, 27, 17, 2, "0").fill(8, 29, 6, 3, "0").fill(16, 29, 6, 3, "0");
	sketch.fill(9, 28, 2, 1, "b").fill(17, 28, 2, 1, "b");
	sketch.stamp(SCARF, 14, 32);
	sketch.stamp(["0...0", ".000."], 12, 36);
	sketch.fill(7, 38, 17, 3, "r").fill(7, 40, 17, 1, "R");
	sketch.fill(19, 41, 4, 8, "r").fill(22, 41, 1, 8, "R").fill(19, 48, 4, 1, "y");
	for (let y of [44, 49, 54]) sketch.fill(13, y, 2, 2, "0");
	sketch.stamp(LEFT_ARM, 0, 41);
	sketch.stamp(RIGHT_ARM, 25, 37);
	sketch.fill(25, 43, 4, 2, "W");
	outline(sketch);
	return drawn(ground(sketch, 15, 60, 14, 3.6), STANDING_COLORS);
}
