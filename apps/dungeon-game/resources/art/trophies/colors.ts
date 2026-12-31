/**
 * The colors the trophies of the bosses share between how they look in use and their icons.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../sprite";

import { EDGE } from "../icon-lines";

/** The trophies that are worn over the body, which the character's own drawing shows. */
export type WornTrophy = "asterion" | "mantle" | "gleipnir";

/** The light, middle, dark and band of each trophy that is worn. */
export const TROPHY_TONES: Readonly<
	Record<WornTrophy, readonly [light: string, middle: string, dark: string, band: string]>
> = {
	asterion: ["#f0b070", "#b06038", "#6c3020", "#401c18"],
	mantle: ["#f8f0ff", "#b0a0d8", "#5c4890", "#382858"],
	gleipnir: ["#f0fffc", "#90dcd8", "#3c8494", "#24505c"],
};

/** The ivory of the horns, light and dark, by the keys the rows of the character have for it. */
export const IVORY: Palette = { N: "#fff4d8", I: "#c8a878" };

/** The colors of the icon of a trophy that is worn. */
export function wornColors(trophy: WornTrophy) {
	let [light, middle, dark, band] = TROPHY_TONES[trophy];
	return { edge: EDGE, light, middle, dark, band };
}

/** The staff of Lerna: the scales of the Hydra in two greens, and its eyes. */
export const SERPENT = { o: "#14241c", x: "#ffe060", g: "#58b868", G: "#287048" };

/** The nail of Talos: bronze in three tones, and what ran through him in two. */
export const BRONZE = {
	o: "#28161c",
	b: "#ffd8a0",
	a: "#d08848",
	A: "#7c4428",
	x: "#d8ffb0",
	y: "#80d860",
};
