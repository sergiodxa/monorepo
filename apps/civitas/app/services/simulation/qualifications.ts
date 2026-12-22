/**
 * Qualifications as content, and the integer arithmetic that keeps qualified residents a
 * subset of their age cohorts as people die, leave, arrive, age and graduate. Schools and
 * hospitals produce and employ them, so skills reach the economy through people who exist.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Random } from "@sdxc/random";

import type { AgeBand } from "./demography";

import { drawByProfile, splitByProfile } from "./demography";

/** Something a resident is qualified to do, and what it pays relative to the base wage. */
export interface Qualification {
	id: string;
	name: string;
	/** Qualifications a holder also satisfies, so an engineer can fill a technician's job. */
	implies: ReadonlyArray<string>;
	/** A month's wage for a position needing it, as a multiple of the base wage. */
	wageFactor: number;
}

/**
 * Residents by qualification and age band, each person counted once under the most advanced
 * qualification they hold. A band's holders across every qualification never exceed its
 * cohort; the rest of the band is unqualified.
 */
export type QualifiedPopulation = Record<string, number[]>;

/**
 * Every qualification, keyed by a stable id. Wage factors are illustrative until calibrated by
 * headless experiments; a scenario or content pack may add professions with the same shape.
 */
export const QUALIFICATIONS: Readonly<Record<string, Qualification>> = {
	primary: { id: "primary", name: "Primary school", implies: [], wageFactor: 1 },
	secondary: { id: "secondary", name: "Secondary school", implies: ["primary"], wageFactor: 1.1 },
	"secondary-computing": {
		id: "secondary-computing",
		name: "Secondary, computing track",
		implies: ["secondary"],
		wageFactor: 1.3,
	},
	"secondary-electrical": {
		id: "secondary-electrical",
		name: "Secondary, electrical track",
		implies: ["secondary"],
		wageFactor: 1.25,
	},
	"secondary-mechanical": {
		id: "secondary-mechanical",
		name: "Secondary, mechanical track",
		implies: ["secondary"],
		wageFactor: 1.25,
	},
	"secondary-construction": {
		id: "secondary-construction",
		name: "Secondary, construction track",
		implies: ["secondary"],
		wageFactor: 1.2,
	},
	"secondary-sciences": {
		id: "secondary-sciences",
		name: "Secondary, mathematics and physical sciences track",
		implies: ["secondary"],
		wageFactor: 1.2,
	},
	"secondary-biology": {
		id: "secondary-biology",
		name: "Secondary, biology track",
		implies: ["secondary"],
		wageFactor: 1.15,
	},
	technician: {
		id: "technician",
		name: "Technical professional",
		implies: ["secondary"],
		wageFactor: 1.5,
	},
	"computing-graduate": {
		id: "computing-graduate",
		name: "Computing graduate",
		implies: ["secondary-computing"],
		wageFactor: 1.8,
	},
	scientist: {
		id: "scientist",
		name: "Mathematician, physicist or chemist",
		implies: ["secondary-sciences"],
		wageFactor: 1.9,
	},
	professional: {
		id: "professional",
		name: "Accountant or lawyer",
		implies: ["secondary"],
		wageFactor: 1.9,
	},
	engineer: { id: "engineer", name: "Engineer", implies: ["technician"], wageFactor: 2 },
	teacher: { id: "teacher", name: "Teacher", implies: ["secondary"], wageFactor: 1.4 },
	nurse: { id: "nurse", name: "Nurse", implies: ["secondary-biology"], wageFactor: 1.4 },
	"medical-technician": {
		id: "medical-technician",
		name: "Medical technician",
		implies: ["secondary-biology"],
		wageFactor: 1.4,
	},
	pharmacist: {
		id: "pharmacist",
		name: "Pharmacist",
		implies: ["secondary-biology"],
		wageFactor: 1.8,
	},
	paramedic: { id: "paramedic", name: "Paramedic", implies: ["secondary"], wageFactor: 1.3 },
	physician: {
		id: "physician",
		name: "Physician",
		implies: ["secondary-biology"],
		wageFactor: 2.5,
	},
	specialist: {
		id: "specialist",
		name: "Medical specialist",
		implies: ["physician"],
		wageFactor: 3.2,
	},
};

