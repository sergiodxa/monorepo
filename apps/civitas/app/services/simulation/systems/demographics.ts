/**
 * Monthly births, deaths and ageing over the city's cohorts. Every rate applies to the counts
 * at the start of the month, so the order bands are processed in changes nothing, and residents
 * a full city cannot house leave for elsewhere.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";

import { MONTH } from "../calendar";
import {
	AGE_BANDS,
	EMIGRANT_PROFILE,
	removeByProfile,
	stochasticRound,
	totalPopulation,
} from "../demography";
import { housingCapacity } from "../indicators";

/** Runs monthly. */
export const demographics: System = {
	name: "demographics",
	interval: MONTH,
	run(world) {
		let cohorts = world.data.population[world.municipality]?.cohorts;
		if (cohorts === undefined) return;
		let random = world.random("demographics");
		let start = [...cohorts];
		let births = 0;
		for (let [index, band] of AGE_BANDS.entries()) {
			let count = start[index] ?? 0;
			births += count * (band.fertility / 12);
			let deaths = Math.min(count, stochasticRound(count * (band.mortality / 12), random));
			let years = band.to - band.from;
			let ageing = Number.isFinite(years)
				? Math.min(count - deaths, stochasticRound(count / (years * 12), random))
				: 0;
			cohorts[index] = (cohorts[index] ?? 0) - deaths - ageing;
			if (index + 1 < cohorts.length) cohorts[index + 1] = (cohorts[index + 1] ?? 0) + ageing;
		}
		cohorts[0] = (cohorts[0] ?? 0) + stochasticRound(births, random);

		let excess = totalPopulation(cohorts) - housingCapacity(world);
		if (excess > 0) removeByProfile(cohorts, excess, EMIGRANT_PROFILE);
	},
};
