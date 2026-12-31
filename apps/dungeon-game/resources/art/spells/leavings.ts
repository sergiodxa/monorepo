/**
 * What a breath leaves on the floor for a while: a puddle, frost, a pool of shadow and sprouts that grab the feet.
 * Each is drawn for the circle a blow is drawn for and grows with what left it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "./effect";

import { frost } from "./leavings/frost";
import { puddle } from "./leavings/puddle";
import { shade } from "./leavings/shade";
import { sprouts } from "./leavings/sprouts";

/** What stays on the floor, by its kind. */
export const LEFT_BEHIND = {
	puddle,
	frost,
	shade,
	sprouts,
} as const satisfies Readonly<Record<string, Animation>>;