/**
 * The order every loop over qualifications follows, so splits and matches are deterministic.
 * A qualification comes after everything it implies.
 */
export const QUALIFICATION_ORDER: ReadonlyArray<string> = Object.keys(QUALIFICATIONS);

/** Qualifications without holders in any band, for a territory of `bands` age bands. */
export function emptyQualified(bands: number): QualifiedPopulation {
	let qualified: QualifiedPopulation = {};
	for (let id of QUALIFICATION_ORDER) qualified[id] = Array.from({ length: bands }, () => 0);
	return qualified;
}

/**
 * Whether a holder of `held` can fill a position that needs `required`: their own
 * qualification or anything it implies, transitively. A `null` requirement needs nothing; a
 * `null` holder is unqualified.
 */
export function satisfies(held: string | null, required: string | null): boolean {
	if (required === null) return true;
	if (held === null) return false;
	let pending = [held];
	let seen = new Set<string>();
	while (pending.length > 0) {
		let current = pending.pop();
		if (current === undefined || seen.has(current)) continue;
		if (current === required) return true;
		seen.add(current);
		if (Object.hasOwn(QUALIFICATIONS, current)) {
			pending.push(...(QUALIFICATIONS[current]?.implies ?? []));
		}
	}
	return false;
}

/** Holders of any qualification in `band`. */
export function qualifiedIn(qualified: QualifiedPopulation, band: number): number {
	let total = 0;
	for (let id of QUALIFICATION_ORDER) total += qualified[id]?.[band] ?? 0;
	return total;
}

/** Residents of `band` who hold no qualification. */
export function unqualifiedIn(
	cohorts: ReadonlyArray<number>,
	qualified: QualifiedPopulation,
	band: number,
): number {
	return (cohorts[band] ?? 0) - qualifiedIn(qualified, band);
}

/**
 * Whether `qualified` is a valid subset of `cohorts`: only catalog ids, one whole,
 * non-negative count per band, and no band with more holders than residents.
 */
export function isConsistent(
	cohorts: ReadonlyArray<number>,
	qualified: QualifiedPopulation,
): boolean {
	for (let [id, counts] of Object.entries(qualified)) {
		if (!Object.hasOwn(QUALIFICATIONS, id) || counts.length !== cohorts.length) return false;
		if (counts.some((count) => !Number.isInteger(count) || count < 0)) return false;
	}
	return cohorts.every((_, band) => unqualifiedIn(cohorts, qualified, band) >= 0);
}

/**
 * Takes up to `count` people out of `band`, split between the unqualified and each
 * qualification in proportion to their numbers, and returns how many left. Deaths,
 * departures and evictions all go through it, so the subset survives every removal. With
 * `random`, people left after whole shares are drawn by share.
 */
export function withdrawFromBand(
	cohorts: number[],
	qualified: QualifiedPopulation,
	band: number,
	count: number,
	random?: Random,
): number {
	let parts = splitBand(cohorts, qualified, band, Math.min(count, cohorts[band] ?? 0), random);
	return applyToBand(cohorts, qualified, band, parts, -1);
}

/**
 * Takes up to `count` holders of `id` itself out of `band`, as students leaving to study or
 * graduates leaving for work elsewhere do, and returns how many left.
 */
export function withdrawHolders(
	cohorts: number[],
	qualified: QualifiedPopulation,
	band: number,
	id: string,
	count: number,
): number {
	let holders = qualified[id];
	if (holders === undefined) return 0;
	let leaving = Math.max(0, Math.min(count, holders[band] ?? 0, cohorts[band] ?? 0));
	holders[band] = (holders[band] ?? 0) - leaving;
	cohorts[band] = (cohorts[band] ?? 0) - leaving;
	return leaving;
}

/**
 * Moves up to `count` people from band `from` to band `to`, each qualification carried along
 * in proportion, and returns how many moved. Ageing uses it, so graduates stay graduates. With
 * `random`, people left after whole shares are drawn by share.
 */
export function moveBetweenBands(
	cohorts: number[],
	qualified: QualifiedPopulation,
	from: number,
	to: number,
	count: number,
	random?: Random,
): number {
	let parts = splitBand(cohorts, qualified, from, Math.min(count, cohorts[from] ?? 0), random);
	let moved = applyToBand(cohorts, qualified, from, parts, -1);
	applyToBand(cohorts, qualified, to, parts, 1);
	return moved;
}

