/**
 * The slime of lightning, with a bolt inside and hairs of light that stand up. One of the variants of the
 * slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Moment } from "../../../creatures/creature";
import type { Figure } from "../../../creatures/figure";
import type { Palette } from "../../../sprite";
import type { Variant, Within } from "../slime";

import { flat, only } from "../../../creatures/figure";

import { dyed } from "./dyed";
import { isFlat } from "./is-flat";
import { set } from "./set";

/** Its colors. */
const COLORS: Palette = { a: "#fff6a0", b: "#ecc830", c: "#a47818", z: "#fffef0" };

/** A bolt that jumps from side to side of the yellow one. */
const BOLT = Bitmap.parse(["...zz", "..zz.", ".zzz.", "zzzzz", "..zz.", ".zz..", "zz..."], {
	palettes: only(COLORS),
});

/** What sticks out of the yellow one: hairs of light that stand up. */
function drawSparks(figure: Figure, at: Within, { frame }: Moment): void {
	for (let [across, lean] of [
		[-0.62, -0.3],
		[0.1, 0.05],
		[0.66, 0.3],
	] as const) {
		let [x, y] = at(across, across === 0.1 ? 0.96 : 0.74);
		let up = 4.4 + (frame % 2);
		figure.draw(
			flat(
				[
					[x - 1.8, y + 2],
					[x + lean * up * 2, y - up],
					[x + 1.8, y + 2],
				],
				"z",
			),
		);
	}
}

/** The slime of lightning, with a bolt inside and hairs of light that stand up. */
export const yellowSlime: Variant = {
	palettes: dyed(COLORS, { a: "#d4e8ff", b: "#7cb0f4", c: "#3c60b4" }),
	isEmpty: true,
	behind: drawSparks,
	inside(figure, at, moment) {
		if (!isFlat(moment)) set(figure, BOLT, at(moment.view === "side" ? 0.3 : 0.08, 0.46));
	},
};
