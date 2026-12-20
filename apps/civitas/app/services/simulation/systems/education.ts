/**
 * Schools: the seats a city's schools can teach given the qualified teachers it has, the pupils
 * who fill them, and the graduates who leave each month holding primary or secondary. Seats
 * without teachers teach nobody, so a city grows its schools by growing its teachers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";
import type { World } from "../world";

import { DAY, MONTH } from "../calendar";
import { AGE_BANDS, stochasticRound, students } from "../demography";
import { efficiency } from "../indicators";
import { emptyQualified, qualifiedWorkers } from "../qualifications";
import { bandShares, scoreBands } from "../schooling";
import { capabilitiesOf } from "../technology";

/** Share of a school's positions that teach; the rest run the building. */
export const TEACHING_SHARE = 0.7;

/** The national exam's pass mark, which a graduate reaches in their final year. */
export const PASS_SCORE = 70;

/** The age-band index of 5–14 year olds, who finish primary at 12. */
const PRIMARY_BAND = 1;

/** The age-band index of 15–24 year olds, who finish secondary at 18. */
const SECONDARY_BAND = 2;

/** Share of 15–24 year olds who reach the last year of secondary school. */
export const SECONDARY_REACH = 0.6;

/** What the city's schools can teach today. */
export interface Schooling {
	seats: number;
	teachersNeeded: number;
	teachers: number;
	/** Share of seats with a teacher, 1 when no school needs one. */
	staffed: number;
}

/**
 * Seats schools can teach: every operating school's seats, scaled by the share of its
 * teaching positions qualified teachers fill. A game played with `staffing: "any"` staffs
 * every school.
 */
export function schooling(world: World): Schooling {
	let seats = 0;
	let teachersNeeded = 0;
	for (let building of world.buildings()) {
		let capabilities = capabilitiesOf(building, world.content);
		let capacity = capabilities.education ?? 0;
		if (capacity === 0) continue;
		let running = efficiency(building, world.content);
		seats += capacity * running;
		teachersNeeded += (capabilities.jobs ?? 0) * TEACHING_SHARE * running;
	}
	let residents = world.data.population[world.municipality];
	let qualified = residents?.qualified ?? emptyQualified(AGE_BANDS.length);
	let teachers = qualifiedWorkers(qualified, AGE_BANDS, "teacher");
	let staffed =
		world.data.config.settings.staffing === "any" || teachersNeeded === 0
			? 1
			: Math.min(1, teachers / teachersNeeded);
	return { seats: Math.floor(seats * staffed), teachersNeeded, teachers, staffed };
}

/** Runs daily, after census; graduates leave on the first day of each month. */
export const education: System = {
	name: "education",
	interval: DAY,
	owns: ["stats.education"],
	phases: {
		/** Gives every new school a provider before seats are counted. */
		declare({ request }) {
			request("providers", { kind: "sync", service: "education" });
		},
		allocate({ world, request }) {
			let cohorts = world.data.population[world.municipality]?.cohorts ?? [];
			let pupils = Math.floor(students(cohorts));
			let { seats, staffed } = schooling(world);
			let enrolled = Math.min(seats, pupils);
			world.data.stats.education = { capacity: seats, students: pupils, enrolled };
			if (world.data.time % MONTH !== 0 || pupils === 0) return;

			let share = enrolled / pupils;
			let passing = bandShares(scoreBands([PASS_SCORE]), staffed)[1] ?? 0;
			let random = world.random("education");
			let finishing = (band: number) => (cohorts[band] ?? 0) / 10 / 12;
			request("population", {
				kind: "qualify",
				band: PRIMARY_BAND,
				from: null,
				to: "primary",
				count: stochasticRound(finishing(PRIMARY_BAND) * share * passing, random),
			});
			request("population", {
				kind: "qualify",
				band: SECONDARY_BAND,
				from: "primary",
				to: "secondary",
				count: stochasticRound(
					finishing(SECONDARY_BAND) * SECONDARY_REACH * share * passing,
					random,
				),
			});
		},
	},
	invariants: [
		{
			name: "enrollment-within-seats",
			watch: () => (world) => {
				let { capacity, enrolled, students: pupils } = world.data.stats.education;
				if (enrolled <= capacity && enrolled <= pupils) return [];
				return [`${enrolled} enrolled in ${capacity} seats among ${pupils} pupils`];
			},
		},
	],
};
