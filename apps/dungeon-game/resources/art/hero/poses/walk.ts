/**
 * The walk of a character from every side: standing, a step, standing again and the other step. From the side each
 * step has the other arm forward.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";

import { flip } from "../../sprite";

import { bodiesOf } from "./bodies";
import { BACK_TOP, FRONT_TOP } from "./rows";

/** Standing, from the front. */
const FRONT_IDLE: Grid = [
	...FRONT_TOP,
	"oTTTooabbaooTTTo",
	"ossogggyygggosso",
	"oSsoabaAAabaosSo",
	".oooabaAAabaooo.",
	"...okkkookkko...",
	"...oKKKooKKKo...",
	"....ooo..ooo....",
];

/** Mid-step, from the front. */
const FRONT_STEP: Grid = [
	...FRONT_TOP,
	"oTTTooabbaooosso",
	"ossogggyygggoSso",
	"oSsoabaAAabaooo.",
	".oookkkAAabao...",
	"...oKKKookkko...",
	"....oooooKKKo...",
	".........ooo....",
];

/** Standing, from the side. */
const SIDE_IDLE: Grid = [
	".....ottSSto....",
	"....obbbaaaAo...",
	"....oabbaaaAo...",
	"....oabaaoAAo...",
	"....ogossoggyo..",
	"....oaoSsoaaAo..",
	"....oabooabaAo..",
	".....okkkkko....",
	".....oKKKKKKo...",
	"......oooooo....",
];

/** Standing, from behind. */
const BACK_IDLE: Grid = [
	...BACK_TOP,
	"oTTToaaaaaAoTTTo",
	"ossoggggggggosso",
	"oSsoabaooabaosSo",
	".oooabaAAabaooo.",
	"...okkkookkko...",
	"...oKKKooKKKo...",
	"....ooo..ooo....",
];

/** Mid-step, from behind. */
const BACK_STEP: Grid = [
	...BACK_TOP,
	"oTTToaaaaaAoosso",
	"ossoggggggggoSso",
	"oSsoabaooabaooo.",
	".oookkkAAabao...",
	"...oKKKookkko...",
	"....oooooKKKo...",
	".........ooo....",
];

/** The four moments of the walk. */
export const WALK = bodiesOf({
	down: [FRONT_IDLE, FRONT_STEP, FRONT_IDLE, flip(FRONT_STEP)],
	side: [
		SIDE_IDLE,
		[
			".....ottSSto....",
			"....obbbaaaAo...",
			"....oabbaaaAo...",
			"....oabaaoAAo...",
			"....ogggyossSo..",
			"....oabaaoSSo...",
			"...oabaaabaaAo..",
			"..okkoo.okkko...",
			"..oKKo..oKKKo...",
			"...oo....oooo...",
		],
		SIDE_IDLE,
		[
			".....ottSSto....",
			"....obbbaaaAo...",
			"....oabbaaaAo...",
			"....oabaaoAAo...",
			"...ossogggyyo...",
			"...oSsoabaaAo...",
			"...oabaaabaaAo..",
			"..okkoo.okkko...",
			"..oKKo..oKKKo...",
			"...oo....oooo...",
		],
	],
	up: [BACK_IDLE, BACK_STEP, BACK_IDLE, flip(BACK_STEP)],
});
