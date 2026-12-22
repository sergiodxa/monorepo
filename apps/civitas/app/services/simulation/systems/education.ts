/**
 * Schools: the seats a city's schools can teach given the qualified teachers it has, the pupils
 * who fill them, and the graduates who leave each month holding primary or secondary. Seats
 * without teachers teach nobody, so a city grows its schools by growing its teachers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Site } from "../catchment";
import type { System } from "../system";
import type { Provider } from "../types";
import type { World } from "../world";

import { DAY, MONTH } from "../calendar";
import { reach } from "../catchment";
import { AGE_BANDS, splitByProfile, stochasticRound, students } from "../demography";
import { efficiency } from "../indicators";
import { toCentavos } from "../money";
import { policyFor } from "../policies";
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
	/** Each operating school and the seats its teachers can teach. */
	sites: Site[];
}

/** The longest trip to school, in minutes by road, that pupils make. */
export const SCHOOL_TRAVEL_MINUTES = 40;

/**
 * Seats schools can teach: every operating school's seats, scaled by the share of its
 * teaching positions qualified teachers fill. A game played with `staffing: "any"` staffs
 * every school.
 */
export function schooling(world: World): Schooling {
	let open: Site[] = [];
	let teachersNeeded = 0;
	for (let building of world.buildings()) {
		let capabilities = capabilitiesOf(building, world.content);
		let capacity = capabilities.education ?? 0;
		if (capacity === 0) continue;
		let running = efficiency(building, world.content);
		open.push({ building, capacity: capacity * running });
		teachersNeeded += (capabilities.jobs ?? 0) * TEACHING_SHARE * running;
	}
	let residents = world.data.population[world.municipality];
	let qualified = residents?.qualified ?? emptyQualified(AGE_BANDS.length);
	let teachers = qualifiedWorkers(qualified, AGE_BANDS, "teacher");
	let staffed =
		world.data.config.settings.staffing === "any" || teachersNeeded === 0
			? 1
			: Math.min(1, teachers / teachersNeeded);
	let sites = open.map((site) => ({ ...site, capacity: Math.floor(site.capacity * staffed) }));
	let seats = sites.reduce((sum, site) => sum + site.capacity, 0);
	return { seats, teachersNeeded, teachers, staffed, sites };
}

/** Each school provider and the seats its buildings teach, before staffing. */
function providerSeats(world: World): Array<{ provider: Provider; seats: number }> {
	return Object.values(world.data.providers)
		.filter((provider) => provider.kind === "education")
		.map((provider) => {
			let seats = 0;
			for (let id of provider.buildings) {
				let building = world.data.buildings[id];
				if (building === undefined) continue;
				let capacity = capabilitiesOf(building, world.content).education ?? 0;
				seats += capacity * efficiency(building, world.content);
			}
			return { provider, seats };
		});
}

/**
 * Pays private schools for the month's pupils under the per-student policy in force. Pupils
 * enrolled as the month begins are split across providers by their seats, so each is paid for
 * once; public schools are already paid for through their government's budget.
 */
function payPerStudent(world: World): { enrolled: number; funded: number } {
	let enrolled = world.data.stats.education.enrolled;
	let policy = policyFor(world.data, world.municipality, "school-funding");
	let payer = policy === null ? undefined : world.data.governments[policy.government];
	if (policy === null || payer === undefined || enrolled === 0) return { enrolled, funded: 0 };
	let schools = providerSeats(world);
	let shares = splitByProfile(
		enrolled,
		schools.map((school) => school.seats),
	);
	let funded = 0;
	let rate = toCentavos(policy.parameters.perStudent ?? 0);
	for (let [index, school] of schools.entries()) {
		let pupils = shares[index] ?? 0;
		if (pupils === 0 || school.provider.account === payer.account) continue;
		world.transfer(payer.account, school.provider.account, pupils * rate, "education-payment");
		funded += pupils;
	}
	return { enrolled, funded };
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
			let { seats, staffed, sites } = schooling(world);
			let access = reach(world, pupils, sites, SCHOOL_TRAVEL_MINUTES);
			let enrolled = access.served;
			let { funding } = world.data.stats.education;
			world.data.stats.education = {
				capacity: seats,
				students: pupils,
				enrolled,
				unmet: { unreached: access.unmet["no-reachable-provider"], full: access.unmet.full },
				funding,
			};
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
		/** On the first day of a month, pays private schools for the pupils they enrol. */
		settle({ world }) {
			if (world.data.time % MONTH !== 0) return;
			world.data.stats.education.funding = payPerStudent(world);
		},
	},
	invariants: [
		{
			name: "single-funding",
			watch: () => (world) => {
				let { enrolled, funded } = world.data.stats.education.funding;
				return funded <= enrolled ? [] : [`${funded} pupils paid for of ${enrolled} enrolled`];
			},
		},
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
