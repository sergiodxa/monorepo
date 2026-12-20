/**
 * Weekly migration across the city's border, driven by household budgets. Households move in for
 * vacant homes and open jobs when what they would keep beats the region's income; they leave when
 * out of work with savings spent, or when the region's lead repays the cost of moving.
 *
 * Owns the city's cohorts' arrivals and departures and the savings migrants bring and take; reads the
 * census's stats, buildings and the households account; runs weekly, before demographics.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";

import { WEEK } from "../calendar";
import {
	EMIGRANT_PROFILE,
	MIGRANT_PROFILE,
	removeByProfile,
	splitByProfile,
	stochasticRound,
	totalPopulation,
} from "../demography";
import { arrivingHousehold, cityShare, residentHousehold } from "../households";
import { housingCapacity } from "../indicators";
import { roundCentavos, toCentavos, toUnits } from "../money";

/** Runs weekly, after utilities and before demographics and the census. */
export const migration: System = {
	name: "migration",
	interval: WEEK,
	run(world) {
		let cohorts = world.data.population[world.municipality]?.cohorts;
		if (cohorts === undefined) return;
		let random = world.random("migration");
		let { stats } = world.data;
		let { connections, migration: rules, prices } = world.data.config;
		let { external, households } = world.data.city;

		let offer = arrivingHousehold(world);
		let room = housingCapacity(world) - totalPopulation(cohorts);
		if (offer !== null && offer.workers > 0 && room > 0) {
			let openJobs = stats.jobs - stats.employed + (connections.regionalJobs - stats.commuters);
			let movers = Math.min(offer.dwellings, Math.max(0, openJobs) / offer.workers);
			let choosing = cityShare(offer.value, rules.referenceIncome, rules.elasticity);
			let expected = movers * rules.arrivalShare * choosing * offer.size;
			let arrivals = Math.min(room, stochasticRound(expected, random));
			if (arrivals > 0) {
				for (let [index, count] of splitByProfile(arrivals, MIGRANT_PROFILE).entries()) {
					cohorts[index] = (cohorts[index] ?? 0) + count;
				}
				world.recordPopulation("arrivals", arrivals);
				let savings = toCentavos(arrivals * prices.migrantSavings);
				world.transfer(external, households, savings, "migrant-savings");
			}
		}

		let home = residentHousehold(world);
		if (home === null || home.size === 0) return;
		let homes = totalPopulation(cohorts) / home.size;
		let leaving = 0;
		let gap = (rules.referenceIncome - home.value) * rules.paybackMonths;
		if (gap > rules.movingCost) {
			leaving = homes;
		} else {
			let savings = toUnits(world.balance(households)) / homes;
			let living = home.rent + home.bills + home.schooling + home.healthcare;
			let workersPerHome = stats.laborForce / homes;
			if (savings < living && workersPerHome > 0) leaving = stats.unemployed / workersPerHome;
		}
		let residents = totalPopulation(cohorts);
		let departures = stochasticRound(leaving * rules.departureShare * home.size, random);
		if (departures > 0) {
			let left = removeByProfile(cohorts, departures, EMIGRANT_PROFILE);
			world.recordPopulation("departures", left);
			let share = roundCentavos((world.balance(households) * left) / residents);
			world.transfer(households, external, share, "emigrant-savings");
		}
	},
};
