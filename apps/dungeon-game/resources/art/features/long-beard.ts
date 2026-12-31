/**
 * A long beard, down to the chest, from the front and from the side, with another drawing for a face with a square
 * jaw. What hangs goes over the body and behind the hands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

import type { Whiskers } from "./whiskers";

/** A long beard. */
export const LONG_BEARD: Whiskers = {
	head: sidesOf({
		down: [10, ["..h..........h..", "..hh........hH..", "..ohhhHHHHhhho..", "...ohlhhhhhHo..."]],
		side: [10, [".......h........", ".......hh.......", "......ohhhhHHH..", ".......ohlhhHo.."]],
	}),
	wide: sidesOf({
		down: [10, ["..h..........h..", "..hh........hH..", ".ohhhhHHHHhhhHo.", "..ohhlhhhhhhHo.."]],
		side: [10, [".......h........", ".......hh.......", "......ohhhhHHHo.", ".......ohlhhHo.."]],
	}),
	below: sidesOf({
		down: [
			14,
			[
				"...ohlhhhhhHo...",
				"....ohhhhhHo....",
				"....oHhhhHHo....",
				".....oHhHHo.....",
				"......ooHo......",
				"........o.......",
			],
		],
		side: [
			14,
			[
				".......ohlhhHo..",
				"........ohhhHo..",
				"........oHhHo...",
				".........oHHo...",
				"..........oo....",
			],
		],
	}),
};
