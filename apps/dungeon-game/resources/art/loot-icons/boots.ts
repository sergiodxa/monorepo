/**
 * The icon of the boots in every material.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { MATERIALS } from "../hero";
import { outline } from "../icon-lines";

import { inMaterials } from "./wear-colors";

/** A pair of boots. */
export const BOOTS = Bitmap.parse(
	outline([
		"................",
		"................",
		"..nnmM...nnmM...",
		"..qqqq...qqqq...",
		"..nmmM...nmmM...",
		"..nmmM...nmmM...",
		"..nmmM...nmmM...",
		"..nmmM...nmmM...",
		"..mmmMM..mmmMM..",
		"..nmmmmM.nmmmmM.",
		"..nmmmmM.nmmmmM.",
		"..mmmmMM.mmmmMM.",
		"..qqqqqq.qqqqqq.",
		"................",
		"................",
		"................",
	]),
	{ palettes: inMaterials(MATERIALS) },
);
