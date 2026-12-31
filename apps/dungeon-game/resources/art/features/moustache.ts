/**
 * A moustache, over the lip, from the front and from the side.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

import type { Whiskers } from "./whiskers";

/** A moustache. */
export const MOUSTACHE: Whiskers = {
	head: sidesOf({
		down: [11, ["......hHHh......", "....HhhHHhhH...."]],
		side: [11, ["...........hh...", ".........HhhhH.."]],
	}),
};
