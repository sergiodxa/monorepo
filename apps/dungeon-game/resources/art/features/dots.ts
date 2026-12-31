/**
 * Dots for eyes two dark pixels without any white, from the front and from the side. They go behind the hair that
 * falls on the face, with any hairstyle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

/** Dots for eyes. */
export const DOTS = sidesOf({
	down: [10, ["....so....os....", "....so....os...."]],
	side: [10, ["...........os...", "...........os..."]],
});
