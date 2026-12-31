/**
 * The candle someone left by the gravestone, in each moment of its flame, with twice the detail of a figure as every
 * place has.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

import { keysOf } from "../bitmap";

import { BENT_FLAME } from "./candle/bent-flame";
import { CANDLE_COLORS } from "./candle/colors";
import { LOW_FLAME } from "./candle/low-flame";
import { RIGHT_FLAME } from "./candle/right-flame";
import { TALL_FLAME } from "./candle/tall-flame";
import { WAX } from "./candle/wax";

/** The moments of its flame. */
const FLAMES: ReadonlyArray<Bitmap> = [TALL_FLAME, RIGHT_FLAME, BENT_FLAME, LOW_FLAME];

/** The candle, whose frames are the moments of its flame in order. */
export const CANDLE = new Sprite({
	frames: Object.fromEntries(
		FLAMES.map((flame, moment) => [
			`moment ${moment}`,
			Bitmap.parse([...keysOf(flame), ...keysOf(WAX)], { palettes: { default: CANDLE_COLORS } }),
		]),
	),
});
