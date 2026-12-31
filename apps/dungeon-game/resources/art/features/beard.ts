/**
 * A full beard, from the ears to under the chin, from the front and from the side, with another drawing for a face
 * with a square jaw. What hangs goes over the body and behind the hands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

import type { Whiskers } from "./whiskers";

/** A full beard. */
export const BEARD: Whiskers = {
	head: sidesOf({
		down: [10, ["..h..........h..", "..hh........hH..", "..ohhhHHHHhhho..", "...ohhhhhhhHo..."]],
		side: [10, [".......h........", ".......hh.......", "......ohhhhHHH..", ".......ohhhhHo.."]],
	}),
	wide: sidesOf({
		down: [10, ["..h..........h..", "..hh........hH..", ".ohhhhHHHHhhhHo.", "..ohhhhhhhhhHo.."]],
		side: [10, [".......h........", ".......hh.......", "......ohhhhHHHo.", ".......ohhhhHo.."]],
	}),
	below: sidesOf({
		down: [14, ["....oHhhhHHo....", ".....oooooo....."]],
		side: [14, ["........oHHHo...", ".........ooo...."]],
	}),
};
