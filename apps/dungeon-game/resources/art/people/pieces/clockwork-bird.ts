/**
 * The brass bird, on a shoulder. It goes over the clothes of anybody in the town, placed from the upper left corner
 * of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A bird of brass with its key in the back, looking to the left. */
const BRASS_BIRD = drawn([
	"..ooo....",
	".ojjJo...",
	"xojjJo.o.",
	".ojjjJoxo",
	".ojJjjJo.",
	"..ojjJJJo",
	"...ooJoJo",
	"....x.x.o",
]);

/** The brass bird, on a shoulder. */
export const CLOCKWORK_BIRD: Pieces = {
	down: [{ row: 6, column: 13, bitmap: BRASS_BIRD.flipX() }],
	side: [{ row: 6, column: -3, bitmap: BRASS_BIRD.flipX() }],
	up: [{ row: 6, column: -6, bitmap: BRASS_BIRD }],
};
