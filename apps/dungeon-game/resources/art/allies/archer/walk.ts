/**
 * The walk of the archer: a skull under a hat with a feather, and the arrows on its back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ALLY_COLORS, SKULL, walking } from "../bones";

/** The hat, which covers the forehead. */
const HAT = Bitmap.parse(
	[
		"...........ooo..",
		".....oooooowwmo.",
		"...oottttTowmo..",
		"..ottttttTTmoo..",
		".otttttttTTTTo..",
		"oooooooooooooooo",
	],
	{ palettes: ALLY_COLORS },
);

/** The face under the hat. */
const FACE = SKULL.crop({ x: 0, y: 4, width: SKULL.width, height: SKULL.height - 4 });

/** The tunic, with the arrows on its back. */
const TUNIC = Bitmap.parse(
	[
		"wowottttthTTo...",
		"mommottthtTToo..",
		"ohhobothhoooBo..",
		"ohhobohbbbBoBo..",
		"ohhoohtoooooBo..",
		".oo.ohttttTo....",
		"....otttttTTo...",
	],
	{ palettes: ALLY_COLORS },
);

/** Everything over the shins. */
const BODY = new Bitmap({ width: 16, height: 20, palettes: ALLY_COLORS })
	.stamp(HAT, 0, 0)
	.stamp(FACE, FACE.anchor.x, 6 + FACE.anchor.y)
	.stamp(TUNIC, 0, 13);

/** The four frames of its walk. */
export const FRAMES = walking(BODY);
