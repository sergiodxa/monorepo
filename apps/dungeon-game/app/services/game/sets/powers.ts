/**
 * What each set does while every one of its pieces is worn, written as the power of a piece with a name, so the
 * fight runs both in the same way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { NamedPower } from "../named/powers";

import type { SetId } from "./kinds";

import { DRAGON_POWERS, GOD_POWERS, KING_POWERS, QUEEN_POWER } from "./balance";

/** The power of each set, complete. */
export const SET_POWERS: Readonly<Record<SetId, NamedPower>> = {
	...KING_POWERS,
	...DRAGON_POWERS,
	...GOD_POWERS,
	tiamat: QUEEN_POWER,
};
