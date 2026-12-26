/**
 * What necromancy does: every spell calls somebody who rises where the character aims.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Crafts } from "../crafts";

import { calling } from "../../craft";

/** What the branch of necromancy does. */
export const NECROMANCY: Crafts<"necromancy"> = {
	spells: {
		"skeleton-warrior": calling("warrior"),
		"skeleton-archer": calling("archer"),
		"skeleton-mage": calling("mage"),
		"raise-fallen": calling("raised"),
	},
	zones: {},
	falls: {},
};
