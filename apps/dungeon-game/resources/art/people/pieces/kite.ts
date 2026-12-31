/**
 * The kite, on the back. It goes over the clothes of anybody in the town, placed from the upper left corner of their
 * figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A kite with a cross of two colors, and the ribbon it flies with. */
const KITE_CLOTH = drawn([
	".....oo......",
	"....otwo.....",
	"...ottwwo....",
	"..otttwwwo...",
	".ottttwwwwo..",
	"ottttTwwwwwo.",
	".owwwwTttto..",
	"..owwwTtto...",
	"...owwTto....",
	"....owTo.....",
	".....oo......",
	".....f.......",
	"....f........",
	".....f.......",
	"......f......",
	".....f.......",
]);

/** The kite, on the back. */
export const KITE: Pieces = {
	down: [{ row: 1, column: 9, behind: true, bitmap: KITE_CLOTH }],
	side: [{ row: 6, column: -4, behind: true, bitmap: KITE_CLOTH }],
	up: [{ row: 7, column: 2, bitmap: KITE_CLOTH }],
};
