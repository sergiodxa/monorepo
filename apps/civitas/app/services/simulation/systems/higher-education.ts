/**
 * Higher institutes: the seats their staffed buildings hold within reach of students' homes,
 * the academic year that admits the city's secondary graduates and graduates teachers, nurses
 * and higher technicians, and the province's grant that runs the institutes of a large town.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Site } from "../catchment";
import type { System } from "../system";
import type { HigherEducationStats } from "../types";
import type { World } from "../world";

import { DAY, MONTH, YEAR } from "../calendar";
import { reach } from "../catchment";
import { holderOf } from "../control";
import { totalPopulation } from "../demography";
import { higherYear, PROGRAMMES, studentsOf } from "../higher-education";
import { efficiency } from "../indicators";
import { toCentavos } from "../money";
import { capabilitiesOf } from "../technology";
import { basicWage, typeWage, wageRates } from "../wages";

/** The longest trip to a higher institute, in minutes by road, that students make. */
export const INSTITUTE_TRAVEL_MINUTES = 60;

/** Residents from which the province pays a town's higher institutes to run. */
export const INSTITUTE_FUNDED_FROM = 5_000;

/** The age-band index of 15–24 year olds, who study at an institute and graduate there. */
const STUDENT_BAND = 2;

/** Share of an institute's positions that teach; the rest run the building. */
const LECTURING_SHARE = 0.7;

/** An empty year of higher education, before any institute opens. */
export function noHigherEducation(): HigherEducationStats {
	return { seats: 0, students: 0, staffed: 1, entrants: 0, graduates: {}, funded: false };
}

/**
 * The institutes' seats: each one's capacity by how well it runs and how many of its lecturing
 * posts teachers fill. In a town of 5,000 or more they bring lecturers from the region; a smaller
 * town's take the resident teachers its schools left over this month, and every post is filled when any staff is allowed.
 */
export function instituteSeats(world: World, funded: boolean): { sites: Site[]; staffed: number } {
	let sites: Site[] = [];
	let needed = 0;
	for (let building of world.buildings()) {
		let capabilities = capabilitiesOf(building, world.content);
		let capacity = capabilities.higherEducation ?? 0;
		if (capacity === 0) continue;
		let running = efficiency(building, world.content);
		sites.push({ building, capacity: capacity * running });
		needed += (capabilities.jobs ?? 0) * LECTURING_SHARE * running;
	}
	let staffed = 1;
	if (!funded && world.data.config.settings.staffing !== "any" && needed > 0) {
		let schools = world.data.stats.education.staff;
		let spare = schools === undefined ? 0 : schools.local - schools.needed;
		staffed = Math.min(1, Math.max(0, spare) / needed);
	}
	let staffedSites = sites.map((site) => ({
		...site,
		capacity: Math.floor(site.capacity * staffed),
	}));
	return { sites: staffedSites, staffed };
}

/** Whether the town is large enough for its institutes to be run as a region's: 5,000 or more. */
function provinceFunds(world: World): boolean {
	return residentsOf(world) >= INSTITUTE_FUNDED_FROM;
}

/**
 * The account of the government that holds education over the town: its province, or the town
 * itself where it holds a province's powers, as an autonomous city does.
 */
function educationAccount(world: World): string | null {
	return holderOf(world.data, world.municipality, "education")?.account ?? null;
}

/** Residents of the town. */
function residentsOf(world: World): number {
	return totalPopulation(world.data.population[world.municipality]?.cohorts ?? []);
}

/**
 * The month's running costs of every institute another government owns, upkeep and payroll,
 * paid to it as `education-grant` by the government holding education. Returns the centavos.
 */
function payGrant(world: World): number {
	let province = educationAccount(world);
	if (province === null) return 0;
	let rates = wageRates(world);
	let basic = basicWage(world);
	let paid = 0;
	for (let building of world.buildings()) {
		let type = world.content.buildings[building.type];
		if ((type?.capabilities.higherEducation ?? 0) === 0 || building.owner === province) continue;
		let payroll = building.workers * basic * typeWage(rates, building.type);
		let cost = toCentavos((type?.monthlyUpkeep ?? 0) + payroll);
		paid += world.transfer(province, building.owner, cost, "education-grant");
	}
	return paid;
}

/** Runs daily after education, whose exams close each academic year first. */
export const higherEducation: System = {
	name: "higher-education",
	interval: DAY,
	owns: ["stats.higherEducation", "higherRoll"],
	phases: {
		/**
		 * Counts the seats within reach of students' homes, and at the academic year's close moves
		 * every student on, graduates the final years and admits this year's secondary graduates.
		 */
		allocate({ world, request }) {
			let funded = provinceFunds(world);
			let roll = world.data.higherRoll ?? [];
			let students = studentsOf(roll);
			let { sites, staffed } = instituteSeats(world, funded);
			let previous = world.data.stats.higherEducation ?? noHigherEducation();
			let capacity = sites.reduce((sum, site) => sum + site.capacity, 0);
			let seats =
				capacity === 0 ? 0 : reach(world, capacity, sites, INSTITUTE_TRAVEL_MINUTES).served;
			world.data.stats.higherEducation = { ...previous, seats, students, staffed, funded };
			if (world.data.time === 0 || world.data.time % YEAR !== 0) return;
			if (roll.length === 0 && seats === 0) return;
			let year = higherYear(roll, world.data.stats.education.exams.graduates, seats);
			let graduates: Record<string, number> = {};
			for (let { from, to, count } of year.graduates) {
				let awarded = request("population", {
					kind: "qualify",
					band: STUDENT_BAND,
					from,
					to,
					count,
				});
				graduates[to] = (graduates[to] ?? 0) + awarded;
			}
			world.data.higherRoll = year.roll;
			world.data.stats.higherEducation = {
				seats,
				students: studentsOf(year.roll),
				staffed,
				funded,
				entrants: year.entrants,
				graduates,
			};
		},
		/** On the first day of a month, the province pays a large town's institutes to run. */
		settle({ world }) {
			if (world.data.time % MONTH !== 0 || !provinceFunds(world)) return;
			let stats = world.data.stats.higherEducation;
			if (stats !== undefined) stats.grant = payGrant(world);
		},
	},
	invariants: [
		{
			name: "every-student-in-a-year-of-a-programme",
			watch: () => (world) =>
				(world.data.higherRoll ?? []).flatMap((cohort) => {
					let programme = PROGRAMMES.find((each) => each.id === cohort.programme);
					if (programme === undefined) return [`students in unknown programme ${cohort.programme}`];
					if (cohort.year < 1 || cohort.year > programme.years || cohort.students <= 0) {
						return [`${cohort.students} in year ${cohort.year} of ${cohort.programme}`];
					}
					return [];
				}),
		},
	],
};
