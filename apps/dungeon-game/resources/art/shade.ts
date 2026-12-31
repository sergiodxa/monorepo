/**
 * The shape of a thing in one color, for the places that show something the character does not have.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Art, Plate } from "./bitmap";

import { flatOf } from "./bitmap";

/** The color of the shape. */
const SHADE = "#2c3468";

/** The shapes already made, which stay for as long as the drawing does. */
const SHAPES = new WeakMap<Art, Plate>();

/** The shape of a drawing, made once so a window that shows it again gets the same one. */
export function shadeOf(art: Art): Plate {
	let shape = SHAPES.get(art) ?? { bitmap: flatOf(art).silhouette(SHADE) };
	SHAPES.set(art, shape);
	return shape;
}
