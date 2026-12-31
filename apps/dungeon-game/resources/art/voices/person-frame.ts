/**
 * The frame around the words of a person.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PERSON_COLORS } from "./person-colors";

/** The paper of a word balloon, with its tail, as the ones over whoever goes along. */
export const PERSON_FRAME = Bitmap.parse(
	[
		".................",
		"...kkkkkkkkkkk...",
		"..kccccccccccck..",
		".kccccccccccccck.",
		".kccckkkkkkkccck.",
		".kccknnnnnnnkcdk.",
		".kccknnnnnnnkcdk.",
		".kccknnnnnnnkcdk.",
		".kccknnnnnnnkcdk.",
		".kccknnnnnnnkcdk.",
		".kccknnnnnnnkcdk.",
		".kccknnnnnnnkcdk.",
		".kccckkkkkkkccdk.",
		".kcccccccccccddk.",
		"..kdddddddddddk..",
		"...kkkkkkkkkkk...",
		".................",
	],
	{ palettes: PERSON_COLORS },
);
