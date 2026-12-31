/**
 * A goatee, which hangs a little under the chin, from the front and from the side. What hangs goes over the body and
 * behind the hands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

import type { Whiskers } from "./whiskers";

/** A goatee. */
export const GOATEE: Whiskers = {
	head: sidesOf({
		down: [12, [".....HhhhhH.....", ".....ohhhHo....."]],
		side: [12, ["..........hhhH..", ".........ohhHo.."]],
	}),
	below: sidesOf({ down: [14, ["......oooo......"]], side: [14, ["..........oo...."]] }),
};
