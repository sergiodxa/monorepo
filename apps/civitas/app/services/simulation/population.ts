/**
 * The population owner: the one place the city's cohorts and its monthly population ledger
 * change. Demographics, migration and the demolish command ask it to add, remove or age people,
 * so every change to the cohorts is booked under a flow and the population always reconciles.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Owner } from "./system";
import type { PopulationFlow } from "./types";

import { removeByProfile, splitByProfile } from "./demography";

/** What the population owner is asked to do, always to the player's city's cohorts. */
export type PopulationRequest =
	/** Adds `count` people split across the age bands by `profile`, booked under `flow`. */
	| { kind: "add"; count: number; profile: ReadonlyArray<number>; flow: PopulationFlow }
	/**
	 * Takes up to `count` people out by `profile`, falling back to whoever is left when a band
	 * runs out, booked under `flow`.
	 */
	| { kind: "remove"; count: number; profile: ReadonlyArray<number>; flow: PopulationFlow }
	/**
	 * Applies a month of births, deaths and ageing: `deltas` changes each band by a signed count,
	 * and the births and deaths it includes are booked.
	 */
	| { kind: "age"; deltas: ReadonlyArray<number>; births: number; deaths: number }
	/** Closes the month's population ledger, so this month's flows become last month's. */
	| { kind: "close-month" };

/**
 * Applies population requests. Each answers with how many people it added or removed, which is
 * fewer than asked only when a removal finds fewer people than requested, and 0 otherwise.
 */
export const population: Owner<PopulationRequest, number> = {
	name: "population",
	owns: ["population", "populationFlows"],
	resolve(world, request) {
		if (request.kind === "close-month") {
			let flows = world.data.populationFlows;
			flows.previous = flows.current;
			flows.current = {};
			return 0;
		}
		let cohorts = world.data.population[world.municipality]?.cohorts;
		if (cohorts === undefined) return 0;
		if (request.kind === "add") {
			for (let [index, count] of splitByProfile(request.count, request.profile).entries()) {
				cohorts[index] = (cohorts[index] ?? 0) + count;
			}
			world.recordPopulation(request.flow, request.count);
			return request.count;
		}
		if (request.kind === "remove") {
			let removed = removeByProfile(cohorts, request.count, request.profile);
			world.recordPopulation(request.flow, removed);
			return removed;
		}
		for (let [index, delta] of request.deltas.entries()) {
			cohorts[index] = (cohorts[index] ?? 0) + delta;
		}
		world.recordPopulation("births", request.births);
		world.recordPopulation("deaths", request.deaths);
		return 0;
	},
};
