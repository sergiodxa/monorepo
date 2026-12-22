/**
 * The sanitation system: at noon on each month's first day it reads how residents drain, on
 * sewers or cesspits, how many live beside an overflowing cesspit, and what reaches the water
 * raw, so care and the advisors weigh a month's sanitation.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";

import { HOUR, MONTH } from "../calendar";
import { sanitationModelled, sanitationStats } from "../sewerage";

/** The hour of a month's first day the sanitation is read, away from midnight's daily work. */
export const SANITATION_HOUR = 12;

/**
 * Runs hourly in `publish` and reads once a month, at `SANITATION_HOUR` on its first day, so the
 * month's solve shares no tick with the daily systems. A game without sanitation keeps none.
 */
export const sanitation: System = {
	name: "sanitation",
	interval: HOUR,
	owns: ["stats.sanitation"],
	phases: {
		publish({ world }) {
			if (world.data.time % MONTH !== SANITATION_HOUR * HOUR) return;
			if (!sanitationModelled(world)) {
				delete world.data.stats.sanitation;
				return;
			}
			world.data.stats.sanitation = sanitationStats(world);
		},
	},
};
