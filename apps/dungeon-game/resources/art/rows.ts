/**
 * Hands a bitmap to the code that still puts drawings together as rows of keys. The key of each color is its name,
 * so it is for bitmaps whose colors are named with a letter.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Art } from "./bitmap";
import type { Drawing } from "./item";

import { colorsOf, rowsOf } from "./bitmap";

/** The rows already read of each bitmap. */
const READ = new WeakMap<Bitmap<any, any>, Drawing>();

/** Something to show as rows, read once so asking again gives the same drawing. */
export function asRows(art: Art): Drawing {
	if (!("bitmap" in art)) return art;
	let known = READ.get(art.bitmap);
	if (known !== undefined) return known;
	let keys = Object.fromEntries(Object.keys(art.bitmap.colors).map((name) => [name, name]));
	let read: Drawing = {
		grid: rowsOf(art.bitmap, keys),
		palette: colorsOf(art.bitmap, keys),
		...(art.detail === undefined ? {} : { detail: art.detail }),
	};
	READ.set(art.bitmap, read);
	return read;
}
