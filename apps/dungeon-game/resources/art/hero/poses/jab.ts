/**
 * Two fists from every side: one, the other, and the body under an uppercut, whose arm is a drawing of its own that
 * passes before the face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { bodiesOf } from "./bodies";
import { PUNCH } from "./punch";
import { BACK_TOP, FRONT_TOP, SIDE_PLANTED, WIDE_LEGS } from "./rows";

/** The three blows, one after the other. */
export const JAB = bodiesOf({
	down: [
		PUNCH.frame("down 0"),
		PUNCH.frame("down 1"),
		[
			...FRONT_TOP,
			".ooooabbaaoTTTo.",
			"..ogggyyggoosso.",
			"...oabaAaboSso..",
			"..oabaaAAaaoo...",
			...WIDE_LEGS,
		],
	],
	side: [
		PUNCH.frame("side 0"),
		[
			".....ottSSto....",
			"....obbaaaaoooo.",
			"....obbbaaaATsso",
			"....oabbaaAoSSSo",
			"....ogossoyoooo.",
			"...oaboSSoao....",
			...SIDE_PLANTED,
		],
		[
			".....ottSSto....",
			"....obbbaaaTAo..",
			"....oabbaaaAo...",
			"....oabaaaAo....",
			"....ogggggyo....",
			"...oabaaaao.....",
			...SIDE_PLANTED,
		],
	],
	up: [
		PUNCH.frame("up 0"),
		PUNCH.frame("up 1"),
		[
			...BACK_TOP,
			".oTTToaaaaAoooo.",
			".ossoggggggo....",
			"..oSsoabaabao...",
			"...ooabaAAabo...",
			...WIDE_LEGS,
		],
	],
});
