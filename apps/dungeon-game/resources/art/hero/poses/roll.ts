/**
 * The legs of a character curled up in a roll, under their head. They are the same from every side.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Layer } from "../part";

import { sidesOf } from "../part";

/** The legs tucked in. */
const LEGS: Layer = [
	20,
	["..oabaaaaaabAo..", "..okkkoookkko...", "...oKKKooKKKo...", "....ooo..ooo...."],
];

/** The legs from each side. */
export const ROLL = sidesOf({ down: LEGS, side: LEGS, up: LEGS });
