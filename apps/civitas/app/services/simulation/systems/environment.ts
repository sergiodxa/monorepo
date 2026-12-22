/**
 * The environment system: each day it brings the air and noise fields up to date with the
 * sources that changed, through a month's last day spreads the air for the next month's wind,
 * and at each month's start reports the exposure residents live with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";

import { DAY, HOUR, MONTH } from "../calendar";
import { pollutionOf, populationExposure, turnAir } from "../pollution";

/**
 * Runs hourly in `settle`, after service and extraction, so the day's operation decides what each
 * source emits. The monthly exposure is absent while nobody lives in the city.
 */
export const environment: System = {
	name: "environment",
	interval: HOUR,
	owns: ["stats.exposure"],
	phases: {
		settle({ world }) {
			turnAir(world);
			if (world.data.time % DAY !== 0) return;
			pollutionOf(world);
			if (world.data.time % MONTH !== 0) return;
			let exposure = populationExposure(world);
			if (exposure === null) delete world.data.stats.exposure;
			else world.data.stats.exposure = exposure;
		},
	},
};
