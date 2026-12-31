/**
 * Pointed ears that come out of any hairstyle, from every side.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

/** Pointed ears. */
export const POINTED_EARS = sidesOf({
	down: [8, ["o..............o", "so............os", "oss..........sso", ".oS..........So."]],
	side: [
		7,
		[
			"...o............",
			"...oso..........",
			"....osso........",
			".....osS........",
			"......oS........",
		],
	],
	up: [8, ["o..............o", "so............os", "oss..........sso", ".oS..........So."]],
});
