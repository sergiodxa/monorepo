/**
 * How much a city's schools and care weigh in a household's choice to move in or stay: the share
 * of pupils seated and of care needed that is given, weighed more as the city grows, so a hamlet
 * grows without them and a large city needs them to keep growing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stats } from "./types";

/** Residents at which schools and care weigh half their full weight in the choice to move. */
export const SERVICE_PULL_SCALE = 2_000;

/** How much of the pull a city without any school seat loses at full weight. */
export const SCHOOL_WEIGHT = 0.5;

/** How much of the pull a city giving none of the care needed loses at full weight. */
export const CARE_WEIGHT = 0.3;

/** Share of homes a week that leave a city with no school or care at all, at full weight. */
export const SERVICE_DEPARTURE_SHARE = 0.002;

/** Shares of pupils seated and care given, the weight they carry at this size, and the pull. */
export interface ServiceAccess {
	school: number;
	care: number;
	/** From 0 for an empty city towards 1 as it grows past `SERVICE_PULL_SCALE`. */
	weight: number;
	/** The share of arrivals a city keeps for its services: 1 with every pupil seated and all care given. */
	pull: number;
	/** Weekly share of homes that leave for want of schools and care. */
	leaving: number;
}

/**
 * The city's access to schools and care as shares, never as counts, so a city of any size is
 * judged the same way; a city with nobody needing a service has full access to it.
 */
export function serviceAccess(
	stats: Pick<Stats, "education" | "healthcare">,
	residents: number,
): ServiceAccess {
	let { students, enrolled } = stats.education;
	let { demand, treated } = stats.healthcare;
	let school = students > 0 ? Math.min(1, enrolled / students) : 1;
	let care = demand > 0 ? Math.min(1, treated / demand) : 1;
	let weight = residents <= 0 ? 0 : residents / (residents + SERVICE_PULL_SCALE);
	let lacking = SCHOOL_WEIGHT * (1 - school) + CARE_WEIGHT * (1 - care);
	return {
		school,
		care,
		weight,
		pull: 1 - weight * lacking,
		leaving: weight * lacking * SERVICE_DEPARTURE_SHARE,
	};
}
