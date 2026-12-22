/**
 * Population as age cohorts rather than individuals: the bands, their yearly mortality and
 * fertility, the age profile migrants arrive with, and the integer arithmetic that moves people
 * between bands while keeping every total exact.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Random } from "@sdxc/random";

/** One age band: its range in years and the yearly rates that apply to it. */
export interface AgeBand {
	label: string;
	from: number;
	/** Exclusive upper age; the oldest band has no exit by ageing. */
	to: number;
	/** Probability a member dies within a year. */
	mortality: number;
	/** Births per member per year, counting every member regardless of sex. */
	fertility: number;
	/** Share of members in the labour force. */
	participation: number;
}

/** The bands every territory's cohorts are counted in, youngest first. */
export const AGE_BANDS: ReadonlyArray<AgeBand> = [
	{ label: "0–4", from: 0, to: 5, mortality: 0.003, fertility: 0, participation: 0 },
	{ label: "5–14", from: 5, to: 15, mortality: 0.0003, fertility: 0, participation: 0 },
	{ label: "15–24", from: 15, to: 25, mortality: 0.0008, fertility: 0.035, participation: 0.45 },
	{ label: "25–44", from: 25, to: 45, mortality: 0.0015, fertility: 0.055, participation: 0.82 },
	{ label: "45–64", from: 45, to: 65, mortality: 0.006, fertility: 0, participation: 0.72 },
	{ label: "65–79", from: 65, to: 80, mortality: 0.025, fertility: 0, participation: 0.08 },
	{ label: "80+", from: 80, to: Infinity, mortality: 0.11, fertility: 0, participation: 0 },
];

/** How many children residents have: as Argentines do today, or at the earlier, higher rates. */
export type Fertility = "today" | "high";

/**
 * Births per member per year of the 15–24 and 25–44 bands. `today` follows Argentina's
 * age-specific rates of the early 2020s, about 1.5 children per woman; `high` gives about 2.9.
 */
export const FERTILITY_RATES: Readonly<Record<Fertility, readonly [number, number]>> = {
	today: [0.022, 0.026],
	high: [0.035, 0.055],
};

/** The age bands with the births per member `fertility` gives each. */
export function ageBandsFor(fertility: Fertility): ReadonlyArray<AgeBand> {
	if (fertility === "high") return AGE_BANDS;
	let [young, adult] = FERTILITY_RATES[fertility];
	return AGE_BANDS.map((band, index) => {
		if (index === 2) return { ...band, fertility: young };
		if (index === 3) return { ...band, fertility: adult };
		return band;
	});
}

/** The age mix of arriving migrants: mostly working-age adults, some with children. */
export const MIGRANT_PROFILE: ReadonlyArray<number> = [0.08, 0.14, 0.2, 0.42, 0.12, 0.04, 0];

/** The age mix of the people who leave an overcrowded or jobless city. */
export const EMIGRANT_PROFILE: ReadonlyArray<number> = [0.07, 0.12, 0.26, 0.38, 0.13, 0.04, 0];

/** Cohorts of an empty territory. */
export function emptyCohorts(): number[] {
	return AGE_BANDS.map(() => 0);
}

/**
 * Healthcare need per resident of each age band: the very young and the old use more of it,
 * so an ageing city needs more clinics for the same population.
 */
export const HEALTHCARE_WEIGHT: ReadonlyArray<number> = [1.5, 0.7, 0.7, 0.9, 1.2, 2.5, 4];

/** Share of 15–24 year olds still in school. */
export const STUDENT_SHARE_15_24 = 0.3;

/**
 * Pupils among the cohorts: every 5–14 year old and the 15–24 year olds still in school. The
 * count can be fractional for a profile of shares; the census rounds its own count down.
 */
export function students(cohorts: ReadonlyArray<number>): number {
	return (cohorts[1] ?? 0) + (cohorts[2] ?? 0) * STUDENT_SHARE_15_24;
}

/** Units of healthcare need the cohorts bring, each band weighted by `HEALTHCARE_WEIGHT`. */
export function healthcareNeed(cohorts: ReadonlyArray<number>): number {
	return cohorts.reduce((sum, count, index) => sum + count * (HEALTHCARE_WEIGHT[index] ?? 1), 0);
}

/** Labour force participation of a profile of shares, before the census rounds people down. */
export function participation(profile: ReadonlyArray<number>): number {
	return profile.reduce(
		(sum, share, index) => sum + share * (AGE_BANDS[index]?.participation ?? 0),
		0,
	);
}

/** Everyone in the cohorts. */
export function totalPopulation(cohorts: ReadonlyArray<number>): number {
	return cohorts.reduce((sum, count) => sum + count, 0);
}

/** The labour force: each band's members times its participation, rounded down. */
export function laborForce(cohorts: ReadonlyArray<number>): number {
	let total = 0;
	for (let [index, count] of cohorts.entries())
		total += count * (AGE_BANDS[index]?.participation ?? 0);
	return Math.floor(total);
}

