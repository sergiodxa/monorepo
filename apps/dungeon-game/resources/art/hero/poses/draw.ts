/**
 * A bow from every side: one hand out with it and the other at the chest with its string, and the string just let go
 * with its hand thrown back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { bodiesOf } from "./bodies";
import { BACK_HEAVED, FRONT_TOP, SIDE_PLANTED, WIDE_LEGS } from "./rows";

/** The two moments of a shot. */
export const DRAW = bodiesOf({
	down: [
		[
			...FRONT_TOP,
			"obaTToossooTTAo.",
			".oaToogSSgooTAo.",
			"..ooTossssoToo..",
			"..oabosSSsobao..",
			...WIDE_LEGS,
		],
		[
			...FRONT_TOP,
			"osToaobbaaoTTAo.",
			"oSSogggyyggoTAo.",
			".oooToossooToo..",
			"..oabosSSsobao..",
			...WIDE_LEGS,
		],
	],
	side: [
		[
			".....ottSSto....",
			"...ooobbaaaoooo.",
			"..obbTTssoaTTsso",
			"..oAaaoSSoaTTSSo",
			"...oogggggyoooo.",
			"...oabaaaao.....",
			...SIDE_PLANTED,
		],
		[
			".....ottSSto....",
			"..oooobbaaaoooo.",
			".ossTTbbaaaTTsso",
			".oSSooabaaaTTSSo",
			"..ooogggggyoooo.",
			"...oabaaaao.....",
			...SIDE_PLANTED,
		],
	],
	up: [BACK_HEAVED, BACK_HEAVED],
});
