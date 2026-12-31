/**
 * An alchemist's pointed hat, bent at its tip, with a buckle on its band. It goes over the clothes of anybody in the
 * town, placed from the upper left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Piece, Pieces } from "../costume";

import { drawn } from "../costume";

/** An alchemist's pointed hat, bent at its tip, with a buckle on its band. */
export const POINTED_HAT: Pieces = (() => {
	let hat = (buckle: string): Piece => ({
		row: -4,
		column: -2,
		bobs: true,
		bitmap: drawn([
			"..........oooo......",
			"........oozzzZo.....",
			".......ozzzooZZo....",
			"......ozzzzZo.oo....",
			".....ozzzzzzZo......",
			".....ozzzzzzZZo.....",
			"....ozzzzzzzzZo.....",
			`....oxxxx${buckle}xxXXo....`,
			".ooozzzzzzzzzzzzooo.",
			"ozzzzzzzzzzzzzzzzZZo",
			".ooZZZZZZZZZZZZZZoo.",
			"...oooooooooooooo...",
		]),
	});
	return { down: [hat("GG")], side: [hat("xx")], up: [hat("xx")] };
})();
