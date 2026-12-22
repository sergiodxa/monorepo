/**
 * The population owner: the one place the city's cohorts and its monthly population ledger
 * change. Demographics, migration and the demolish command ask it to add, remove or age people,
 * so every change to the cohorts is booked under a flow and the population always reconciles.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AgeBand } from "./demography";
import type { Owner } from "./system";
import type { PopulationFlow } from "./types";

import { AGE_BANDS, drawByProfile, removeByProfile, totalPopulation } from "./demography";
import {
	addToBand,
	awardQualification,
	emptyQualified,
	moveBetweenBands,
	qualificationMix,
	withdrawFromBand,
	withdrawHolders,
} from "./qualifications";
import { BUENOS_AIRES_MIX, reconcileClasses, splitByClass } from "./social-classes";

/**
 * The qualifications arrivals of `band` bring: every one holds `qualification` when one is
 * named, and otherwise they hold what people of their age typically do.
 */
function arrivalMix(
	qualification: string | undefined,
	band: AgeBand | undefined,
): Readonly<Record<string, number>> {
	if (qualification !== undefined) return { [qualification]: 1 };
	return band === undefined ? {} : qualificationMix(band);
}

/** What the population owner is asked to do, always to the player's city's cohorts. */
export type PopulationRequest =
	/**
	 * Adds `count` people split across the age bands by `profile` and across the social classes
	 * by `classes` (the starting mix when omitted), booked under `flow`. With `qualification`
	 * every one of them holds it; otherwise they bring the qualifications typical of their age.
	 */
	| {
			kind: "add";
			count: number;
			profile: ReadonlyArray<number>;
			flow: PopulationFlow;
			classes?: ReadonlyArray<number>;
			qualification?: string;
	  }
	/**
	 * Takes up to `count` holders of `qualification` itself out of `band`, from the city's own
	 * class mix, booked under `flow`; answers how many left.
	 */
	| {
			kind: "remove-holders";
			band: number;
			qualification: string;
			count: number;
			flow: PopulationFlow;
	  }
	/**
	 * Takes up to `count` people out by `profile`, falling back to whoever is left when a band
	 * runs out, and from the classes by `classes` (as the city's own mix when omitted), booked
	 * under `flow`.
	 */
	| {
			kind: "remove";
			count: number;
			profile: ReadonlyArray<number>;
			flow: PopulationFlow;
			classes?: ReadonlyArray<number>;
	  }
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
		residents.classes ??= splitByClass(totalPopulation(cohorts), BUENOS_AIRES_MIX);
		let { qualified, classes } = residents;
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
					arrivalMix(request.qualification, band),
					world.random("arrival-qualifications"),
				);
			}
			addClasses(classes, splitByClass(request.count, request.classes ?? BUENOS_AIRES_MIX));
			reconcileClasses(classes, totalPopulation(cohorts), BUENOS_AIRES_MIX);
			world.recordPopulation(request.flow, request.count);
			return request.count;
		}
		if (request.kind === "remove-holders") {
			let left = withdrawHolders(
				cohorts,
				qualified,
				request.band,
				request.qualification,
				request.count,
			);
			takeClasses(classes, left, classes);
			reconcileClasses(classes, totalPopulation(cohorts), BUENOS_AIRES_MIX);
			world.recordPopulation(request.flow, left);
			return left;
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
			takeClasses(classes, removed, request.classes ?? classes);
			reconcileClasses(classes, totalPopulation(cohorts), BUENOS_AIRES_MIX);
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
		let mix = [...classes];
		takeClasses(classes, died, mix);
		addClasses(classes, splitByClass(request.births, mix));
		reconcileClasses(classes, totalPopulation(cohorts), BUENOS_AIRES_MIX);
		world.recordPopulation("births", request.births);
		world.recordPopulation("deaths", died);
		return 0;
	},
};

/** Adds `parts` to the class counts. */
function addClasses(classes: number[], parts: ReadonlyArray<number>) {
	for (let [index, count] of parts.entries()) classes[index] = (classes[index] ?? 0) + count;
}

/**
 * Takes `count` people from the classes by `weights`, never more than a class holds; a shortfall
 * comes from whichever classes still hold people, so exactly `count` leave while any remain.
 */
function takeClasses(classes: number[], count: number, weights: ReadonlyArray<number>) {
	let left = count;
	for (let [index, part] of splitByClass(count, weights).entries()) {
		let taken = Math.min(part, classes[index] ?? 0);
		classes[index] = (classes[index] ?? 0) - taken;
		left -= taken;
	}
	for (let index = 0; index < classes.length && left > 0; index++) {
		let taken = Math.min(left, classes[index] ?? 0);
		classes[index] = (classes[index] ?? 0) - taken;
		left -= taken;
	}
}
