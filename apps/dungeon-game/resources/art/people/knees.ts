/**
 * The folded legs of somebody on their knees, from every side, in the place of the ones they stand on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

/** The row the folded legs begin at in a standing figure, and how many rows the rest comes down. */
export const KNEELS = { from: 19, falls: 2 } as const;

/** The folded legs. */
export const KNEES = sidesOf({
	down: [KNEELS.from, ["..oabaaaaaabao..", ".okkkaAAAAakkko.", ".oooookkkkooooo."]],
	side: [KNEELS.from, ["...oabaaabaoo...", "..oookaAAakkko..", ".okkkoooookkko.."]],
	up: [KNEELS.from, ["..oabaaaaaabao..", ".okkkaAAAAakkko.", ".ooooooooooooo.."]],
});
