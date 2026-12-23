/**
 * How much a city's schools and care weigh in a household's choice to move in or stay: the share
 * of pupils seated and of care needed that is given, weighed more as the city grows, so a hamlet
 * grows without them and a large city needs them to keep growing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GameSettings } from "./settings";
import type { ServiceRepute, Stats } from "./types";

import { CARE_KINDS, careAccess, KIND_WEIGHT } from "./care-kinds";

/** Residents at which schools and care weigh half their full weight in the choice to move. */
export const SERVICE_PULL_SCALE = 2_000;

/** How much of the pull a city without any school seat loses at full weight. */
export const SCHOOL_WEIGHT = 0.5;

/** How much of the pull a city giving none of the care needed loses at full weight. */
export const CARE_WEIGHT = 0.3;

/** How much of the pull a city buried in its own uncollected waste loses at full weight. */
export const WASTE_WEIGHT = 0.2;

/** Share of homes a week that leave a city with no school or care at all, at full weight. */
export const SERVICE_DEPARTURE_SHARE = 0.002;

/**
 * The rules a game with `missingServices: "felt"` weighs services by: a village of a thousand
 * barely notices, a large city without them keeps a quarter of its arrivals and still grows,
 * and families judge by what they have heard rather than this week's figures.
 */
export const FELT_RULES = {
	/** Residents at which services weigh half; the weight rises with the square of the size. */
	scale: 3_000,
	school: 0.7,
	care: 0.45,
	/**
	 * Share of arrivals a city buried in its own uncollected waste turns away at any size, past the
	 * floor work keeps: families see the piles before they see the jobs.
	 */
	wasteRepel: 0.97,
	departure: 0.015,
	/**
	 * Share of homes a week, before the game's departure share, that leave a city buried in its own
	 * uncollected waste: such a city shrinks a few percent a year for as long as the piles stay.
	 */
	wasteDeparture: 0.022,
	/** Share of the pull a city keeps however short its services: work still draws newcomers. */
	floor: 0.25,
	/** Weeks for word of a shortfall to travel 95% of the way to the families choosing. */
	fallWeeks: 26,
	/** Weeks for word of new schools and clinics to travel 95% of the way back. */
	riseWeeks: 10,
} as const;

/** How far below what families have heard the access must sit before word starts to spread. */
export const REPUTE_NOTICED = 0.02;

/** Shares of pupils seated and care given, the weight they carry at this size, and the pull. */
export interface ServiceAccess {
	school: number;
	care: number;
	/** Residents' share living clear of uncollected waste: 1 in a clean city or one without waste. */
	clean: number;
	/** From 0 for an empty city towards 1 as it grows past `SERVICE_PULL_SCALE`. */
	weight: number;
	/** The share of arrivals a city keeps for its services: 1 with every pupil seated and all care given. */
	pull: number;
	/** Weekly share of homes that leave for want of schools and care. */
	leaving: number;
	/** What families choosing the city have heard, when the game weighs services by repute. */
	repute?: ServiceRepute;
	/**
	 * The pull the city will settle at once word of today's schools and care has spread, so a
	 * warning can come while the pull is still high.
	 */
	settling?: number;
}

/**
 * Today's shares of pupils seated and care given, each 1 when nobody needs the service. Families
 * weighing a move judge care by the health post first, its share of visits given times the share
 * of hospital care given at home or in another town of the province.
 */
export function currentAccess(stats: Pick<Stats, "education" | "healthcare">): ServiceRepute {
	let { students, enrolled } = stats.education;
	return {
		school: students > 0 ? Math.min(1, enrolled / students) : 1,
		care: careHeard(stats.healthcare),
	};
}

/** The care share families weigh: primary visits given, times other care given anywhere. */
function careHeard(care: Stats["healthcare"]): number {
	let { byKind } = care;
	if (byKind === undefined) {
		let { demand, treated, referred = 0 } = care;
		return demand > 0 ? Math.min(1, (treated + referred) / demand) : 1;
	}
	let primary = byKind.primary;
	let visits = primary.need > 0 ? Math.min(1, primary.treated / primary.need) : 1;
	let need = 0;
	let given = 0;
	for (let kind of CARE_KINDS) {
		if (kind === "primary") continue;
		need += byKind[kind].need * KIND_WEIGHT[kind];
		given += (byKind[kind].treated + byKind[kind].referred) * KIND_WEIGHT[kind];
	}
	return visits * (need > 0 ? Math.min(1, given / need) : 1);
}

/**
 * The city's access to schools and care as shares, never as counts, so a city of any size is
 * judged the same way; a city with nobody needing a service has full access to it. With `felt`
 * rules the pull and departures follow `repute`, what the region has heard, not today's shares;
 * uncollected waste is seen on the street, so `clean` counts as it is today under both rules.
 */
export function serviceAccess(
	stats: Pick<Stats, "education" | "healthcare">,
	residents: number,
	rules: GameSettings["missingServices"] = "light",
	repute?: ServiceRepute,
	clean = 1,
): ServiceAccess {
	let { school, care } = currentAccess(stats);
	if (rules === "light") {
		care = careAccess(stats.healthcare);
		let weight = residents <= 0 ? 0 : residents / (residents + SERVICE_PULL_SCALE);
		let lacking =
			SCHOOL_WEIGHT * (1 - school) + CARE_WEIGHT * (1 - care) + WASTE_WEIGHT * (1 - clean);
		return {
			school,
			care,
			clean,
			weight,
			pull: 1 - weight * lacking,
			leaving: weight * lacking * SERVICE_DEPARTURE_SHARE,
		};
	}
	let heard = repute ?? { school, care };
	let squared = residents <= 0 ? 0 : residents * residents;
	let weight = squared / (squared + FELT_RULES.scale * FELT_RULES.scale);
	let lacking = feltLacking(heard);
	let repelled = 1 - (1 - clean) * FELT_RULES.wasteRepel;
	return {
		school,
		care,
		clean,
		weight,
		pull: Math.max(FELT_RULES.floor, 1 - weight * lacking) * repelled,
		leaving: weight * lacking * FELT_RULES.departure + (1 - clean) * FELT_RULES.wasteDeparture,
		repute: heard,
		settling: Math.max(FELT_RULES.floor, 1 - weight * feltLacking({ school, care })) * repelled,
	};
}

/** Share of the pull lost at full weight for the school and care families believe in, under felt rules. */
function feltLacking(shares: ServiceRepute): number {
	return Math.min(1, FELT_RULES.school * (1 - shares.school) + FELT_RULES.care * (1 - shares.care));
}

/**
 * A week's move of what the region has heard towards today's access: bad news spreads over
 * `fallWeeks`, good news over the shorter `riseWeeks`, so a city that opens services recovers.
 */
export function nextRepute(heard: ServiceRepute | undefined, now: ServiceRepute): ServiceRepute {
	let from = heard ?? { school: 1, care: 1 };
	return { school: towards(from.school, now.school), care: towards(from.care, now.care) };
}

/** One week's step of `from` towards `to`, at the rate its direction travels. */
function towards(from: number, to: number): number {
	let weeks = to < from ? FELT_RULES.fallWeeks : FELT_RULES.riseWeeks;
	let step = from + ((to - from) * 3) / weeks;
	return Math.abs(step - to) < 1e-6 ? to : Math.min(1, Math.max(0, step));
}
