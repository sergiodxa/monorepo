/**
 * The figure woven in gold on the back of the giant spider.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { only } from "../figure";

import { COLORS } from "./colors";

/** A web of eight threads around a small sun. */
export const WEB = Bitmap.parse(
	[
		"......g......",
		"..g...g...g..",
		"...ggggggg...",
		"..gg..g..gg..",
		"..g.g.g.g.g..",
		"..g..ghg..g..",
		"gggggh.hggggh",
		"..g..ghg..h..",
		"..g.g.g.h.h..",
		"..gg..g..hh..",
		"...hhhhhhh...",
		"..h...h...h..",
		"......h......",
	],
	{ palettes: only(COLORS) },
);
