/**
 * The icon of the headband in every material.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { HEADBANDS } from "../hero";
import { outline } from "../icon-lines";

import { inMaterials } from "./wear-colors";

/** A headband tied behind. */
export const HEADBAND = Bitmap.parse(
	outline([
		"................",
		"................",
		"................",
		"....MMMMMMMM....",
		"..MM........MM..",
		".M............M.",
		".n.....nn.....M.",
		".nn...nmmM...mM.",
		".nmnn.nqqM.mmMM.",
		"..nmmnnqqMmmMM..",
		"...nmmnqqMmMM...",
		".....mnmmMM.....",
		".......mM.......",
		"................",
		"................",
		"................",
	]),
	{ palettes: inMaterials(HEADBANDS) },
);
