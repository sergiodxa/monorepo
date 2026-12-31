/**
 * Something heavy swung with both hands, from every side: raised over the right shoulder, both arms out in front
 * halfway through, and low against the ground.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { bodiesOf } from "./bodies";
import { BACK_HEAVED, FRONT_TOP, PLANTED, SIDE_PLANTED, WIDE_LEGS } from "./rows";

/** The three moments of a heavy swing. */
export const HEAVE = bodiesOf({
	down: [
		[
			".ossottSSottoo..",
			"oTSsobtootaobbo.",
			"obTossTTbaaoaAo.",
			".obooSSooaaaAoo.",
			"..oogggyygggo...",
			"...oabaaaabao...",
			...PLANTED,
		],
		[
			...FRONT_TOP,
			".obaTTobboTTaAo.",
			"..oobTssssTAoo..",
			"...ooosSSsooo...",
			"..oabaoooobabo..",
			...WIDE_LEGS,
		],
		[
			...FRONT_TOP,
			".obaAobbaaoAaAo.",
			".oobTTgyygTTAoo.",
			"..ooTTssssTToo..",
			"..oabosSSsobao..",
			...WIDE_LEGS,
		],
	],
	side: [
		[
			".....ottSSto....",
			"....obbaaaToo...",
			"....obbaTTsso...",
			"....oabaaoSSo...",
			"....ogggggyoo...",
			"...oabaaaao.....",
			...SIDE_PLANTED,
		],
		[
			".....ottSSto....",
			"....obbbaaaoo...",
			"....obbbaaTTsso.",
			"....oabaaTTsSSo.",
			"....oggggyoooo..",
			"...oabaaaao.....",
			...SIDE_PLANTED,
		],
		[
			".....ottSSto....",
			"....obbbaaaAo...",
			"....oabbaaaAo...",
			"....oabaaTTAo...",
			"....oggggoTTso..",
			"...oabaaaaosSSo.",
			"..oabaaAoabooo..",
			".okkoo...okkko..",
			".oKKo....oKKKo..",
			"..oo......oooo..",
		],
	],
	up: [
		[
			"..oobbTTTTbbosso",
			".obbobbaaaaaSSso",
			"obaaAaaaaaaAooo.",
			".oTTaaaaaaaAo...",
			"..oogggggggo....",
			"...oabaooabao...",
			...PLANTED,
		],
		BACK_HEAVED,
		BACK_HEAVED,
	],
});
