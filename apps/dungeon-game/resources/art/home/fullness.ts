/**
 * How full the pieces of a home that collect something can look.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** How full a bookcase can look, from empty to full. */
export const FULLNESS = [0, 1, 2, 3, 4] as const;

/** One of the looks of a bookcase. */
export type Fullness = (typeof FULLNESS)[number];
