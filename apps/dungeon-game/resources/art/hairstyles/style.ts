/**
 * What a hairstyle is made of. The head under it is part of the drawing, since each haircut leaves other parts of
 * the face, the ears and the neck in sight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Sides } from "../hero/part";

/** A hairstyle: the head from each side, and the hair that hangs over the body. */
export interface Style {
	head: Sides;
	hang?: Sides;
}
