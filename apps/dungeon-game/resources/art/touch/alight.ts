/**
 * The sign of getting off an animal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { INK } from "./ink";

/** An arrow down to the floor, which goes over the face of the animal. */
export const ALIGHT = Bitmap.parse(
	["..oooo..", "..owwo..", "..owwo..", "ooowwooo", "owwwwwwo", ".owwwwo.", "..owwo..", "...oo..."],
	{ palettes: INK },
);
