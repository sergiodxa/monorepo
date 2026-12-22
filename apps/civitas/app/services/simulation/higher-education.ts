/**
 * Higher education after secondary school: the programmes institutes and universities teach,
 * the students in each year of them, and the academic year that moves them on, graduates the
 * final year and admits the city's secondary graduates to the seats each programme has.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { splitByProfile } from "./demography";

/**
 * Where a programme is taught, which decides who applies and whether they leave to study: a
 * residency trains physicians already working, on a hospital's wards.
 */
export type Tier = "institute" | "university" | "residency";

/** A programme of study after secondary school and what it awards. */
export interface Programme {
	id: string;
	tier: Tier;
	/** The qualification its graduates hold. */
	awards: string;
	/** Years of study until graduation. */
	years: number;
	/** The secondary qualifications it admits, each graduate keeping its own until graduation. */
	admits: ReadonlyArray<string>;
	/** Its share of the students entering its tier each year. */
	share: number;
	/** The age band its students graduate in; 15–24 when unstated. */
	band?: number;
}

/** Students of one programme in one year of study, admitted with one secondary qualification. */
export interface HigherCohort {
	programme: string;
	/** The secondary qualification they hold, which graduation replaces. */
	from: string;
	year: number;
	students: number;
}

/** Students of a programme holding one secondary qualification, as they apply or enter. */
export interface Intake {
	programme: string;
	from: string;
	count: number;
}

/** Graduates of a programme, by the secondary qualification they held and the one they now hold. */
export interface Graduation {
	programme: string;
	from: string;
	to: string;
	count: number;
}

/** Every secondary qualification, general first. */
const SECONDARY: ReadonlyArray<string> = [
	"secondary",
	"secondary-computing",
	"secondary-electrical",
	"secondary-mechanical",
	"secondary-construction",
	"secondary-sciences",
	"secondary-biology",
];

/**
 * Every programme. Institutes train teachers in four years and nurses and higher technicians in
 * three; universities award engineering, the economics and law professions, computing and the
 * exact sciences in five and medicine in six, their shares those of Argentina's university entrants.
 */
export const PROGRAMMES: ReadonlyArray<Programme> = [
	{
		id: "teacher-training",
		tier: "institute",
		awards: "teacher",
		years: 4,
		admits: ["secondary", "secondary-sciences", "secondary-biology", "secondary-computing"],
		share: 0.5,
	},
	{
		id: "nursing",
		tier: "institute",
		awards: "nurse",
		years: 3,
		admits: ["secondary-biology"],
		share: 0.2,
	},
	{
		id: "higher-technician",
		tier: "institute",
		awards: "technician",
		years: 3,
		admits: [
			"secondary-computing",
			"secondary-electrical",
			"secondary-mechanical",
			"secondary-construction",
			"secondary-sciences",
			"secondary",
		],
		share: 0.3,
	},
	{
		id: "engineering",
		tier: "university",
		awards: "engineer",
		years: 5,
		admits: [
			"secondary-electrical",
			"secondary-mechanical",
			"secondary-construction",
			"secondary-sciences",
			"secondary-computing",
			"secondary",
		],
		share: 0.27,
	},
	{
		id: "economics-law",
		tier: "university",
		awards: "professional",
		years: 5,
		admits: SECONDARY,
		share: 0.45,
	},
	{
		id: "computing",
		tier: "university",
		awards: "computing-graduate",
		years: 5,
		admits: ["secondary-computing", "secondary-sciences", "secondary-electrical", "secondary"],
		share: 0.13,
	},
	{
		id: "exact-sciences",
		tier: "university",
		awards: "scientist",
		years: 5,
		admits: ["secondary-sciences", "secondary-computing", "secondary"],
		share: 0.05,
	},
	{
		id: "medicine",
		tier: "university",
		awards: "physician",
		years: 6,
		admits: ["secondary-biology", "secondary-sciences", "secondary"],
		share: 0.1,
	},
	{
		id: "residency",
		tier: "residency",
		awards: "specialist",
		years: 4,
		admits: ["physician"],
		share: 1,
		band: 3,
	},
];