/**
 * Adds `count` people to `band` with a qualification mix of shares. Shares of unknown ids are
 * ignored; whatever the known shares leave below one arrives unqualified, and shares summing
 * above one are scaled down. With `random`, people left after whole shares are drawn by share.
 */
export function addToBand(
	cohorts: number[],
	qualified: QualifiedPopulation,
	band: number,
	count: number,
	mix: Readonly<Record<string, number>>,
	random?: Random,
) {
	let shares = QUALIFICATION_ORDER.map((id) => Math.max(0, mix[id] ?? 0));
	let known = shares.reduce((sum, share) => sum + share, 0);
	let profile = [Math.max(0, 1 - known), ...shares];
	let parts =
		random === undefined ? splitByProfile(count, profile) : drawByProfile(count, profile, random);
	applyToBand(cohorts, qualified, band, parts, 1);
}

/**
 * Moves up to `count` people of `band` from `from` (null for the unqualified) to `to`,
 * leaving the band's size unchanged, and returns how many were awarded. Graduation, licensing
 * and specialisation all use it; an unknown qualification awards nobody.
 */
export function awardQualification(
	cohorts: ReadonlyArray<number>,
	qualified: QualifiedPopulation,
	band: number,
	from: string | null,
	to: string,
	count: number,
): number {
	if (!Object.hasOwn(QUALIFICATIONS, to)) return 0;
	if (from !== null && !Object.hasOwn(QUALIFICATIONS, from)) return 0;
	let available =
		from === null ? unqualifiedIn(cohorts, qualified, band) : (qualified[from]?.[band] ?? 0);
	let awarded = Math.max(0, Math.min(count, available));
	if (from !== null) countsOf(qualified, from, cohorts.length)[band] = available - awarded;
	let target = countsOf(qualified, to, cohorts.length);
	target[band] = (target[band] ?? 0) + awarded;
	return awarded;
}

/**
 * Splits `count` of `band`'s people over the unqualified (first) and each qualification in
 * catalog order, in proportion to their numbers, by the largest remainder or, with `random`, by
 * a draw weighted by remainder; no part exceeds the group it is taken from.
 */
function splitBand(
	cohorts: ReadonlyArray<number>,
	qualified: QualifiedPopulation,
	band: number,
	count: number,
	random?: Random,
): number[] {
	let groups = [
		unqualifiedIn(cohorts, qualified, band),
		...QUALIFICATION_ORDER.map((id) => qualified[id]?.[band] ?? 0),
	];
	let wanted = Math.max(0, count);
	return random === undefined
		? splitByProfile(wanted, groups)
		: drawByProfile(wanted, groups, random);
}

/**
 * Adds (`sign` 1) or removes (`sign` -1) `parts`, laid out as `splitBand` returns them, to
 * `band`'s cohort and holders; returns the people moved.
 */
function applyToBand(
	cohorts: number[],
	qualified: QualifiedPopulation,
	band: number,
	parts: ReadonlyArray<number>,
	sign: 1 | -1,
): number {
	let total = parts.reduce((sum, part) => sum + part, 0);
	cohorts[band] = (cohorts[band] ?? 0) + sign * total;
	for (let [index, id] of QUALIFICATION_ORDER.entries()) {
		let part = parts[index + 1] ?? 0;
		if (part === 0) continue;
		let counts = countsOf(qualified, id, cohorts.length);
		counts[band] = (counts[band] ?? 0) + sign * part;
	}
	return total;
}

/** The band counts of `id`, created empty for a qualification no one held before. */
function countsOf(qualified: QualifiedPopulation, id: string, bands: number): number[] {
	let counts = qualified[id];
	if (counts !== undefined) return counts;
	let created = Array.from({ length: bands }, () => 0);
	qualified[id] = created;
	return created;
}

/** The qualifications typical of residents aged `from` up to, not including, `to`. */
interface MixRange {
	from: number;
	to: number;
	shares: Readonly<Record<string, number>>;
}

/**
 * Shares of residents holding each qualification by age, for arrivals and for residents a save
 * already had: nobody before finishing primary at 12, school leavers from 12, and a working-age
 * mix with the teachers, nurses and physicians a city of today draws on. Illustrative, shaped
 * like Argentina's census attainment, and scenario data once scenarios carry their own.
 */
