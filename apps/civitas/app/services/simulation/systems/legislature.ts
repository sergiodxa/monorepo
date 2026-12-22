/**
 * The weekly legislature system: each chamber holds any election that is due, then a session
 * that votes every pending bill with the seats as they now stand, then the opposition's own
 * business, all reading residents' approval as last recorded.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";

import { WEEK } from "../calendar";
import { holdElections } from "../elections";
import { holdSession } from "../legislature";
import { holdOppositionBusiness } from "../opposition";

/**
 * Writes the bills it votes; a passed bill applies its command, which writes what that command
 * writes when the executive issues it.
 */
export const legislature: System = {
	name: "legislature",
	interval: WEEK,
	owns: ["bills", "chambers"],
	phases: {
		respond({ world }) {
			holdElections(world);
			holdSession(world);
			holdOppositionBusiness(world);
		},
	},
};
