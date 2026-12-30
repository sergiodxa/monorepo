/**
 * What a piece of armor with a look of its own is made of when it is worn, and the strokes those looks share. They are
 * drawn on a frame wider and taller than the character, so horns, wings and capes have room around the figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Layer, View } from "../hero";
import type { Grid, Palette } from "../sprite";

/** The frame of a character that wears one of these looks, and where the 16 by 24 figure starts in it. */
export const TALL = { width: 24, height: 32, left: 4, top: 8 } as const;

/** A light, a middle and a dark tone. */
export type Tones = readonly [light: string, middle: string, dark: string];

/** The layers of a look from each side, whose rows count from the top of the tall frame. */
export type Sides = Readonly<Record<View, Layer>>;

/** What is worn on the head. The hair has to stay in sight, so it is a band, a crown or a brim, and never closed. */
export interface HeadAttire {
	/** The color of each key but `o`, the outline, and `H`, the shadow on whatever hair is under it. */
	colors: Palette;
	front: Sides;
	/** What shows only around the head, behind the hair. */
	behind?: Partial<Sides>;
}

/** What is worn on the body. */
export interface BodyAttire {
	/** The tones of the sleeves and the chest where no layer covers them. */
	tones: Tones;
	colors: Palette;
	/** What goes over the clothes, but under the head and the hands. */
	front: Sides;
	/** What shows only around the body, as the edges of a cape. */
	behind?: Partial<Sides>;
}

/** What is worn on the feet, whose shape is that of the legs in each pose. */
export interface FeetAttire {
	tones: Tones;
	/** The color of a turn over their upper edge, such as the fold of a boot or the strap of a sandal. */
	edge?: string;
	/** The color of a small wing at each heel. */
	wings?: string;
	/** The color of the claws at the tips. */
	claws?: string;
}

/** What covers the hands, whose shape is that of the fists in each pose. */
export interface HandsAttire {
	tones: Tones;
	/** The color of the cloth tied at each wrist. */
	cuff: string;
	/** The color of the claws past the knuckles, which make each hand a pixel longer. */
	claws: string;
}

/** Draws by asking for the key of each pixel of the tall frame, and gives it an outline. */
export function shaped(pick: (x: number, y: number) => string | null): string[] {
	let { height, width } = TALL;
	let at = (x: number, y: number) =>
		x < 0 || y < 0 || x >= width || y >= height ? null : pick(x, y);
	return Array.from({ length: height }, (_row, y) =>
		Array.from({ length: width }, (_key, x) => {
			let key = at(x, y);
			if (key !== null) return key;
			let isEdge = at(x - 1, y) ?? at(x + 1, y) ?? at(x, y - 1) ?? at(x, y + 1);
			return isEdge === null ? "." : "o";
		}).join(""),
	);
}

/** Gives a grid of the tall frame an outline, from the row it starts at. */
export function rimmed(from: number, grid: Grid): Layer {
	return [
		0,
		shaped((x, y) => {
			let key = grid[y - from]?.[x] ?? ".";
			return key === "." ? null : key;
		}),
	];
}
