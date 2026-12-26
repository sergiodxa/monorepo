/**
 * What nature does: every spell calls an animal, which comes where the character aims.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Crafts } from "../crafts";

import { calling } from "../../craft";

/** What the branch of nature does. */
export const NATURE: Crafts<"nature"> = {
	spells: {
		wolf: calling("wolf"),
		hawk: calling("hawk"),
		bear: calling("bear"),
		"white-stag": calling("stag"),
	},
	zones: {},
	falls: {},
};
