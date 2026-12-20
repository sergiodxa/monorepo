/**
 * Weekly migration across the city's border. People come for jobs, local or within commuting
 * reach, when there are homes for them and those homes have services, and fewer come when
 * income tax is high; people leave when unemployment rises or services fail.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";
import type { World } from "../world";

import { WEEK } from "../calendar";
import { BUILDING_TYPES } from "../catalog";
import {
	EMIGRANT_PROFILE,
	MIGRANT_PROFILE,
	removeByProfile,
	splitByProfile,
	stochasticRound,
	totalPopulation,
} from "../demography";
import { efficiency, housingCapacity } from "../indicators";
import { toCentavos } from "../money";

/** Share of the week's potential arrivals who actually come. */
const ARRIVAL_RATE = 0.35;

/** Residents each open job draws: the worker and their dependants. */
const PEOPLE_PER_JOB = 1.5;

/** The unemployment rate above which the jobless start leaving. */
const UNEMPLOYMENT_TOLERANCE = 0.08;

/** Share of the unemployed above tolerance who leave each week. */
const DEPARTURE_RATE = 0.15;

/** Runs weekly, after the census and development. */
export const migration: System = {
	name: "migration",
	interval: WEEK,
	run(world) {
		let cohorts = world.data.population[world.municipality]?.cohorts;
		if (cohorts === undefined) return;
		let random = world.random("migration");
		let stats = world.data.stats;
		let residents = totalPopulation(cohorts);
		let vacancies = housingCapacity(world) - residents;
		let quality = homeQuality(world);
		let incomeTax = world.data.governments[world.data.player.government]?.taxRates.income ?? 0;
		let taxAppeal = Math.max(0, 1 - incomeTax * 2);

		let openJobs =
			stats.jobs - stats.employed + (world.data.config.connections.regionalJobs - stats.commuters);
		let expected = Math.max(0, openJobs) * PEOPLE_PER_JOB * ARRIVAL_RATE * quality * taxAppeal;
		let arrivals = Math.min(Math.max(0, vacancies), stochasticRound(expected, random));
		if (arrivals > 0) {
			for (let [index, count] of splitByProfile(arrivals, MIGRANT_PROFILE).entries()) {
				cohorts[index] = (cohorts[index] ?? 0) + count;
			}
			world.recordPopulation("arrivals", arrivals);
			let { external, households } = world.data.city;
			world.transfer(
				external,
				households,
				toCentavos(arrivals * world.data.config.prices.migrantSavings),
				"migrant-savings",
			);
		}

		let rate = stats.laborForce === 0 ? 0 : stats.unemployed / stats.laborForce;
		let jobless =
			rate > UNEMPLOYMENT_TOLERANCE ? stats.unemployed * DEPARTURE_RATE * PEOPLE_PER_JOB : 0;
		let unserved = residents * Math.max(0, 0.5 - quality) * 0.1;
		let departures = stochasticRound(jobless + unserved, random);
		if (departures > 0) {
			world.recordPopulation("departures", removeByProfile(cohorts, departures, EMIGRANT_PROFILE));
		}
	},
};

/** Average service efficiency of the city's homes, weighted by how many each houses. */
function homeQuality(world: World): number {
	let weighted = 0;
	let homes = 0;
	for (let building of world.buildings()) {
		let housing = BUILDING_TYPES[building.type]?.capabilities.housing ?? 0;
		if (housing === 0 || building.status !== "operating" || !building.connected) continue;
		weighted += housing * efficiency(building);
		homes += housing;
	}
	return homes === 0 ? 0 : weighted / homes;
}
