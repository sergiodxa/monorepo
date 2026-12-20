/**
 * Natural hazards as seeded draws: each scenario lists hazard profiles with a monthly frequency
 * and a table of return levels, and each month draws how many events of each kind start, when,
 * and how strong, so a restored save meets the same storms as the run it came from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Random } from "@sdxc/random";

/** The kinds of natural hazard a scenario can list. */
export type HazardKind = "storm" | "surge" | "heat-wave" | "windstorm" | "earthquake";

/**
 * A return level: the magnitude whose yearly maximum is exceeded on average once every `years`
 * years.
 */
export interface ReturnLevel {
	years: number;
	value: number;
}

/** One kind of hazard in a scenario: how often it strikes, how strong and for how long. */
export interface HazardProfile {
	kind: HazardKind;
	/** The magnitude's unit: mm/h of rain, metres above mean sea level, days, km/h of gusts. */
	unit: string;
	/** Mean events starting in each month, January first; their sum is the yearly rate. */
	frequency: ReadonlyArray<number>;
	/** Return levels of the yearly maximum, at least two, in increasing years. */
	magnitudes: ReadonlyArray<ReturnLevel>;
	/** The weakest magnitude an event counts with; weaker draws are raised to it. */
	minimum: number;
	/** Hours an event lasts, drawn evenly between the two bounds. */
	duration: { min: number; max: number };
	/** When set, an event lasts this many hours per unit of magnitude instead (a heat wave's days). */
	hoursPerUnit?: number;
}

/** A hazard drawn for one month. */
export interface DrawnHazard {
	kind: HazardKind;
	/** Minutes after the month's first minute at which the event starts. */
	start: number;
	magnitude: number;
	/** Hours the event lasts. */
	duration: number;
}

/** Months in a year, the length of every frequency table. */
export const MONTHS_PER_YEAR = 12;

/**
 * Draws past which a Poisson count stops growing. A monthly rate stays well below one, so the
 * guard only bounds a malformed profile's loop.
 */
const MAX_EVENTS_PER_DRAW = 1_000;

/** Windstorms a year in Buenos Aires, spread evenly over the months. */
const BUENOS_AIRES_WINDSTORMS_PER_YEAR = 2;

/**
 * Illustrative hazards for Buenos Aires: summer convective storms, autumn-to-spring sudestada
 * surges on the Río de la Plata, summer heat waves, year-round windstorms and no earthquakes.
 * Magnitudes are approximate and configurable, chosen for plausible behaviour.
 */
export const BUENOS_AIRES_HAZARDS: ReadonlyArray<HazardProfile> = [
	{
		kind: "storm",
		unit: "mm/h",
		frequency: [0.8, 0.7, 0.8, 0.5, 0.2, 0.1, 0.1, 0.1, 0.3, 0.6, 0.8, 1.0],
		magnitudes: [
			{ years: 2, value: 45 },
			{ years: 10, value: 70 },
			{ years: 100, value: 100 },
		],
		minimum: 10,
		duration: { min: 1, max: 3 },
	},
	{
		kind: "surge",
		unit: "m",
		frequency: [0.05, 0.05, 0.1, 0.2, 0.25, 0.25, 0.25, 0.25, 0.2, 0.2, 0.1, 0.1],
		magnitudes: [
			{ years: 2, value: 1.4 },
			{ years: 10, value: 2.3 },
			{ years: 100, value: 3.2 },
		],
		minimum: 0.5,
		duration: { min: 24, max: 36 },
	},
	{
		kind: "heat-wave",
		unit: "days",
		frequency: [0.6, 0.4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.5],
		magnitudes: [
			{ years: 2, value: 3 },
			{ years: 10, value: 6 },
			{ years: 100, value: 10 },
		],
		minimum: 3,
		duration: { min: 72, max: 72 },
		hoursPerUnit: 24,
	},
	{
		kind: "windstorm",
		unit: "km/h",
		frequency: Array.from(
			{ length: MONTHS_PER_YEAR },
			() => BUENOS_AIRES_WINDSTORMS_PER_YEAR / MONTHS_PER_YEAR,
		),
		magnitudes: [
			{ years: 2, value: 70 },
			{ years: 10, value: 100 },
			{ years: 100, value: 130 },
		],
		minimum: 50,
		duration: { min: 6, max: 6 },
	},
	{
		kind: "earthquake",
		unit: "moment magnitude",
		frequency: Array.from({ length: MONTHS_PER_YEAR }, () => 0),
		magnitudes: [
			{ years: 2, value: 0 },
			{ years: 100, value: 0 },
		],
		minimum: 0,
		duration: { min: 0, max: 0 },
	},
];

