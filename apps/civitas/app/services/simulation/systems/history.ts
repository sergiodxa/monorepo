/**
 * The monthly history: when a month closes, one record of the city's counts, population flows,
 * books and network load, kept up to the world's `historyMonths` so charts and diagnostics can
 * show how the city got where it is. It owns `history` and reads every other system's output.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";
import type { AccountMonth, FuelMonth, MonthlyRecord } from "../types";
import type { World } from "../world";

import { MONTH } from "../calendar";
import { pumpPriceIn } from "../fuel-purchases";
import { households } from "../indicators";

/**
 * Runs monthly, last, after demographics has closed the month's population flows and the economy
 * its books, so the record reads the month just ended.
 */
export const history: System = {
	name: "history",
	interval: MONTH,
	owns: ["history"],
	phases: {
		publish({ world }) {
			let record = monthlyRecord(world);
			let series = world.data.history;
			series.push(record);
			let excess = series.length - world.data.config.historyMonths;
			if (excess > 0) series.splice(0, excess);
			world.changes.push({ type: "history", record: structuredClone(record) });
		},
	},
};

/** The record of the month that just closed. */
export function monthlyRecord(world: World): MonthlyRecord {
	let { stats, populationFlows, city } = world.data;
	let flows = populationFlows.previous;
	return {
		month: Math.round(world.data.time / MONTH),
		population: stats.population,
		households: world
			.buildings()
			.reduce((sum, building) => sum + households(building, world.content), 0),
		housingCapacity: stats.housingCapacity,
		jobs: stats.jobs,
		employed: stats.employed,
		commuters: stats.commuters,
		inboundCommuters: stats.inboundCommuters,
		unemployed: stats.unemployed,
		births: flows.births ?? 0,
		deaths: flows.deaths ?? 0,
		arrivals: flows.arrivals ?? 0,
		departures: flows.departures ?? 0,
		evictions: flows.evictions ?? 0,
		treasury: world.balance(city.municipality),
		accounts: {
			treasury: accountMonth(world, city.municipality),
			households: accountMonth(world, city.households),
			businesses: accountMonth(world, city.businesses),
		},
		electricity: { supply: stats.electricity.supply, demand: stats.electricity.demand },
		water: { supply: stats.water.supply, demand: stats.water.demand },
		demand: { ...stats.demand },
		...(world.data.fuel === undefined ? {} : { fuel: fuelMonth(world) }),
	};
}

/** Ledger reasons that pay for fuel or gas, or for a fuel policy. */
const FUEL_REASONS: ReadonlyArray<string> = [
	"commuting-fuel",
	"freight-fuel",
	"generation-fuel",
	"generation-gas",
	"fuel-tax",
	"fuel-subsidy",
];

/**
 * The fuel market now and what the city's accounts spent on fuel over the month just closed. An
 * account that bought none spent 0, a figure a saved game restores unchanged.
 */
function fuelMonth(world: World): FuelMonth {
	let { fuel, city, ledger } = world.data;
	let spent = (account: string) =>
		0 -
		FUEL_REASONS.reduce(
			(sum, reason) => sum + Math.min(0, ledger.previous[account]?.[reason] ?? 0),
			0,
		);
	return {
		oil: fuel?.oil.price ?? 0,
		pump: pumpPriceIn(world),
		electricShare: fuel?.electricShare ?? 0,
		spending: {
			households: spent(city.households),
			businesses: spent(city.businesses),
			treasury: spent(city.municipality),
		},
	};
}

/** An account's income and expenses over the month the economy last closed. */
function accountMonth(world: World, account: string): AccountMonth {
	let month: AccountMonth = { income: 0, expenses: 0 };
	for (let amount of Object.values(world.data.ledger.previous[account] ?? {})) {
		if (amount > 0) month.income += amount;
		else month.expenses -= amount;
	}
	return month;
}