export const QUALIFICATION_MIX: ReadonlyArray<MixRange> = [
	{ from: 0, to: 12, shares: {} },
	{ from: 12, to: 18, shares: { primary: 1 } },
	{
		from: 18,
		to: 25,
		shares: {
			primary: 0.35,
			secondary: 0.43,
			"secondary-computing": 0.03,
			"secondary-electrical": 0.02,
			"secondary-biology": 0.03,
			technician: 0.02,
			"computing-graduate": 0.01,
			professional: 0.01,
			teacher: 0.01,
			nurse: 0.01,
		},
	},
	{
		from: 25,
		to: 65,
		shares: {
			primary: 0.27,
			secondary: 0.278,
			"secondary-computing": 0.02,
			"secondary-electrical": 0.02,
			"secondary-mechanical": 0.02,
			"secondary-construction": 0.02,
			"secondary-sciences": 0.01,
			"secondary-biology": 0.01,
			technician: 0.06,
			"computing-graduate": 0.02,
			scientist: 0.002,
			professional: 0.03,
			engineer: 0.02,
			teacher: 0.04,
			nurse: 0.025,
			"medical-technician": 0.006,
			pharmacist: 0.002,
			paramedic: 0.003,
			physician: 0.01,
			specialist: 0.006,
		},
	},
	{
		from: 65,
		to: Infinity,
		shares: {
			primary: 0.47,
			secondary: 0.25,
			professional: 0.02,
			engineer: 0.01,
			teacher: 0.02,
			nurse: 0.01,
			physician: 0.008,
		},
	},
];

/**
 * The qualification shares of `band`'s residents: `QUALIFICATION_MIX` averaged year by year
 * over the band's ages, so any band layout reads one table; an open-ended band takes the mix at
 * its lower age.
 */
export function qualificationMix(band: AgeBand): Record<string, number> {
	let mix: Record<string, number> = {};
	for (let range of QUALIFICATION_MIX) {
		let weight = bandWeight(range, band);
		if (weight === 0) continue;
		for (let [id, share] of Object.entries(range.shares)) mix[id] = (mix[id] ?? 0) + share * weight;
	}
	return mix;
}

/**
 * Qualified residents for `cohorts` that held none on record, each band split by its
 * `qualificationMix`; the cohorts themselves stay as they are.
 */
export function seedQualified(
	cohorts: ReadonlyArray<number>,
	bands: ReadonlyArray<AgeBand>,
): QualifiedPopulation {
	let qualified = emptyQualified(cohorts.length);
	for (let [index, count] of cohorts.entries()) {
		let band = bands[index];
		if (band === undefined) continue;
		let mix = qualificationMix(band);
		let shares = QUALIFICATION_ORDER.map((id) => mix[id] ?? 0);
		let known = shares.reduce((sum, share) => sum + share, 0);
		let parts = splitByProfile(count, [Math.max(0, 1 - known), ...shares]);
		for (let [position, id] of QUALIFICATION_ORDER.entries()) {
			let counts = qualified[id];
			if (counts !== undefined) counts[index] = parts[position + 1] ?? 0;
		}
	}
	return qualified;
}

/**
 * Share of `band`'s years that fall in `range`; an open-ended band counts wholly in the range
 * holding its lower age.
 */
function bandWeight(range: MixRange, band: AgeBand): number {
	let years = band.to - band.from;
	if (!Number.isFinite(years)) return band.from >= range.from && band.from < range.to ? 1 : 0;
	return Math.max(0, Math.min(range.to, band.to) - Math.max(range.from, band.from)) / years;
}

/**
 * Residents in work who hold `required` or a qualification that implies it: each band's holders
 * times its participation, so a staffing rule counts people available to work, not graduates.
 */
export function qualifiedWorkers(
	qualified: QualifiedPopulation,
	bands: ReadonlyArray<AgeBand>,
	required: string,
): number {
	let total = 0;
	for (let id of QUALIFICATION_ORDER) {
		if (!satisfies(id, required)) continue;
		for (let [index, band] of bands.entries()) {
			total += (qualified[id]?.[index] ?? 0) * band.participation;
		}
	}
	return total;
}
