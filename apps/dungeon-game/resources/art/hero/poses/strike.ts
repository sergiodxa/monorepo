/**
 * The cut of a sword from every side, once with each hand. From the side both are the same.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";

import { flip } from "../../sprite";

import { bodiesOf } from "./bodies";
import { PLANTED, SIDE_PLANTED, WIDE_LEGS } from "./rows";

/** A cut, from the front. */
const FRONT: Grid = [
	"..oottoSSottoo..",
	".obbobtootaobbo.",
	"obaaAobbaoAaaaAo",
	"oTTTobbaaoaaTTo.",
	".oooogggyossoo..",
	"...oabaaoSso....",
	"..oabaaAAooabo..",
	...WIDE_LEGS,
];

/** A cut, from the side. */
const SIDE: Grid = [
	".....ottSSto....",
	"....obbbaaaao...",
	"....ooabbaaaooo.",
	"....oabaabaaTsso",
	"....oggggyoAAsSo",
	"...oabaaaaoooo..",
	...SIDE_PLANTED,
];

/** A cut, from behind. */
const BACK: Grid = [
	"..oobbTTTTbboo..",
	".obbobbaaaobbsso",
	"obaaAaaaaaaaaSso",
	"oTTToaaaaaaAooo.",
	"ossoggggggggo...",
	".oooabaooabao...",
	...PLANTED,
];

/** The two cuts. */
export const STRIKE = bodiesOf({
	down: [FRONT, flip(FRONT)],
	side: [SIDE, SIDE],
	up: [BACK, flip(BACK)],
});
