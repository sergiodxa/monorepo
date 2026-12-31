/**
 * What facial hair is made of: what covers the face, and what hangs from it over the body, in the colors of the
 * hair.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Sides } from "../hero/part";

/** Facial hair. */
export interface Whiskers {
	head: Sides;
	/** What covers a wide jaw, for the ones that reach its edge. */
	wide?: Sides;
	below?: Sides;
}
