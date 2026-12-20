/**
 * Property tests for the engine's accounting identities: seeded runs of random commands and
 * random waits, with every invariant checked after every tick, so a sequence no hand-written
 * test thought of still cannot create money or people, overfill homes, or overstaff jobs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Random } from "@sdxc/random";

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { Command } from "./commands";
import type { Simulation } from "./engine";
import type { PopulationLedger } from "./types";

import { YEAR } from "./calendar";
import { BUILDING_TYPES, ZONE } from "./catalog";
import { totalPopulation } from "./demography";
import { population } from "./indicators";

/** Seeds of the random sequences; each one is a different run of commands and waits. */
const SEEDS = ["prop-1", "prop-2", "prop-3", "prop-4"];

/** How long each run lasts, in simulated minutes. */
const RUN_LENGTH = YEAR;

/** The longest wait between two commands, in ticks. */
const LONGEST_WAIT = 72;

/** Every building type a government may place. */
const PLACEABLE = Object.values(BUILDING_TYPES)
	.filter((type) => type.developer === "government")
	.map((type) => type.id);

/** Every zone name a command may give. */
const ZONES = Object.keys(ZONE) as Array<keyof typeof ZONE>;

/** People added to the city by a month's flows, less people removed. */
function netFlow(flows: PopulationLedger["current"]): number {
	return (
		(flows.births ?? 0) +
		(flows.arrivals ?? 0) -
		(flows.deaths ?? 0) -
		(flows.departures ?? 0) -
		(flows.evictions ?? 0)
	);
}

/** A random tile near the starter city, where commands have something to act on. */
function nearCity(sim: Simulation, random: Random) {
	let { width, height } = sim.world.data.config;
	return { x: random.int(0, width - 1), y: random.int(Math.floor(height / 4), height - 1) };
}

/**
 * One random command, from every kind the player issues and some no interface would send:
 * other actors, rates out of range, areas past the map's edge.
 */
function randomCommand(sim: Simulation, random: Random): Command {
	let actor = random.next() < 0.85 ? sim.player : "g-ar";
	let at = nearCity(sim, random);
	let kind = random.int(0, 5);
	if (kind === 0) {
		let building = PLACEABLE[random.int(0, PLACEABLE.length - 1)] ?? "park";
		return { type: "place-building", actor, building, ...at };
	}
	if (kind === 1) {
		let to = { x: at.x + random.int(-8, 8), y: at.y + random.int(-8, 8) };
		return { type: "build-road", actor, from: at, to };
	}
	if (kind === 2) {
		let zone = ZONES[random.int(0, ZONES.length - 1)] ?? "residential";
		let area = { ...at, width: random.int(1, 8), height: random.int(1, 8) };
		return { type: "zone", actor, zone, area };
	}
	if (kind === 3) return { type: "demolish", actor, ...at };
	if (kind === 4) {
		let tax = random.next() < 0.5 ? "income" : "property";
		return { type: "set-tax-rate", actor, tax, rate: random.float(-0.1, 0.6) } as Command;
	}
	let area = { ...at, width: random.int(1, 4), height: random.int(1, 4) };
	return { type: "grade", actor, area, elevation: random.int(-4, 60) };
}

/**
 * Checks every invariant the engine promises at any moment, naming the run and tick on failure
 * so the sequence can be replayed.
 */
