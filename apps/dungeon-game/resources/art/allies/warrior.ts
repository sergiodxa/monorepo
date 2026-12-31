/**
 * The warrior: a skeleton with a plume and a tabard, who carries a sword and a shield.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyLook } from "./look";

import { BLADE } from "./warrior/blade";
import { FACE } from "./warrior/face";
import { SHIELD } from "./warrior/shield";
import { FRAMES } from "./warrior/walk";

/** How the warrior looks. */
export const WARRIOR_LOOK = {
	light: "#c0ffe8",
	face: FACE,
	walk: FRAMES,
	held: { blade: BLADE, shield: SHIELD },
} as const satisfies AllyLook;
