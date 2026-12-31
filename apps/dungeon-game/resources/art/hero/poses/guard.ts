/**
 * A character behind their shield from every side, which is how they stand with the head a little lower.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { bodiesOf } from "./bodies";
import { WALK } from "./walk";

/** The body on guard. */
export const GUARD = bodiesOf({
	down: [WALK.frame("down 0")],
	side: [WALK.frame("side 0")],
	up: [WALK.frame("up 0")],
});
