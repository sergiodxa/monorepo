/**
 * A long skirt, which goes over the legs of anybody in the town. Its shoes take a step with each one of the walk,
 * and from the side it clears the legs that would show behind it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Piece, Pieces } from "../costume";

import { drawn } from "../costume";

/** The rows that stay the same from the front and from behind. */
const CLOTH = [".oobaabaaabaAoo.", "..obaabaaabaAo..", "..oAAaAAAaAAAo.."];

/** From the front and from behind. */
const FRONT: Piece = {
	row: 20,
	bitmap: drawn([...CLOTH, "...ookkookkoo..."]),
	steps: [drawn([...CLOTH, "...ookkoooooo..."]), drawn([...CLOTH, "...oooooookkoo.."])],
};

/** The rows that stay the same from the side. */
const SIDE_CLOTH = ["....oabaabaAo...", "...oabaaabaaAo..", "...oAAaAAAaAAo.."];

/** From the side. */
const SIDE: Piece = {
	row: 20,
	bitmap: drawn([...SIDE_CLOTH, "....oookkkkoo..."]),
	steps: [drawn([...SIDE_CLOTH, "...ookkoookkoo.."]), drawn([...SIDE_CLOTH, "....ookkokkoo..."])],
	clears: { x: 1, y: 1, width: 2, height: 2 },
};

/** A long skirt. */
export const LONG_SKIRT: Pieces = { down: [FRONT], side: [SIDE], up: [FRONT] };
