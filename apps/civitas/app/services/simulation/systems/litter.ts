/**
 * The litter system: once a month, at an hour clear of midnight's work, people's litter settles
 * on the streets, the habit moves, and the city pays for sweeping, bins and its campaign.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";

import { HOUR, MONTH } from "../calendar";
import { litterMonth } from "../litter";

/** The hour of a month's first day litter is settled. */
export const LITTER_HOUR = 13;

/** Settles a month of street litter and publishes it for the advisor and the map. */
export const litter: System = {
	name: "litter",
	interval: HOUR,
	owns: ["litter"],
	phases: {
		publish({ world }) {
			if (world.data.time % MONTH !== LITTER_HOUR * HOUR) return;
			world.report("litter", litterMonth(world));
		},
	},
};
