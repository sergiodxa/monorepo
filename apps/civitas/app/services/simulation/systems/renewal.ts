/**
 * Renewal: at each month's close, lists the public buildings worth renovating to the current
 * era's technologies for the player to approve, and renovates them at once for a government whose
 * automatic renewal policy is in force and whose treasury can pay.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";

import { MONTH } from "../calendar";
import { renewalCandidates } from "../renewal";

/** Runs monthly as money settles, after reliability has worn and repaired the month's assets. */
export const renewal: System = {
	name: "renewal",
	interval: MONTH,
	owns: [],
	phases: {
		settle(ctx) {
			let { world } = ctx;
			let listed = [];
			for (let candidate of renewalCandidates(world)) {
				let government = world.data.governments[candidate.government];
				let automatic = government?.policies["asset-renewal"]?.policy === "asset-renewal/automatic";
				if (!automatic) {
					listed.push(candidate);
					continue;
				}
				ctx.request("construction", { kind: "renovate", building: candidate.building });
			}
			world.report("renewal", listed);
		},
	},
};