/**
 * Share of each year's secondary graduates who go on to each tier: about half of Argentine
 * graduates continue, a third of them at an institute and two thirds at a university.
 */
export const TIER_SHARE: Readonly<Record<Tier, number>> = {
	institute: 0.17,
	university: 0.33,
	residency: 0,
};

/** Share of each year's students who leave their programme before the next year. */
export const DROPOUT = 0.15;

/** The programme with `id`, when one exists. */
export function programmeOf(id: string): Programme | undefined {
	return PROGRAMMES.find((programme) => programme.id === id);
}

/** Students on a roll. */
export function studentsOf(roll: ReadonlyArray<{ students: number }>): number {
	return roll.reduce((sum, cohort) => sum + cohort.students, 0);
}

/** People in a list of intakes or graduations. */
export function countOf(list: ReadonlyArray<{ count: number }>): number {
	return list.reduce((sum, each) => sum + each.count, 0);
}

/**
 * The students each programme draws from this year's secondary graduates, by the qualification
 * they hold. Each tier takes its share; its programmes take theirs in catalog order, each from
 * the graduates the ones before it left, so nobody applies twice.
 */
export function applicants(graduates: Readonly<Record<string, number>>): Intake[] {
	let left = new Map(SECONDARY.map((id) => [id, graduates[id] ?? 0]));
	let total = [...left.values()].reduce((sum, count) => sum + count, 0);
	let result: Intake[] = [];
	for (let tier of ["institute", "university"] as const) {
		let programmes = PROGRAMMES.filter((programme) => programme.tier === tier);
		let wanted = splitByProfile(
			Math.floor(total * TIER_SHARE[tier]),
			programmes.map((programme) => programme.share),
		);
		for (let [index, programme] of programmes.entries()) {
			let pool = programme.admits.map((id) => left.get(id) ?? 0);
			let taken = splitByProfile(
				Math.min(
					wanted[index] ?? 0,
					pool.reduce((sum, count) => sum + count, 0),
				),
				pool,
			);
			for (let [at, from] of programme.admits.entries()) {
				let count = Math.min(taken[at] ?? 0, left.get(from) ?? 0);
				if (count === 0) continue;
				left.set(from, (left.get(from) ?? 0) - count);
				result.push({ programme: programme.id, from, count });
			}
		}
	}
	return result;
}

/**
 * Moves a roll a year on: every cohort loses its dropouts and moves up a year, and the final
 * year graduates with its programme's qualification.
 */
export function advance(roll: ReadonlyArray<HigherCohort>): {
	roll: HigherCohort[];
	graduates: Graduation[];
} {
	let next: HigherCohort[] = [];
	let awarded = new Map<string, Graduation>();
	for (let cohort of roll) {
		let programme = programmeOf(cohort.programme);
		if (programme === undefined) continue;
		let staying = Math.round(cohort.students * (1 - DROPOUT));
		if (staying === 0) continue;
		if (cohort.year < programme.years) {
			next.push({ ...cohort, year: cohort.year + 1, students: staying });
			continue;
		}
		let key = `${programme.id}/${cohort.from}`;
		let entry = awarded.get(key) ?? {
			programme: programme.id,
			from: cohort.from,
			to: programme.awards,
			count: 0,
		};
		entry.count += staying;
		awarded.set(key, entry);
	}
	return { roll: next, graduates: [...awarded.values()] };
}

/** Students of each programme on a roll. */
export function studentsByProgramme(roll: ReadonlyArray<HigherCohort>): Map<string, number> {
	let counts = new Map<string, number>();
	for (let cohort of roll) {
		counts.set(cohort.programme, (counts.get(cohort.programme) ?? 0) + cohort.students);
	}
	return counts;
}

/**
 * Admits `applying` to the first year while each programme's `seats` hold room beyond the
 * students already on `roll`, in proportion when applicants outnumber it. Returns the roll with
 * the entrants, who entered, and who found no seat.
 */
