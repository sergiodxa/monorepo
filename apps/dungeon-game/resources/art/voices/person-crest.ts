/**
 * What stands on the frame around the words of a person.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PERSON_COLORS } from "./person-colors";

/** The tail of the balloon. */
export const PERSON_CREST = Bitmap.parse(
	[
		"cccccccccccc",
		"kccccccccccd",
		".kccccccccdk",
		".kccccccdkk.",
		".kcccccdk...",
		".kccccdk....",
		".kccdkk.....",
		"..kkk.......",
	],
	{ palettes: PERSON_COLORS },
);
