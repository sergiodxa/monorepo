/**
 * Monthly births, deaths and ageing over the city's cohorts. Every rate applies to the counts
 * at the start of the month, residents a full city cannot house leave, and the month's population
 * ledger closes here once every change of the month is booked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";

import { MONTH } from "../calendar";
import { AGE_BANDS, EMIGRANT_PROFILE, stochasticRound, totalPopulation } from "../demography";
import { housingCapacity } from "../indicators";

/** Runs monthly. */
export const demographics: System = {
	name: "demographics",
	interval: MONTH,
	owns: [],
	phases: {
		declare({ world, request }) {
			let cohorts = world.data.population[world.municipality]?.cohorts;
			if (cohorts === undefined) return;
			let random = world.random("demographics");
			let start = [...cohorts];
			let deltas = start.map(() => 0);
			let births = 0;
			let died = 0;
			for (let [index, band] of AGE_BANDS.entries()) {
				let count = start[index] ?? 0;
				births += count * (band.fertility / 12);
				let deaths = Math.min(count, stochasticRound(count * (band.mortality / 12), random));
				let years = band.to - band.from;
				let ageing = Number.isFinite(years)
					? Math.min(count - deaths, stochasticRound(count / (years * 12), random))
					: 0;
				died += deaths;
				deltas[index] = (deltas[index] ?? 0) - deaths - ageing;
				if (index + 1 < deltas.length) deltas[index + 1] = (deltas[index + 1] ?? 0) + ageing;
			}
			let born = stochasticRound(births, random);
			deltas[0] = (deltas[0] ?? 0) + born;
			request("population", { kind: "age", deltas, births: born, deaths: died });

			let excess = totalPopulation(cohorts) - housingCapacity(world);
			if (excess > 0) {
				request("population", {
					kind: "remove",
					count: excess,
					profile: EMIGRANT_PROFILE,
					flow: "evictions",
				});
			}
			request("population", { kind: "close-month" });
		},
	},
};
