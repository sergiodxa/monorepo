/**
 * A punch from every side, once with each fist: before the body, with the whole arm out, and over the shoulder. From
 * the side both are the same.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";

import { flip } from "../../sprite";

import { bodiesOf } from "./bodies";
import { FRONT_TOP, PLANTED, SIDE_PLANTED } from "./rows";

/** Toward the viewer, with the fist in front of the body. */
const FRONT: Grid = [
	...FRONT_TOP,
	"obToooobaaooTTTo",
	".ossssogyyggosso",
	"ossSssobaAabosSo",
	"osSSSSobaAabooo.",
	".ooooookookkko..",
	"...oKKKooKKKo...",
	"....ooo..ooo....",
];

/** To the side, with the whole arm out. */
const SIDE: Grid = [
	".....ottSSto....",
	"....obbbaaaoooo.",
	"...obbbaaaaTssso",
	"...oabaaaaaTsSSo",
	"....ogggggyoooo.",
	"...oabaaaao.....",
	...SIDE_PLANTED,
];

/** Away from the viewer, with the fist over the shoulder. */
const BACK: Grid = [
	"..oobbTTTTbbosso",
	".obbobbaaaaaTsso",
	"obaaAaaaaaaaaTo.",
	"oTTToaaaaaaAoo..",
	"ossoggggggggo...",
	".oooabaooabao...",
	...PLANTED,
];

/** The two punches. */
export const PUNCH = bodiesOf({
	down: [FRONT, flip(FRONT)],
	side: [SIDE, SIDE],
	up: [BACK, flip(BACK)],
});
