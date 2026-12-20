/**
 * The figures an experiment records about a world at one moment, as a flat map from a stable
 * metric name to a number. Every experiment reads the world through `collectMetrics` alone, so a
 * change in how the engine stores money or history changes one function here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Simulation } from "~/app/services/simulation/engine";
import type { HouseholdBudget } from "~/app/services/simulation/households";

import { arrivingHousehold } from "~/app/services/simulation/households";
import { households } from "~/app/services/simulation/indicators";
import { toUnits } from "~/app/services/simulation/money";

/** One moment's figures, keyed by metric name. */
export type Metrics = Record<string, number>;

/** The terms of a newcomer's monthly budget an experiment records, which explain arrivals. */
const NEWCOMER_TERMS = [
	"value",
	"wages",
	"rent",
	"incomeTax",
	"bills",
	"schooling",
	"healthcare",
	"recreation",
] as const satisfies ReadonlyArray<keyof HouseholdBudget>;

/** The headline metrics, in the order a comparison lists them before balances and the ledger. */
export const HEADLINE_METRICS = [
	"population",
	"households",
	"jobs",
	"employed",
	"unemployed",
	"commuters",
	"inboundCommuters",
	"treasury",
	"electricity.supply",
	"electricity.demand",
	"water.supply",
	"water.demand",
] as const;

/**
 * The world's figures now: people and jobs from the census, the player's treasury, a newcomer
 * household's monthly budget as `newcomer.<term>` (absent with no vacant home), every account's
 * balance as `balance.<account>`, kW and m³ a day, and last month's ledger by account and reason.
 */
export function collectMetrics(sim: Simulation): Metrics {
	let { stats, accounts, governments, player, ledger } = sim.world.data;
	let treasury = governments[player.government]?.account ?? "";
	let metrics: Metrics = {
		population: stats.population,
		households: sim.world
			.buildings()
			.reduce((sum, building) => sum + households(building, sim.world.content), 0),
		jobs: stats.jobs,
		employed: stats.employed,
		unemployed: stats.unemployed,
		commuters: stats.commuters,
		inboundCommuters: stats.inboundCommuters,
		treasury: money(sim.world.balance(treasury)),
		"electricity.supply": round(stats.electricity.supply),
		"electricity.demand": round(stats.electricity.demand),
		"water.supply": round(stats.water.supply),
		"water.demand": round(stats.water.demand),
	};
	let newcomer = arrivingHousehold(sim.world);
	if (newcomer !== null) {
		for (let term of NEWCOMER_TERMS) metrics[`newcomer.${term}`] = round(newcomer[term]);
	}
	for (let id of Object.keys(accounts).sort()) {
		metrics[`balance.${id}`] = money(sim.world.balance(id));
	}
	for (let account of Object.keys(ledger.previous).sort()) {
		let reasons = ledger.previous[account] ?? {};
		for (let reason of Object.keys(reasons).sort()) {
			metrics[`ledger.${account}.${reason}`] = money(reasons[reason] ?? 0);
		}
	}
	return metrics;
}

/** An amount of the engine's whole centavos in currency units. */
function money(centavos: number): number {
	return toUnits(centavos);
}

/** `value` to two decimals, so recorded series stay readable and compare exactly. */
function round(value: number): number {
	return Math.round(value * 100) / 100;
}

/** Where a metric sorts in a comparison: headlines first, then balances, then the ledger. */
export function metricOrder(a: string, b: string): number {
	let rank = (name: string) => {
		let headline = (HEADLINE_METRICS as ReadonlyArray<string>).indexOf(name);
		if (headline !== -1) return headline;
		if (name.startsWith("newcomer.")) return HEADLINE_METRICS.length;
		return name.startsWith("balance.") ? HEADLINE_METRICS.length + 1 : HEADLINE_METRICS.length + 2;
	};
	let byRank = rank(a) - rank(b);
	if (byRank !== 0 || a === b) return byRank;
	return a < b ? -1 : 1;
}
