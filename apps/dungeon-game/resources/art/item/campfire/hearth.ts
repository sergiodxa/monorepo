/**
 * The logs and the stones of a campfire, under the flames of every frame.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { CAMPFIRE_COLORS } from "./colors";

/** The logs and the stones of a campfire, under the flames of every frame. */
export const HEARTH: Bitmap = drawn(
	[
		"...osssaaaFFFfffyyyyyyyyyyffffFFaaaaattto...",
		"...ossaaaaaoooKKKkkkkkkkknnnnooooaaaaGSSo...",
		"...ooooaooonnoKhFKKhFkhFkkhFhFnnnoooGoooo...",
		"..occssooonkkkoooKKKKKKKKKKKKkkkkooooccsso..",
		".ocsssssoeokkkkKKooooKKKKKKKKkkkoppocssssso.",
		"osssssSttooKKKKKKKKKoooooKKKKKKKoposssssstto",
		"ossssStttoooooooooooGGGGGooooooooposssstttto",
		".osstStSoooccssooGGooooooGGooccssooosstttSo.",
		"..ottSSooccssssstoocccsssooccsssSstoottSSo..",
		"...oooo.ossssstttocsssssstossssSttto.oooo...",
		"........ossstttSSosssstttSossstStSSo........",
		".........oottSSoo.otttSSSo.oottSSoo.........",
		"...........oooo....oooooo....oooo...........",
	],
	CAMPFIRE_COLORS,
);
