/**
 * A guard off balance: the walk of the skeleton with the arm of its shield thrown outwards, on either side of the screen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { BONES } from "./colors";
import { SKELETON_FRAMES } from "./skeleton";

/** An arm thrown outwards with the shield in its hand. */
const ARM_OUT = Bitmap.parse(
	[".....ooo.", "...oobbbo", "ooobbbbo.", "bbbbbooo.", "ooooo....", "o........", "o........"],
	{ palettes: BONES },
);

/** The first row of the skeleton's shoulders, and the column its right arm starts at. */
const SHOULDER = { row: 14, column: 11 } as const;

/** The room for the arm at each side of the skeleton. */
const ROOM = 4;

/** The skeleton's walk with its right arm thrown outwards, and room for it on both sides. */
const OFF_BALANCE = SKELETON_FRAMES.map((frame, index) => {
	let { column, row } = SHOULDER;
	let shoulder = row + (index % 2);
	let armless = frame.clone().rect(column, shoulder, frame.width - column, 5, null);
	return new Bitmap({ width: frame.width + ROOM * 2, height: frame.height, palettes: BONES })
		.stamp(armless, ROOM, 0)
		.stamp(ARM_OUT, ROOM + column, shoulder - 3);
});

/** A guard off balance, by the side of the screen its shield arm is on. */
export const GUARD_FRAMES = {
	right: OFF_BALANCE,
	left: OFF_BALANCE.map((frame) => frame.flipX()),
} as const;
