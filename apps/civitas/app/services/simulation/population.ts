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

import { AGE_BANDS, drawByProfile, removeByProfile } from "./demography";
import {
	addToBand,
	awardQualification,
	emptyQualified,
	moveBetweenBands,
	qualificationMix,
	withdrawFromBand,
} from "./qualifications";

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
	 * Applies a month of births, deaths and ageing: `deaths` leave each band, `ageing` moves from
	 * each band to the next with their qualifications, and `births` join the youngest band.
	 */
	| {
			kind: "age";
			deaths: ReadonlyArray<number>;
			ageing: ReadonlyArray<number>;
			births: number;
	  }
	/**
	 * Awards `to` to up to `count` residents of `band` who hold `from` (null for none), leaving
	 * the band's size unchanged; answers how many were awarded.
	 */
	| { kind: "qualify"; band: number; from: string | null; to: string; count: number }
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
		let residents = world.data.population[world.municipality];
		if (residents === undefined) return 0;
		let { cohorts } = residents;
		residents.qualified ??= emptyQualified(cohorts.length);
		let { qualified } = residents;
		if (request.kind === "qualify") {
			let { band, from, to, count } = request;
			return awardQualification(cohorts, qualified, band, from, to, count);
		}
		if (request.kind === "add") {
			let ages = drawByProfile(request.count, request.profile, world.random("arrival-ages"));
			for (let [index, count] of ages.entries()) {
				let band = AGE_BANDS[index];
				addToBand(
					cohorts,
					qualified,
					index,
					count,
					band === undefined ? {} : qualificationMix(band),
					world.random("arrival-qualifications"),
				);
			}
			world.recordPopulation(request.flow, request.count);
			return request.count;
		}
		if (request.kind === "remove") {
			let before = [...cohorts];
			let removed = removeByProfile(
				cohorts,
				request.count,
				request.profile,
				world.random(`${request.flow}-ages`),
			);
			for (let [index, count] of before.entries()) {
				let left = count - (cohorts[index] ?? 0);
				if (left === 0) continue;
				cohorts[index] = count;
				withdrawFromBand(cohorts, qualified, index, left, world.random("leaver-qualifications"));
			}
			world.recordPopulation(request.flow, removed);
			return removed;
		}
		let died = 0;
		for (let [index, deaths] of request.deaths.entries()) {
			died += withdrawFromBand(
				cohorts,
				qualified,
				index,
				deaths,
				world.random("leaver-qualifications"),
			);
		}
		for (let index = cohorts.length - 2; index >= 0; index--) {
			moveBetweenBands(
				cohorts,
				qualified,
				index,
				index + 1,
				request.ageing[index] ?? 0,
				world.random("ageing-qualifications"),
			);
		}
		addToBand(cohorts, qualified, 0, request.births, {});
		world.recordPopulation("births", request.births);
		world.recordPopulation("deaths", died);
		return 0;
	},
};
