/**
 * The mail of Beowulf, as the character wears it: rings down to the thighs, a boar of gold on the chest and fur on the
 * shoulders.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { BodyAttire } from "../attire";

import { ON_FIGURE, tall, wornOf } from "../attire";

/** Its colors, by their letters. */
const PALETTES = {
	default: {
		...ON_FIGURE,
		n: "#e8f0fc",
		m: "#90a0b8",
		M: "#5c6c88",
		y: "#ffd860",
		Y: "#c08020",
		f: "#a87850",
		F: "#684430",
		k: "#6c3c28",
	},
};

/** The first row it covers in the tall frame. */
const SHOULDERS = 21;

/** Draws a side of it, and puts on its mail the shine of one ring in three. */
function linked(rows: ReadonlyArray<string>) {
	let mail = Bitmap.parse(rows, { palettes: PALETTES }).paint((x, y, color) =>
		color === "m" && (x + y * 2) % 3 === 0 ? "n" : undefined,
	);
	return tall(mail, 0, SHOULDERS);
}

/** The mail, from every side. */
export const BEOWULF: BodyAttire = {
	tones: ["#dce4f0", "#94a4bc", "#54627c"],
	front: wornOf({
		down: linked([
			"......offf....fffo......",
			".....offFfmmmmfFFFo.....",
			"....oFmmomyyyymomMFo....",
			".....mmm..YyyY..mMM.....",
			".......kkkkyykkkk.......",
			".......mmmmmmMMM........",
			".......mmmmmMMM.........",
		]),
		side: linked([
			".........ooffffo........",
			"........offffFmmo.......",
			"........omfFmmyyo.......",
			"........ommmmmYYo.......",
			"........kkk..kyk........",
			"........mmm..mMm........",
			"........ommmmmMo........",
		]),
		up: linked([
			"......offffffffFFo......",
			".....offFmfFFfmFFFo.....",
			"....oFmmommFFmmomMFo....",
			".....mmm..mmmm..mMM.....",
			".......kkkkkkkkkk.......",
			".......mmmmmmMMM........",
			".......mmmmmMMM.........",
		]),
	}),
};