/**
 * `expected` as a whole number: its integer part, plus one with probability equal to its
 * fraction. Rates far below one person a month still produce people over time, and the same
 * seed produces the same people.
 */
export function stochasticRound(expected: number, random: Random): number {
	if (expected <= 0) return 0;
	let whole = Math.floor(expected);
	return whole + (random.next() < expected - whole ? 1 : 0);
}

/** A month of births, deaths and ageing drawn for a territory's cohorts. */
export interface MonthOfLife {
	deaths: number[];
	ageing: number[];
	births: number;
}

/**
 * Draws a month of births, deaths and ageing from each band's yearly rates. Each band draws its
 * deaths and then its ageing, and births are drawn last, so a seed gives the same month to any
 * territory with the same cohorts.
 */
export function monthOfLife(
	cohorts: ReadonlyArray<number>,
	random: Random,
	bands: ReadonlyArray<AgeBand> = AGE_BANDS,
): MonthOfLife {
	let deaths = cohorts.map(() => 0);
	let ageing = cohorts.map(() => 0);
	let births = 0;
	for (let [index, band] of bands.entries()) {
		let count = cohorts[index] ?? 0;
		births += count * (band.fertility / 12);
		let died = Math.min(count, stochasticRound(count * (band.mortality / 12), random));
		let years = band.to - band.from;
		deaths[index] = died;
		ageing[index] =
			Number.isFinite(years) && index + 1 < cohorts.length
				? Math.min(count - died, stochasticRound(count / (years * 12), random))
				: 0;
	}
	return { deaths, ageing, births: stochasticRound(births, random) };
}

/**
 * Splits `count` people over the bands in proportion to `profile`, by largest remainder with ties
 * to the younger band, so the parts always add up to exactly `count`.
 */
export function splitByProfile(count: number, profile: ReadonlyArray<number>): number[] {
	let weight = profile.reduce((sum, share) => sum + share, 0);
	let exact = profile.map((share) => (weight === 0 ? 0 : (count * share) / weight));
	let parts = exact.map((value) => Math.floor(value));
	let left = count - totalPopulation(parts);
	let order = exact
		.map((value, index) => ({ index, remainder: value - Math.floor(value) }))
		.sort((a, b) => b.remainder - a.remainder || a.index - b.index);
	for (let index = 0; index < left; index++) {
		let band = order[index % order.length]?.index ?? 0;
		parts[band] = (parts[band] ?? 0) + 1;
	}
	return parts;
}

/**
 * Splits `count` people by `profile` like `splitByProfile`, but gives the people left after
 * whole shares by one seeded systematic draw: each share gets an extra person with exactly the
 * probability of its fraction, so a rare share gets its people in proportion over many groups.
 */
export function drawByProfile(
	count: number,
	profile: ReadonlyArray<number>,
	random: Random,
): number[] {
	let weight = profile.reduce((sum, share) => sum + share, 0);
	let exact = profile.map((share) => (weight === 0 ? 0 : (count * share) / weight));
	let parts = exact.map((value) => Math.floor(value));
	let left = count - totalPopulation(parts);
	if (left <= 0) return parts;
	let next = random.next();
	let reached = 0;
	for (let [index, value] of exact.entries()) {
		reached += value - Math.floor(value);
		while (next < reached - 1e-9 && left > 0) {
			parts[index] = (parts[index] ?? 0) + 1;
			next += 1;
			left -= 1;
		}
	}
	if (left > 0) {
		let fractions = exact.map((value, index) => value - (parts[index] ?? 0));
		let largest = fractions.indexOf(Math.max(...fractions));
		parts[largest] = (parts[largest] ?? 0) + left;
	}
	return parts;
}

/**
 * Takes up to `count` people out of `cohorts` following `profile`, falling back to whoever is
 * left when a band runs out. Returns how many actually left, which is less only when the
 * cohorts hold fewer people than asked. With `random`, people left after whole shares are drawn.
 */
export function removeByProfile(
	cohorts: number[],
	count: number,
	profile: ReadonlyArray<number>,
	random?: Random,
): number {
	let wanted = Math.min(count, totalPopulation(cohorts));
	let removed = 0;
	let parts =
		random === undefined ? splitByProfile(wanted, profile) : drawByProfile(wanted, profile, random);
	for (let [index, part] of parts.entries()) {
		let taken = Math.min(part, cohorts[index] ?? 0);
		cohorts[index] = (cohorts[index] ?? 0) - taken;
		removed += taken;
	}
	for (let index = cohorts.length - 1; removed < wanted && index >= 0; index--) {
		let taken = Math.min(wanted - removed, cohorts[index] ?? 0);
		cohorts[index] = (cohorts[index] ?? 0) - taken;
		removed += taken;
	}
	return removed;
}
