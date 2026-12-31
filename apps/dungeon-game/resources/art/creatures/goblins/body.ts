/**
 * What both goblins share. Shared by the drawings of the goblins.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../figure";

export const FRAME = { width: 44, height: 40 } as const;

export const FEET: Point = [22, 33];

/** What both goblins share. */
export const BODY = {
	x: FEET[0],
	feet: FEET[1],
	leg: { length: 5, width: 1.7, apart: 2.6, tones: "bc", foot: "kK" },
	torso: { width: 5, height: 4.4, tones: "def" },
	arm: { length: 6.5, width: 1.5, tones: "abc", hand: "ab" },
	neck: 5.6,
} as const;
