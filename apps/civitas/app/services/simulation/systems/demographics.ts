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
import { ageBandsFor, EMIGRANT_PROFILE, monthOfLife, totalPopulation } from "../demography";
import { housingCapacity } from "../indicators";
import { isConsistent } from "../qualifications";

/** Runs monthly. */
export const demographics: System = {
	name: "demographics",
	interval: MONTH,
	owns: [],
	phases: {
		declare({ world, request }) {
			let cohorts = world.data.population[world.municipality]?.cohorts;
			if (cohorts === undefined) return;
			let { deaths, ageing, births } = monthOfLife(
				cohorts,
				world.random("demographics"),
				ageBandsFor(world.data.config.settings.fertility),
			);
			request("population", { kind: "age", deaths, ageing, births });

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
	invariants: [
		{
			name: "qualified-within-bands",
			watch: () => (world) =>
				Object.entries(world.data.population)
					.filter(([, residents]) => !isConsistent(residents.cohorts, residents.qualified))
					.map(([id]) => `${id} holds more qualified residents than a band has people`),
		},
	],
};
