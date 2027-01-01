/**
 * The shell of Nereus, which resists water: the shell of a sea turtle, blue and green, wide at the shoulders
 * and pointed at the tail.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../../icon-lines";

/** The colors both drawings share, with the outline of the shield in a hand. */
const COLORS = {
	o: "#082c40",
	s: "#b8f0d0",
	h: "#70f0d8",
	t: "#28b8b0",
	g: "#1888a0",
	G: "#0c5078",
};

/** The shell as the character holds it, from the front. */
export const NEREUS_SHIELD = Bitmap.parse(
	[
		"..oooooo..",
		".osssssso.",
		"osGhttGgso",
		"osGttgGgso",
		"osGGGGGGso",
		"osgGhtGgso",
		".osGtgGso.",
		"..osGGso..",
		"...osso...",
		"....oo....",
	],
	{ palettes: { default: COLORS } },
);

/** The icon of the shell, with its plates and its pale edge. */
export const NEREUS_SHIELD_ICON = Bitmap.parse(
	[
		"....oooooooo....",
		"..oossgssgssoo..",
		".osgGGhhhhGGgso.",
		"osgttGhttgGttgso",
		"osgttGtttgGttgso",
		"ossttgGttGgttsso",
		"osgGGGGGGGGGGgso",
		"osshtGhttgGhtsso",
		"osgttGtttgGttgso",
		".ostgGtttgGgtso.",
		".osgGGGttGGGgso.",
		"..ossgtGGtgsso..",
		"...osgtggtgso...",
		"....osgttgso....",
		".....osggso.....",
		"......oooo......",
	],
	{ palettes: { default: { ...COLORS, o: EDGE } } },
);