/** Mean events a year: the sum of the monthly frequencies. */
export function yearlyRate(profile: HazardProfile): number {
	return profile.frequency.reduce((sum, rate) => sum + rate, 0);
}

/**
 * The Gumbel reduced variate of a return period in years: the scale on which yearly maxima of
 * floods, surges and storms plot as straight lines, so levels interpolate linearly on it.
 */
export function reducedVariate(years: number): number {
	return -Math.log(-Math.log(1 - 1 / years));
}

/**
 * The magnitude at a reduced variate, interpolated linearly between the profile's return levels
 * on the Gumbel scale and extrapolated along the nearest segment beyond them.
 */
export function magnitudeAtVariate(profile: HazardProfile, variate: number): number {
	let levels = profile.magnitudes;
	let segment = levels.length - 2;
	for (let index = 0; index < levels.length - 1; index++) {
		if (variate <= reducedVariate(levels[index + 1]!.years)) {
			segment = index;
			break;
		}
	}
	let low = levels[segment]!;
	let high = levels[segment + 1]!;
	let lowVariate = reducedVariate(low.years);
	let span = reducedVariate(high.years) - lowVariate;
	return low.value + ((variate - lowVariate) / span) * (high.value - low.value);
}

/** The magnitude whose yearly maximum is exceeded once every `years` years on average. */
export function returnLevel(profile: HazardProfile, years: number): number {
	return magnitudeAtVariate(profile, reducedVariate(years));
}

/**
 * One event's magnitude from a uniform draw. With events arriving at `yearlyRate` a year, an
 * event exceeds a magnitude with probability `exp(−y) ÷ rate`, where y is the magnitude's
 * reduced variate, so the yearly maximum of the drawn events follows the profile's Gumbel
 * return levels exactly.
 */
export function eventMagnitude(profile: HazardProfile, uniform: number): number {
	let rate = yearlyRate(profile);
	let exceedance = 1 - uniform;
	let variate = -Math.log(rate * exceedance);
	return Math.max(profile.minimum, magnitudeAtVariate(profile, variate));
}

/** A Poisson count with mean `mean`, by inversion of one uniform draw. */
export function poisson(mean: number, random: Random): number {
	if (mean <= 0) return 0;
	let probability = Math.exp(-mean);
	let cumulative = probability;
	let uniform = random.next();
	let count = 0;
	while (uniform > cumulative && count < MAX_EVENTS_PER_DRAW) {
		count++;
		probability *= mean / count;
		cumulative += probability;
	}
	return count;
}

/**
 * The hazards starting in one month, ordered by start and then by the profiles' order. Each
 * profile draws its count first and then, per event, its start, magnitude and duration, so a
 * profile with no events consumes exactly one draw and other profiles' draws stay put.
 *
 * @param month The month of the year, 0 for January.
 * @param minutesInMonth Minutes the month lasts, the range of start offsets.
 */
export function drawMonthHazards(
	profiles: ReadonlyArray<HazardProfile>,
	month: number,
	random: Random,
	minutesInMonth: number,
): DrawnHazard[] {
	let drawn: { hazard: DrawnHazard; order: number }[] = [];
	profiles.forEach((profile, order) => {
		let count = poisson(profile.frequency[month % MONTHS_PER_YEAR] ?? 0, random);
		for (let event = 0; event < count; event++) {
			let start = Math.floor(random.next() * minutesInMonth);
			let magnitude = eventMagnitude(profile, random.next());
			let spread = random.next();
			let duration =
				profile.hoursPerUnit === undefined
					? profile.duration.min + spread * (profile.duration.max - profile.duration.min)
					: magnitude * profile.hoursPerUnit;
			drawn.push({ hazard: { kind: profile.kind, start, magnitude, duration }, order });
		}
	});
	drawn.sort((a, b) => a.hazard.start - b.hazard.start || a.order - b.order);
	return drawn.map((entry) => entry.hazard);
}
