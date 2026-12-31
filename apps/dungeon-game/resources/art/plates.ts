/**
 * Takes a list of bitmaps to what the menus and the floor show, which is the same object every time it is asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Plate } from "./bitmap";

/** Every bitmap of a list ready to show, by the same names. */
export function platesOf<Name extends string>(
	bitmaps: Readonly<Record<Name, Bitmap<any, any>>>,
): Readonly<Record<Name, Plate>> {
	let plates = Object.entries<Bitmap<any, any>>(bitmaps).map(([name, bitmap]) => [
		name,
		{ bitmap },
	]);
	return Object.fromEntries(plates) as Record<Name, Plate>;
}
