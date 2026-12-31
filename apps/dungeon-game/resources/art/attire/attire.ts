/**
 * What a piece of armor with a look of its own is made of when it is worn, and the strokes those looks share. They are
 * drawn on a frame wider and taller than the character, so horns, wings and capes have room around the figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

import type { Sides, View } from "../hero/part";

/** The frame of a character that wears one of these looks, and where the 16 by 24 figure starts in it. */
export const TALL = { width: 24, height: 32, left: 4, top: 8 } as const;

/** The colors every one of these looks takes from the character: `o`, the outline, and `H`, the shadow on whatever hair is under it. */
export const ON_FIGURE = { o: "#28222c", H: "#28222c" } as const;

/** A light, a middle and a dark tone. */
export type Tones = readonly [light: string, middle: string, dark: string];

/** What is worn on the head. The hair has to stay in sight, so it is a band, a crown or a brim, and never closed. */
export interface HeadAttire {
	front: Sides;
	/** What shows only around the head, behind the hair. */
	behind?: Sides;
}

/** What is worn on the body. */
export interface BodyAttire {
	/** The tones of the sleeves and the chest where no layer covers them. */
	tones: Tones;
	/** What goes over the clothes, but under the head and the hands. */
	front: Sides;
	/** What shows only around the body, as the edges of a cape. */
	behind?: Sides;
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

/** A drawing in the tall frame, by its upper left corner. */
export function tall<Color extends string, Name extends string>(
	drawing: Bitmap<Color, Name>,
	x: number,
	y: number,
): Bitmap<Color, Name> {
	let { height, width } = TALL;
	return drawing.crop({ x: -x, y: -y, width, height });
}

/** A look from each side, in the tall frame and by its upper left corner. It is clear from any side it leaves out. */
export function wornOf(views: Readonly<Partial<Record<View, Bitmap<any, any>>>>): Sides {
	let { height, width } = TALL;
	let { palettes } = Object.values(views)[0]!;
	let frame = (view: View) => {
		let clear = new Bitmap({ width, height, palettes });
		let drawing = views[view];
		return drawing === undefined ? clear : clear.stamp(drawing, drawing.anchor.x, drawing.anchor.y);
	};
	return new Sprite({
		frames: { down: frame("down"), side: frame("side"), up: frame("up") },
	}) as unknown as Sides;
}
