/**
 * A patch over one eye, with its strap over the hair all around the head. It goes with any face and any hairstyle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

/** A patch over one eye. */
export const PATCH = sidesOf({
	down: [
		8,
		[
			"...oo...........",
			".....oooo.......",
			".........oooo...",
			".........oooo...",
			"..........oo....",
		],
	],
	side: [
		8,
		[
			"....oo..........",
			"......ooo.......",
			".........oooo...",
			"..........ooo...",
			"...........o....",
		],
	],
	up: [
		7,
		[
			"............oo..",
			".........ooo....",
			"......ooo.......",
			"...ooo..........",
			".oo.............",
		],
	],
});
