/**
 * `simulate`: founds a world from a seed, lays out the starter city with a generator and a water
 * pump beside the highway, and runs it headless, printing one row of figures per simulated year.
 * It writes nothing, so a run is safe to repeat, and the same flags always print the same table.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createCommand, failure, success } from "@sdxc/cli";
import { isFailure } from "@sdxc/result";

import type { Simulation } from "~/app/services/simulation/engine";

import commandset from "~/app/commands";
import { resolveStart } from "~/app/services/content/files";
import { YEAR } from "~/app/services/simulation/calendar";
import { foundScenario, isDeveloped } from "~/app/services/simulation/founding";
import { buildStarterUtilities, layoutStarterCity } from "~/app/services/simulation/layouts";
import { toUnits } from "~/app/services/simulation/money";

/** One simulated year's closing figures. */
export interface YearReport {
	year: number;
	population: number;
	housingCapacity: number;
	jobs: number;
	employed: number;
	commuters: number;
	unemployed: number;
	/** The player government's balance, in whole currency units. */
	treasury: number;
	households: number;
	businesses: number;
	/** kW drawn and kW available, local production plus imports. */
	electricity: { use: number; supply: number };
	/** m³ a day drawn and available. */
	water: { use: number; supply: number };
}

/** The table's columns, each a heading and how it prints a row. */
const COLUMNS: ReadonlyArray<{ heading: string; cell: (row: YearReport) => string }> = [
	{ heading: "Year", cell: (row) => String(row.year) },
	{ heading: "Population", cell: (row) => `${row.population}/${row.housingCapacity}` },
	{ heading: "Jobs", cell: (row) => String(row.jobs) },
	{ heading: "Employed", cell: (row) => String(row.employed) },
	{ heading: "Commuters", cell: (row) => String(row.commuters) },
	{ heading: "Unemployed", cell: (row) => String(row.unemployed) },
	{ heading: "Treasury", cell: (row) => money(row.treasury) },
	{ heading: "Households", cell: (row) => money(row.households) },
	{ heading: "Businesses", cell: (row) => money(row.businesses) },
	{ heading: "Power kW", cell: (row) => `${row.electricity.use}/${row.electricity.supply}` },
	{ heading: "Water m³/d", cell: (row) => `${row.water.use}/${row.water.supply}` },
];

/** Runs the world year by year; with `--json` the rows print as one document a script can read. */
export default createCommand(commandset.simulate, async (ctx) => {
	let start = await resolveStart({
		content: ctx.flags.content,
		scenario: ctx.flags.scenario,
		cwd: ctx.cwd,
	});
	if (isFailure(start)) return failure(start.error);
	let { content, id, scenario } = start.data;
	let founded = foundScenario({ seed: ctx.flags.seed }, scenario, {
		content,
		trackChanges: false,
	});
	if (isFailure(founded)) return failure(founded.error);
	let sim = founded.data;
	let developed = isDeveloped(scenario);
	if (!developed) {
		let layout = layoutStarterCity(sim);
		if (isFailure(layout)) return failure(layout.error);
		let plants = buildStarterUtilities(sim, layout.data);
		if (isFailure(plants)) return failure(plants.error);
	}
	let layout = developed ? null : ctx.flags.layout;
	let origin = sim.time;

	let rows: YearReport[] = [];
	for (let year = 1; year <= ctx.flags.years; year++) {
		sim.advanceTo(origin + year * YEAR);
		rows.push(report(sim, year));
	}

	if (ctx.flags.json) {
		let document = { seed: ctx.flags.seed, scenario: id, layout, years: rows };
		ctx.stdout(`${JSON.stringify(document, null, 2)}\n`);
		return success();
	}
	let city = layout === null ? `scenario ${id}` : `${layout} layout`;
	ctx.stdout(`Seed ${ctx.flags.seed}, ${city}\n\n${table(rows)}`);
	return success();
});

/** The figures `sim` closes `year` with. */
function report(sim: Simulation, year: number): YearReport {
	let { stats, city, governments, player } = sim.world.data;
	let treasury = governments[player.government]?.account ?? "";
	return {
		year,
		population: stats.population,
		housingCapacity: stats.housingCapacity,
		jobs: stats.jobs,
		employed: stats.employed,
		commuters: stats.commuters,
		unemployed: stats.unemployed,
		treasury: Math.round(toUnits(sim.world.balance(treasury))),
		households: Math.round(toUnits(sim.world.balance(city.households))),
		businesses: Math.round(toUnits(sim.world.balance(city.businesses))),
		electricity: {
			use: Math.round(stats.electricity.demand),
			supply: Math.round(stats.electricity.supply),
		},
		water: { use: Math.round(stats.water.demand), supply: Math.round(stats.water.supply) },
	};
}

/** The rows as right-aligned columns under a heading line. */
function table(rows: YearReport[]): string {
	let cells = [
		COLUMNS.map((column) => column.heading),
		...rows.map((row) => COLUMNS.map((column) => column.cell(row))),
	];
	let widths = COLUMNS.map((_, index) =>
		Math.max(...cells.map((line) => line[index]?.length ?? 0)),
	);
	return cells
		.map((line) => `${line.map((cell, index) => cell.padStart(widths[index] ?? 0)).join("  ")}\n`)
		.join("");
}

/** A balance as whole units with thousands separators. */
function money(amount: number): string {
	return amount.toLocaleString("en-US", { maximumFractionDigits: 0 });
}
