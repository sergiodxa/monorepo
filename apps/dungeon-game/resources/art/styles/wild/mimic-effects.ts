/**
 * The Mimic as it waits: the same chest any room can hold, on the same shadow, with one tooth under its lid for
 * whoever looks at it twice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { StyleEffects } from "../look";

import { flatOf } from "../../bitmap";
import { CHESTS } from "../../loot";

import { TOOTH } from "./mimic-effects/tooth";

/** Where the tooth is on the chest, and the first line its shadow is seen on. */
const PLACE = { column: 9, line: 22 } as const;

/** The columns left free on both sides of the chest, and the lines under it, where its shadow shows. */
const AROUND = { sides: 2, under: 6 } as const;

/** Whether the shadow of a chest is at a pixel, counted from the middle of its foot. */
function isShaded(column: number, line: number): boolean {
	let across = Math.abs(column + 0.5);
	if (line >= -4 && line < 2) return across < 17;
	return line >= -6 && line < 4 && across < 13;
}

/** The chest with its tooth, over its shadow. */
function drawHidden(): Bitmap {
	let chest = flatOf(CHESTS.closed);
	let [width, height] = [chest.width + AROUND.sides * 2, chest.height + AROUND.under];
	let colors = { ...chest.colors, ...TOOTH.colors, "floor shadow": "#12101c88" };
	return new Bitmap<string>({
		width,
		height,
		anchor: { x: width / 2, y: chest.height },
		palettes: { default: colors },
	})
		.paint((x, y) => (isShaded(x - width / 2, y - chest.height) ? "floor shadow" : null))
		.stamp(chest, AROUND.sides + chest.anchor.x, chest.anchor.y)
		.stamp(TOOTH, AROUND.sides + PLACE.column, PLACE.line);
}

/** The effects of the Mimic. */
export const MIMIC_EFFECTS: StyleEffects = {
	/** By the middle of the foot of the chest, as every chest stands. */
	"wild/mimic-hidden": {
		width: 20,
		height: 22,
		anchor: [10, 19],
		frames: 1,
		rate: 1,
		loops: true,
		draw: drawHidden,
	},
};
