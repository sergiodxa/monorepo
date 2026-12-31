/**
 * A straw hat with a wide brim. It goes over the clothes of anybody in the town, placed from the upper left corner
 * of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { allAround, drawn } from "../costume";

/** A straw hat with a wide brim. */
export const STRAW_HAT = allAround({
	row: -2,
	column: -2,
	bobs: true,
	bitmap: drawn([
		"......oooooooo......",
		".....ozzzzzzzZo.....",
		"....ozzzzzzzzzZo....",
		"....ozzzzzzzzzZo....",
		"....oxxxxxxxxXXo....",
		".ooozzzzzzzzzzzzooo.",
		"ozzzzzzzzzzzzzzzzzZo",
		".ooZZZZZZZZZZZZZZoo.",
		"...oooooooooooooo...",
	]),
});
