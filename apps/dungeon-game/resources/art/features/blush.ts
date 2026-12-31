/**
 * The blush of a face, from the front and from the side: over the cheeks, or above a beard that covers them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

/** Blush over the cheeks. */
export const BLUSH = sidesOf({
	down: [12, ["...JJ......JJ..."]],
	side: [12, [".........JJ....."]],
});

/** What shows of it above a beard. */
export const HIGH_BLUSH = sidesOf({
	down: [11, ["...J........J..."]],
	side: [11, [".........J......"]],
});
