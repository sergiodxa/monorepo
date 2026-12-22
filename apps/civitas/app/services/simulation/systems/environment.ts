/**
 * The environment system: each day it brings the air and noise fields up to date with the
 * sources that changed, so the cost follows what changed that day, and at each month's start it
 * reports the exposure residents live with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";

import { DAY, MONTH } from "../calendar";
import { pollutionOf, populationExposure } from "../pollution";

/**
 * Runs daily in `settle`, after service and extraction, so the day's operation decides what each
 * source emits. The monthly exposure is absent while nobody lives in the city.
 */
export const environment: System = {
	name: "environment",
	interval: DAY,
	owns: ["stats.exposure"],
	phases: {
		settle({ world }) {
			pollutionOf(world);
			if (world.data.time % MONTH !== 0) return;
			let exposure = populationExposure(world);
			if (exposure === null) delete world.data.stats.exposure;
			else world.data.stats.exposure = exposure;
		},
	},
};
