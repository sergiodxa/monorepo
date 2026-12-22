/**
 * Founding mode: a scenario's developed start, built at minute 0. Its opening runs through the
 * ordinary commands, so every site rule holds, while its buildings stand finished and its costs
 * come from the region as founding capital, so the city starts at the scenario's balances.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { ContentSet } from "~/app/services/content/load";

import { validateScenario } from "~/app/services/content/scenario";

import type { SimulationOptions } from "./engine";
import type { Scenario } from "./scenario";
import type { WorldConfig } from "./types";
import type { World } from "./world";

import { MONTH } from "./calendar";
import { Simulation } from "./engine";
import { toCentavos } from "./money";
import { applyOpening } from "./opening";
import { population } from "./population";
import { checkWorld, startFromState } from "./start";

/** The ledger reason and population flow every founding transfer and arrival is booked under. */
export const FOUNDING = "founding";

/**
 * What each government account is lent while the opening runs, in centavos: enough for any
 * opening, all of it returned afterwards, so the region bears exactly what the opening cost.
 */
const FOUNDING_FLOAT = 1_000_000_000_000;

/** Why a scenario could not be founded. */
export class FoundingRefused extends Error {
	readonly code: "invalid-scenario" | "opening-refused" | "unknown-account" | "invalid-world";

	constructor(code: FoundingRefused["code"], message: string) {
		super(message);
		this.name = "FoundingRefused";
		this.code = code;
	}
}

/**
 * Founds `scenario`: its stored start, or the world with its opening finished, population,
 * balances, one allocate pass and warmup; a scenario with none of these founds as
 * `Simulation.create` does. A refused opening step or a broken world refuses, saying why.
 */
export function foundScenario(
	config: Partial<WorldConfig>,
	scenario: Scenario,
	options: SimulationOptions & { content?: ContentSet } = {},
): Result<Simulation, FoundingRefused> {
	let checked = validateScenario("scenario", scenario);
	if (isFailure(checked)) {
		return failure(new FoundingRefused("invalid-scenario", checked.error.message));
	}
	if (scenario.start !== undefined) {
		let started = startFromState(scenario.start, options);
		if (isFailure(started)) {
			return failure(new FoundingRefused("invalid-world", started.error.message));
		}
		return started;
	}
	let sim = Simulation.create(config, { ...options, scenario });
	if (!isDeveloped(scenario)) return success(sim);
	let { world } = sim;
	let accounts = governmentAccounts(world);
	let before = new Map(accounts.map((account) => [account, world.balance(account)]));
	for (let account of accounts) {
		world.transfer(world.data.city.external, account, FOUNDING_FLOAT, FOUNDING);
	}
	let [refused] = applyOpening(sim, scenario.opening ?? []);
	if (refused !== undefined) {
		let message = `The opening step "${refused.step}" was refused: ${refused.message} (${refused.code})`;
		return failure(new FoundingRefused("opening-refused", message));
	}
	for (let account of accounts) {
		let left = world.balance(account) - (before.get(account) ?? 0);
		if (left > 0) world.transfer(account, world.data.city.external, left, FOUNDING);
	}
	finishConstruction(world);
	let placed = placeBalances(world, scenario.balances ?? {});
	if (isFailure(placed)) return placed;
	let residents = scenario.population ?? [];
	let count = residents.reduce((sum, band) => sum + band, 0);
	if (count > 0) {
		population.resolve(world, { kind: "add", count, profile: residents, flow: FOUNDING });
	}
	sim.settle();
	sim.advanceTo(sim.time + (scenario.warmupMonths ?? 0) * MONTH);
	world.changes.flush();
	let problem = checkWorld(world);
	if (problem !== null) return failure(new FoundingRefused("invalid-world", problem.message));
	return success(sim);
}

/** Whether a scenario starts developed: anything besides its territories and governments. */
export function isDeveloped(scenario: Scenario): boolean {
	return (
		scenario.start !== undefined ||
		(scenario.opening?.length ?? 0) > 0 ||
		(scenario.population?.length ?? 0) > 0 ||
		Object.keys(scenario.balances ?? {}).length > 0 ||
		(scenario.warmupMonths ?? 0) > 0
	);
}

/** Every government's account, in id order, as the founding float is lent to each. */
function governmentAccounts(world: World): string[] {
	return Object.keys(world.data.governments)
		.sort()
		.map((id) => `a-${id}`)
		.filter((account) => world.data.accounts[account] !== undefined);
}

/** Finishes every building under construction, as if it was built before the game began. */
function finishConstruction(world: World) {
	let finished = new Set<string>();
	for (let building of world.buildings()) {
		if (building.status !== "construction") continue;
		building.status = "operating";
		delete building.completesAt;
		finished.add(building.id);
		world.touchBuilding(building);
	}
	world.data.events = world.data.events.filter(
		(event) => event.type !== "construction-complete" || !finished.has(event.building),
	);
}

/**
 * Sets each named account to exactly its opening balance, moving the difference to or from the
 * region, so the books show what the city started with.
 */
function placeBalances(
	world: World,
	balances: Readonly<Record<string, number>>,
): Result<null, FoundingRefused> {
	for (let [name, units] of Object.entries(balances)) {
		let account = accountFor(world, name);
		if (account === null) {
			return failure(new FoundingRefused("unknown-account", `No account is named ${name}`));
		}
		let difference = toCentavos(units) - world.balance(account);
		if (difference > 0) world.transfer(world.data.city.external, account, difference, FOUNDING);
		if (difference < 0) world.transfer(account, world.data.city.external, -difference, FOUNDING);
	}
	return success(null);
}

/** The account a scenario's balance name means, or null when it names none. */
function accountFor(world: World, name: string): string | null {
	if (name === "households") return world.data.city.households;
	if (name === "businesses") return world.data.city.businesses;
	let account = `a-${name}`;
	return world.data.governments[name] !== undefined && world.data.accounts[account] !== undefined
		? account
		: null;
}
