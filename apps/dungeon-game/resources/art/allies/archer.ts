/**
 * The archer: a skeleton with a hat with a feather and a bow of bone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyLook } from "./look";

import { ARROW } from "./archer/arrow";
import { BOW } from "./archer/bow";
import { FACE } from "./archer/face";
import { FRAMES } from "./archer/walk";

/** How the archer looks. */
export const ARCHER_LOOK = {
	light: "#d8f078",
	face: FACE,
	walk: FRAMES,
	held: {
		bow: BOW.frame("rest"),
		bowHalf: BOW.frame("half"),
		bowFull: BOW.frame("full"),
		arrow: ARROW,
	},
} as const satisfies AllyLook;
