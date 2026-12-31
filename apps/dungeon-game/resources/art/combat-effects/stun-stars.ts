/**
 * The stars over the head of a stunned foe, in six frames.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

/** How a star is written, and its colors. */
const GOLD = {
	palettes: { default: { edge: "#6c3818", gold: "#ffd040", shine: "#fffce0" } },
	keys: { o: "edge", x: "gold", w: "shine" },
} as const;

/** A star that is near. */
const STAR = Bitmap.parse(
	["...o...", "..oxo..", "ooxwxoo", "oxwwwxo", ".oxwxo.", "oxoooxo", "oo...oo"],
	GOLD,
);

/** A star that is far. */
const SMALL_STAR = Bitmap.parse(["..o..", ".oxo.", "oxwxo", ".oxo.", "..o.."], GOLD);

/** Three stars around a head, at a sixth of the way from each one to the next. */
function turn(step: number) {
	let [width, height] = [38, 18];
	let drawn = new Bitmap({ width, height, palettes: GOLD.palettes });
	let stars = [0, 1, 2]
		.map((star) => ((star + step / 6) / 3) * Math.PI * 2)
		.map((angle) => ({ x: Math.cos(angle) * 14, y: Math.sin(angle) * 5 }))
		.sort((one, other) => one.y - other.y);
	for (let { x, y } of stars) {
		let star = y < -1 ? SMALL_STAR : STAR;
		let half = star.width / 2;
		drawn.stamp(star, Math.round(width / 2 + x - half), Math.round(height / 2 + y - half));
	}
	return drawn;
}

/** The stars that turn over the head of a stunned foe, the near ones larger than the far ones. */
export const STUN_STARS = new Sprite({
	frames: {
		first: turn(0),
		second: turn(1),
		third: turn(2),
		fourth: turn(3),
		fifth: turn(4),
		sixth: turn(5),
	},
});
