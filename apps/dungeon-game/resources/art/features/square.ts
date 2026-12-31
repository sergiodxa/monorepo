/**
 * A square jaw wider than the usual one, which a beard then covers, from the front and from the side. It goes behind
 * the hair that falls on the face, with any hairstyle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

/** A square jaw. */
export const SQUARE = sidesOf({
	down: [11, [".osssessssessso.", ".osssssssssssso.", "..oSSssssssSSo.."]],
	side: [12, ["...oooSssssssso.", ".....ooSSsssSo.."]],
});
