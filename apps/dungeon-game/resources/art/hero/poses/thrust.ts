/**
 * A thrust from every side: the hand held back, and then the arm out as in a punch.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { bodiesOf } from "./bodies";
import { PUNCH } from "./punch";
import { BACK_TOP, FRONT_TOP, SIDE_PLANTED, WIDE_LEGS } from "./rows";

/** The two moments of a thrust. */
export const THRUST = bodiesOf({
	down: [
		[
			...FRONT_TOP,
			"oTTTooabbaooTTTo",
			"ossogggyygggosso",
			"oSsoabaAAabaosSo",
			".ooabaaAAaabooo.",
			...WIDE_LEGS,
		],
		PUNCH.frame("down 0"),
	],
	side: [
		[
			".....ottSSto....",
			"....obbbaaaAo...",
			"....oabbaaaAo...",
			"....oabaaoAAo...",
			"...ossogggyyo...",
			"...oSsoabaaAo...",
			...SIDE_PLANTED,
		],
		PUNCH.frame("side 0"),
	],
	up: [
		[
			...BACK_TOP,
			"oTTToaaaaaAoTTTo",
			"ossoggggggggosso",
			"oSsoabaooabaosSo",
			".ooabaaAAaabooo.",
			...WIDE_LEGS,
		],
		PUNCH.frame("up 0"),
	],
});
