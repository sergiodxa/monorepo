/**
 * How a person is put together: the look and the clothes of a character, and pieces over them (a hat, a beard, a dress,
 * a weapon on the back). The pieces are drawings in the letters of a figure, each as large as it needs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap as Drawn } from "@sdxc/pixel-art/bitmap";

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Likeness } from "~/app/services/game/look";

import type { Outfit } from "../hero/palette";
import type { View } from "../hero/part";
import type { Grid, Palette } from "../sprite";

import { LETTERS } from "../hero/letters";

/** Something a person wears or carries, placed from the upper left corner of the figure. */
export interface Piece {
	row: number;
	column?: number;
	bitmap: Drawn;
	/** The same piece in each of the two steps of the walk. */
	steps?: readonly [Drawn, Drawn];
	/** Whether it drops with the head on each step, as hats and beards do. */
	bobs?: boolean;
	/** Whether the figure hides it, as it does with what hangs from its back. */
	behind?: boolean;
	/** What it takes away from the figure before it goes on, by its own upper left corner. */
	clears?: Drawn.Area;
}

/** What a person wears from each side. */
export type Pieces = Readonly<Partial<Record<View, ReadonlyArray<Piece>>>>;

/** How a person is put together. */
export interface Costume {
	look: Likeness;
	outfit?: Outfit;
	pieces?: ReadonlyArray<Pieces>;
	/** Colors of the pieces, and the ones that replace the character's. */
	colors?: Palette;
	/** Skin in place of hair on the top of the head. */
	isBald?: boolean;
	/** Trousers up to the waist, in the colors of `d` and `D`. */
	hasTrousers?: boolean;
	/** Whether it is a child, a few rows shorter. */
	isChild?: boolean;
}

/** Reads a piece written in the letters of a figure. */
export function drawn(rows: Grid): Drawn {
	return Bitmap.parse(rows, { palettes: LETTERS }) as unknown as Drawn;
}

/** The same piece from the three sides. */
export function allAround(piece: Piece): Pieces {
	return { down: [piece], side: [piece], up: [piece] };
}
