/**
 * The sanitation system: at noon each day it moves the river's quality on, and on each month's
 * first day it reads how residents drain, who lives beside an overflowing cesspit and what
 * reaches the water raw, so care and the advisors weigh a month's sanitation.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";

import { DAY, HOUR, MONTH } from "../calendar";
import { enteringBod } from "../river-basin";
import { cleaningFouled, riverDay, riverReport, riversideCare } from "../river-quality";
import { rubbishDay } from "../river-rubbish";
import { noteOverflow, sanitationModelled, sanitationStats } from "../sewerage";

/** The hour of a month's first day the sanitation is read, away from midnight's daily work. */
export const SANITATION_HOUR = 12;

/**
 * Runs hourly in `publish`: at `SANITATION_HOUR` each day it moves the river on and notes which
 * cesspits overflow, and on a month's
 * first day reads how residents drain, so neither shares a tick with midnight's daily systems.
 * A game without sanitation keeps neither.
 */
export const sanitation: System = {
	name: "sanitation",
	interval: HOUR,
	owns: ["stats.sanitation", "riverQuality", "sanitationOverflow"],
	phases: {
		publish({ world }) {
			if (world.data.time % DAY !== SANITATION_HOUR * HOUR) return;
			riverDay(world);
			rubbishDay(world);
			world.report("riverQuality", riverReport(world));
			if (sanitationModelled(world)) noteOverflow(world);
			else delete world.data.sanitationOverflow;
			if (world.data.time % MONTH !== SANITATION_HOUR * HOUR) return;
			if (!sanitationModelled(world)) {
				delete world.data.stats.sanitation;
				return;
			}
			let river = riversideCare(world);
			world.data.stats.sanitation = {
				...sanitationStats(world),
				riverside: river.risk,
				drinkers: river.drinkers,
				drinkersWorst: river.worst,
				riverMood: river.mood,
				...(world.data.riverQuality === undefined ? {} : { entering: enteringBod(world) }),
			};
			let fouled = cleaningFouled(world);
			if (fouled !== null) world.data.stats.sanitation.cleaningFouled = fouled;
		},
	},
};
