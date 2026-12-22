/**
 * The monthly region system: the aggregate cities around the playable one live, earn, pay and
 * build for the month before the economy closes the books, so their flows land in the same
 * month's ledger as the city's.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";

import { MONTH } from "../calendar";
import { totalPopulation } from "../demography";
import { PERSONS_PER_DWELLING, runAggregates } from "../region";

/** Writes only the aggregate cities; their money moves through transfers. */
export const region: System = {
	name: "region",
	interval: MONTH,
	owns: ["aggregates"],
	phases: {
		settle({ world }) {
			runAggregates(world);
		},
	},
	invariants: [
		{
			name: "aggregates-within-limits",
			watch: () => (world) =>
				Object.values(world.data.aggregates)
					.filter(
						(city) =>
							city.developableLand < 0 ||
							city.cohorts.some((count) => count < 0 || !Number.isInteger(count)) ||
							totalPopulation(city.cohorts) > city.capacity.dwellings * PERSONS_PER_DWELLING,
					)
					.map((city) => `${city.territory} has negative land, broken cohorts or the unhoused`),
		},
	],
};
