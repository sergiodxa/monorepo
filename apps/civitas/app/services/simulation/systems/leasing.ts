/**
 * Leasing: at each month's close the land owner collects ground rent and settles the leases that
 * have run their term, renewing those the settings allow and returning the rest to the
 * government with the buildings on it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";

import { MONTH } from "../calendar";

/** Runs monthly while money settles, so ground rent lands in the month it is owed. */
export const leasing: System = {
	name: "leasing",
	interval: MONTH,
	owns: [],
	phases: {
		settle(ctx) {
			ctx.request("land", { kind: "close-month" });
		},
	},
};