function expectConsistent(sim: Simulation, initialMoney: number, where: string) {
	let { world } = sim;
	let accounts = Object.values(world.data.accounts);
	let money = accounts.reduce((sum, account) => sum + account.balance, 0);
	expect(money, `${where}: money is conserved to the centavo`).toBe(initialMoney);
	for (let account of accounts) {
		expect(
			Number.isSafeInteger(account.balance),
			`${where}: ${account.id} holds whole centavos`,
		).toBe(true);
		if (account.unbounded) continue;
		expect(account.balance, `${where}: ${account.id} stays solvent`).toBeGreaterThanOrEqual(0);
	}
	for (let side of [world.data.ledger.current, world.data.ledger.previous]) {
		let byReason = new Map<string, number>();
		for (let entries of Object.values(side)) {
			for (let [reason, amount] of Object.entries(entries)) {
				byReason.set(reason, (byReason.get(reason) ?? 0) + amount);
			}
		}
		for (let [reason, net] of byReason) {
			expect(net, `${where}: ${reason} nets to zero across accounts`).toBe(0);
		}
	}

	let residents = 0;
	let workers = 0;
	for (let building of world.buildings()) {
		let capabilities = BUILDING_TYPES[building.type]?.capabilities ?? {};
		expect(building.residents, `${where}: ${building.id} housing`).toBeLessThanOrEqual(
			capabilities.housing ?? 0,
		);
		expect(building.workers, `${where}: ${building.id} jobs`).toBeLessThanOrEqual(
			capabilities.jobs ?? 0,
		);
		residents += building.residents;
		workers += building.workers;
	}
	let housing = world
		.buildings()
		.filter((building) => building.status === "operating")
		.reduce((sum, building) => sum + (BUILDING_TYPES[building.type]?.capabilities.housing ?? 0), 0);
	expect(population(world), `${where}: residents fit the housing`).toBeLessThanOrEqual(housing);
	expect(residents, `${where}: housed residents exist`).toBeLessThanOrEqual(population(world));
	let { employed, inboundCommuters, laborForce } = world.data.stats;
	expect(employed, `${where}: resident workers come from the labour force`).toBeLessThanOrEqual(
		laborForce,
	);
	expect(inboundCommuters, `${where}: inbound commuters fit the regional pool`).toBeLessThanOrEqual(
		world.data.config.connections.regionalLabor,
	);
	expect(
		workers,
		`${where}: every worker is a resident or an inbound commuter`,
	).toBeLessThanOrEqual(employed + inboundCommuters);
	let cohorts = world.data.population[world.municipality]?.cohorts ?? [];
	for (let count of cohorts) {
		expect(Number.isInteger(count) && count >= 0, `${where}: cohorts are counts`).toBe(true);
	}
}

describe("invariants under random commands", () => {
	for (let seed of SEEDS) {
		test(`seed ${seed} keeps money, people, homes and jobs consistent for a year`, () => {
			let random = createRandom(seed);
			let sim = createSmallWorld({ seed }, { trackChanges: false });
			buildStarterUtilities(sim, layoutStarterCity(sim));
			let initialMoney = Object.values(sim.world.data.accounts).reduce(
				(sum, account) => sum + account.balance,
				0,
			);
			let closed = sim.world.data.populationFlows.previous;
			let anchor = population(sim.world) - netFlow(sim.world.data.populationFlows.current);
			let commands = 0;

			while (sim.world.data.time < RUN_LENGTH) {
				let command = randomCommand(sim, random);
				sim.execute(command);
				commands++;
				let where = `${seed} after command ${commands} (${command.type})`;
				expectConsistent(sim, initialMoney, where);
				let flows = sim.world.data.populationFlows;
				expect(anchor + netFlow(flows.current), `${where}: population reconciles`).toBe(
					population(sim.world),
				);

				for (let wait = random.int(1, LONGEST_WAIT); wait > 0; wait--) {
					sim.step();
					let tick = `${seed} at minute ${sim.world.data.time}`;
					expectConsistent(sim, initialMoney, tick);
					flows = sim.world.data.populationFlows;
					if (flows.previous !== closed) {
						expect(
							anchor + netFlow(flows.previous) + netFlow(flows.current),
							`${tick}: the closed month reconciles`,
						).toBe(population(sim.world));
						anchor += netFlow(flows.previous);
						closed = flows.previous;
					}
					expect(anchor + netFlow(flows.current), `${tick}: population reconciles`).toBe(
						population(sim.world),
					);
				}
			}

			expect(
				totalPopulation(sim.world.data.population[sim.world.municipality]?.cohorts ?? []),
			).toBe(population(sim.world));
			expect(commands).toBeGreaterThan(100);
		});
	}
});
