/**
 * The icon of the sword Joyeuse, for the menus and for what lies on the floor, in the colors it has in a hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";
import { PIECE_COLORS } from "../colors";

/** The sword Joyeuse, inside an outline that also reads on dark windows. */
export const JOYEUSE_ICON = Bitmap.parse(
	[
		"................",
		"...........wwww.",
		"..........wwwvV.",
		".........wwwvVV.",
		"........wwwrRVV.",
		".......wwwrRRR..",
		"......wwwyYRR...",
		".....wwwtYYY....",
		"...gwwwtTTY.....",
		"....gwtTTT......",
		".....gTTT.......",
		"....k.gT........",
		".g.K...G........",
		".gG.............",
		".qGG............",
		"................",
	],
	{ palettes: { default: { o: EDGE, ...PIECE_COLORS.joyeuse } } },
).outline("o");
