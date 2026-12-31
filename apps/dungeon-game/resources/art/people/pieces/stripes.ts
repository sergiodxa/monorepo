/**
 * The stripes of a sailor's shirt. It goes over the clothes of anybody in the town, placed from the upper left
 * corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** The stripes of a sailor's shirt. */
export const STRIPES: Pieces = {
	down: [{ row: 15, bitmap: drawn(["....qq....qq....", "................", ".....qqqqqq....."]) }],
	side: [{ row: 15, bitmap: drawn(["........qqqq....", "................", ".........qqq...."]) }],
	up: [{ row: 15, bitmap: drawn(["....qqqqqqqq....", "................", ".....qqqqqq....."]) }],
};