export function admit(
	roll: ReadonlyArray<HigherCohort>,
	applying: ReadonlyArray<Intake>,
	seats: ReadonlyMap<string, number>,
): { roll: HigherCohort[]; admitted: Intake[]; unplaced: Intake[] } {
	let next = [...roll];
	let occupied = studentsByProgramme(roll);
	let admitted: Intake[] = [];
	let unplaced: Intake[] = [];
	for (let programme of PROGRAMMES) {
		let wanting = applying.filter((each) => each.programme === programme.id);
		if (wanting.length === 0) continue;
		let room = Math.max(
			0,
			Math.floor(seats.get(programme.id) ?? 0) - (occupied.get(programme.id) ?? 0),
		);
		let taken = splitByProfile(
			Math.min(room, countOf(wanting)),
			wanting.map((each) => each.count),
		);
		for (let [index, each] of wanting.entries()) {
			let count = Math.min(taken[index] ?? 0, each.count);
			if (count > 0) {
				next.push({ programme: each.programme, from: each.from, year: 1, students: count });
				admitted.push({ ...each, count });
			}
			if (each.count > count) unplaced.push({ ...each, count: each.count - count });
		}
	}
	return { roll: next, admitted, unplaced };
}

/**
 * Splits a building's `capacity` over the programmes it teaches by their shares, so a faculty
 * teaching two programmes seats each in proportion to the students who choose it.
 */
export function seatsByProgramme(
	capacity: number,
	teaches: ReadonlyArray<string>,
): Map<string, number> {
	let programmes = teaches.flatMap((id) => programmeOf(id) ?? []);
	let weight = programmes.reduce((sum, programme) => sum + programme.share, 0);
	return new Map(
		programmes.map((programme) => [
			programme.id,
			weight === 0 ? 0 : (capacity * programme.share) / weight,
		]),
	);
}

/** The most of each programme's applicants a city's private universities take: a fifth. */
export const PRIVATE_SHARE = 0.2;

/**
 * Share of each social class's applicants who would pay a private university, poorest first:
 * nobody below the lower middle class, and every applicant of the two richest classes.
 */
export const PRIVATE_ENROLMENT: ReadonlyArray<number> = [0, 0, 0, 0.3, 0.5, 0.9, 1, 1];

/** A month of private tuition per student, in basic baskets: a third of a middle-class income. */
export const TUITION_BASKETS = 3.5 / 3;

/** First-year seats a private campus must fill at each intake, as a share, to keep going. */
export const MIN_INTAKE_FILL = 0.4;

/** Consecutive short intakes after which a private campus announces it will close. */
export const SHORT_INTAKES_TO_CLOSE = 2;

/**
 * Share of applicants who go to a private university: those whose families would pay, by the
 * city's residents in each class, up to `PRIVATE_SHARE`. A city with no class counts uses none.
 */
export function privateShare(classes: ReadonlyArray<number> | undefined): number {
	if (classes === undefined) return 0;
	let total = classes.reduce((sum, count) => sum + count, 0);
	if (total === 0) return 0;
	let paying = classes.reduce(
		(sum, count, index) => sum + count * (PRIVATE_ENROLMENT[index] ?? 0),
		0,
	);
	return Math.min(PRIVATE_SHARE, paying / total);
}

/**
 * Splits applicants between private and public universities: `share` of each intake to a
 * programme a private campus teaches goes private, the rest stays with the public seats.
 */
export function splitPrivate(
	applying: ReadonlyArray<Intake>,
	privateSeats: ReadonlyMap<string, number>,
	share: number,
): { going: Intake[]; staying: Intake[] } {
	let going: Intake[] = [];
	let staying: Intake[] = [];
	for (let each of applying) {
		let taught = (privateSeats.get(each.programme) ?? 0) > 0;
		let count = taught ? Math.round(each.count * share) : 0;
		if (count > 0) going.push({ ...each, count });
		if (each.count > count) staying.push({ ...each, count: each.count - count });
	}
	return { going, staying };
}

/** First-year seats in a programme seat map: each programme's seats over its years of study. */
export function firstYearSeats(seats: ReadonlyMap<string, number>): number {
	let total = 0;
	for (let [id, count] of seats) total += count / (programmeOf(id)?.years ?? 1);
	return total;
}
