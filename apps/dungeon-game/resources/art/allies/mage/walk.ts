/**
 * The walk of the mage, whose robe hides its feet and swings to each side.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

import { WALK } from "../../foe/shins";
import { ALLY_COLORS } from "../bones";

/** A skull inside a hood, over a robe down to the floor. */
const ROBE = Bitmap.parse(
	[
		"......oooo......",
		"....oottttoo....",
		"...ottttttTTo...",
		"..otttttttTTTo..",
		"..ottoooooooTTo.",
		".ottobbbbbboTTo.",
		".ottooobbooooTo.",
		".ottoeobboeooTo.",
		".ottooobbooooTo.",
		"..ottobbbbBoTo..",
		"..otttobobTTTo..",
		"...otttoooTTo...",
		"...ottttttTTo...",
		"..ottttttttTTo..",
		"..otottttttToTo.",
		".otTottttttToTTo",
		".obbottttttToBBo",
		"..ooottttttTooo.",
		"...ottttttttTo..",
		"...otttttttTTo..",
		"...otttttttTTo..",
		"..ottttttttTTTo.",
		"..otttttttTTTTo.",
		"..ooooooooooooo.",
	],
	{ palettes: ALLY_COLORS },
);

/** The robe a pixel lower, with its hem swung some pixels to the right. */
function swinging(column: number): Bitmap<any, any> {
	let { height, width } = ROBE;
	return new Bitmap({ width, height, palettes: ALLY_COLORS })
		.stamp(ROBE.crop({ x: 0, y: 0, width, height: height - 2 }), 0, 1)
		.rect(column, height - 1, 13, 1, "o");
}

/** The mage, still and as it glides to each side. */
const MAGE = new Sprite({ frames: { stand: ROBE, left: swinging(3), right: swinging(1) } });

/** The four frames of its walk. */
export const FRAMES = WALK.map((name) => MAGE.frame(name));
