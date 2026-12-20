/**
 * Example experiment: the grid city's income tax set to 10% against 25% from year 2. Both arms
 * share the first two years exactly, so every difference after that comes from the rate and
 * what the model makes of it: migration, spending, rent and the treasury's receipts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ExperimentDefinition } from "../definition";

/** Ten years of the grid city, sampled monthly, compared at year 2, year 5 and the end. */
export default {
	name: "income-tax",
	description: "The player's income tax at 10% against 25%, from year 2",
	base: {
		seed: "civitas",
		script: [{ type: "layout", layout: "grid" }],
	},
	variants: [
		{
			name: "income-10",
			description: "Income tax set to 10% at the start of year 3",
			changes: [
				{ at: { years: 2 }, commands: [{ type: "set-tax-rate", tax: "income", rate: 0.1 }] },
			],
		},
		{
			name: "income-25",
			description: "Income tax set to 25% at the start of year 3",
			changes: [
				{ at: { years: 2 }, commands: [{ type: "set-tax-rate", tax: "income", rate: 0.25 }] },
			],
		},
	],
	duration: { years: 10 },
	sampleEvery: { months: 1 },
	checkpoints: [{ years: 2 }, { years: 5 }],
} satisfies ExperimentDefinition;
