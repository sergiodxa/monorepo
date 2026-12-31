/**
 * The mage: a skeleton with a hood and a robe down to the floor, who carries a staff.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyLook } from "./look";

import { FACE } from "./mage/face";
import { STAFF } from "./mage/staff";
import { FRAMES } from "./mage/walk";

/** How the mage looks. */
export const MAGE_LOOK = {
	light: "#f0b8ff",
	face: FACE,
	walk: FRAMES,
	held: { staff: STAFF },
} as const satisfies AllyLook;
