/**
 * The weekly legislature system: each chamber holds a session that votes every pending bill,
 * after residents' approval for the month is on record, so opposition blocs vote on it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";

import { WEEK } from "../calendar";
import { holdSession } from "../legislature";

/**
 * Writes the bills it votes; a passed bill applies its command, which writes what that command
 * writes when the executive issues it.
 */
export const legislature: System = {
	name: "legislature",
	interval: WEEK,
	owns: ["bills"],
	phases: {
		respond({ world }) {
			holdSession(world);
		},
	},
};
