/**
 * Higher education after secondary school: the programmes a higher institute teaches, the
 * students in each year of them, and the academic year that moves them on, graduating teachers,
 * nurses and higher technicians from the city's own secondary graduates.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { splitByProfile } from "./demography";

/** A programme of study after secondary school and what it awards. */
export interface Programme {
	id: string;
	/** The qualification its graduates hold. */
	awards: string;
	/** Years of study until graduation. */
	years: number;
	/** The secondary qualifications it admits, each graduate keeping its own until graduation. */
	admits: ReadonlyArray<string>;
	/** Its share of the students entering higher education each year. */
	share: number;
}

/** Students of one programme in one year of study, admitted with one secondary qualification. */
export interface HigherCohort {
	programme: string;
	/** The secondary qualification they hold, which graduation replaces. */
	from: string;
	year: number;
	students: number;
}

/** The higher institute's programmes: four years of teacher training, three of the others. */
export const PROGRAMMES: ReadonlyArray<Programme> = [
	{
		id: "teacher-training",
		awards: "teacher",
		years: 4,
		admits: ["secondary", "secondary-sciences", "secondary-biology", "secondary-computing"],
		share: 0.5,
	},
	{ id: "nursing", awards: "nurse", years: 3, admits: ["secondary-biology"], share: 0.2 },
	{
		id: "higher-technician",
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
];

/**
 * Share of each year's secondary graduates who go on to a higher institute when its seats are
 * within reach: about a third of the half of Argentine graduates who continue their studies.
 */
export const INSTITUTE_SHARE = 0.17;

/** Share of each year's students who leave their programme before the next year. */
export const DROPOUT = 0.15;

/** The academic year's close: who moves on, who graduates with what, and who enters. */
export interface HigherYear {
	roll: HigherCohort[];
	/** Graduates by the secondary qualification they held and the one they now hold. */
	graduates: Array<{ from: string; to: string; count: number }>;
	entrants: number;
}

/** Students on the roll. */
export function studentsOf(roll: ReadonlyArray<HigherCohort>): number {
	return roll.reduce((sum, cohort) => sum + cohort.students, 0);
}

/**
 * The students each programme would admit from this year's secondary graduates, by the
 * qualification they hold. Programmes take their share in catalog order, each from the
 * graduates the ones before it left, so nobody enters twice.
 */
export function applicants(
	graduates: Readonly<Record<string, number>>,
): Array<{ programme: string; from: string; count: number }> {
	let left = new Map(
		PROGRAMMES.flatMap((programme) => programme.admits).map((id) => [id, graduates[id] ?? 0]),
	);
	let total = [...left.values()].reduce((sum, count) => sum + count, 0);
	let wanted = splitByProfile(
		Math.floor(total * INSTITUTE_SHARE),
		PROGRAMMES.map((programme) => programme.share),
	);
	let result: Array<{ programme: string; from: string; count: number }> = [];
	for (let [index, programme] of PROGRAMMES.entries()) {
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
	return result;
}

/**
 * Closes an academic year: every cohort loses its dropouts and moves up a year, the final
 * year graduates, and applicants enter the first year while `seats` hold room, admitted in
 * proportion when they outnumber it.
 */
export function higherYear(
	roll: ReadonlyArray<HigherCohort>,
	graduates: Readonly<Record<string, number>>,
	seats: number,
): HigherYear {
	let next: HigherCohort[] = [];
	let awarded = new Map<string, { from: string; to: string; count: number }>();
	for (let cohort of roll) {
		let programme = PROGRAMMES.find((each) => each.id === cohort.programme);
		if (programme === undefined) continue;
		let staying = Math.round(cohort.students * (1 - DROPOUT));
		if (staying === 0) continue;
		if (cohort.year >= programme.years) {
			let key = `${cohort.from}>${programme.awards}`;
			let entry = awarded.get(key) ?? { from: cohort.from, to: programme.awards, count: 0 };
			entry.count += staying;
			awarded.set(key, entry);
			continue;
		}
		next.push({ ...cohort, year: cohort.year + 1, students: staying });
	}
	let room = Math.max(0, Math.floor(seats) - studentsOf(next));
	let applying = applicants(graduates);
	let admitted = splitByProfile(
		Math.min(
			room,
			applying.reduce((sum, each) => sum + each.count, 0),
		),
		applying.map((each) => each.count),
	);
	let entrants = 0;
	for (let [index, each] of applying.entries()) {
		let count = Math.min(admitted[index] ?? 0, each.count);
		if (count === 0) continue;
		next.push({ programme: each.programme, from: each.from, year: 1, students: count });
		entrants += count;
	}
	return { roll: next, graduates: [...awarded.values()], entrants };
}
