/**
 * The engine's promises as checks, and a harness that hunts for a breach: seeded runs of random
 * commands and waits, every invariant checked after every step, then the run replayed from
 * scratch and from a mid-run save, which must both end exactly where it did.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Random } from "@sdxc/random";

import { createRandom } from "@sdxc/random";
import { isFailure } from "@sdxc/result";

import type { Zone } from "./catalog";
import type { Command } from "./commands";
import type { Point } from "./geometry";
import type { Network } from "./road-graph";
import type { PopulationLedger, WorldConfig, WorldState } from "./types";
import type { World } from "./world";

import { MONTH } from "./calendar";
import { BUILDING_TYPES, ROAD, TERRAIN, ZONE } from "./catalog";
import { SYSTEMS, Simulation } from "./engine";
import { rectTiles } from "./geometry";
import { population } from "./indicators";
import { buildStarterUtilities, layoutStarterCity } from "./layouts";
import { yardRects } from "./lots";
import { POLICIES } from "./policies";
import { segmentTiles } from "./road-graph";
import { ROAD_DESIGNS } from "./roads";
import { capabilitiesOf, TECHNOLOGIES } from "./technology";
import { NETWORKS, UTILITY_NETWORKS } from "./utility-networks";

/**
 * A promise the engine keeps at every step. `watch` reads the world as a run starts and returns
 * the check run after every step, so an invariant about change (money conserved, people
 * reconciled with their flows) keeps its own running baseline. A check lists what it found wrong.
 */
export interface Invariant {
	/** Short, unique, and how a violation names it. */
	name: string;
	watch(world: World): (world: World) => string[];
}

/** An invariant the run broke, and where. */
export interface Violation {
	invariant: string;
	/** The seed, the command count or minute, and what was being done. */
	at: string;
	message: string;
}

/** A seeded property run. */
export interface PropertyRun {
	seed: string;
	/** Simulated months the run lasts. */
	months: number;
	/** World settings beside the small default map. */
	config?: Partial<WorldConfig>;
	/** Most ticks waited between two commands. */
	longestWait?: number;
	/** Violations kept before the run stops looking. */
	maxViolations?: number;
	/** Checks beside every registered one, for trying out an invariant before a system owns it. */
	invariants?: ReadonlyArray<Invariant>;
}

/** What a property run did and found. */
export interface PropertyReport {
	seed: string;
	commands: number;
	ticks: number;
	violations: Violation[];
}

/** Default most ticks waited between two commands: three days of hourly ticks. */
const LONGEST_WAIT = 72;

/** Violations a run keeps by default; one breach usually repeats on every later step. */
const MAX_VIOLATIONS = 20;

/** The map a property run founds: small enough to run years in a test, large enough for a city. */
const PROPERTY_WORLD: Partial<WorldConfig> = { width: 48, height: 32 };

/** People added to the city by a month's flows, less people removed. */
export function netFlow(flows: PopulationLedger["current"]): number {
	return (
		(flows.births ?? 0) +
		(flows.arrivals ?? 0) -
		(flows.deaths ?? 0) -
		(flows.departures ?? 0) -
		(flows.evictions ?? 0)
	);
}

/** The sum of every account's balance, constant because money only moves between accounts. */
function moneySupply(world: World): number {
	return Object.values(world.data.accounts).reduce((sum, account) => sum + account.balance, 0);
}

/**
 * The promises no single system owns: money conserved to the centavo, every balance whole and
 * every bounded one solvent, the ledger netting to zero per reason, buildings within capacity,
 * and residents reconciling with the month's births, deaths and moves.
 */
export const ENGINE_INVARIANTS: ReadonlyArray<Invariant> = [
	{
		name: "money-conserved",
		watch(world) {
			let initial = moneySupply(world);
			return (now) => {
				let money = moneySupply(now);
				return money === initial ? [] : [`money supply is ${money}, founded with ${initial}`];
			};
		},
	},
	{
		name: "balances-solvent",
		watch: () => (world) =>
			Object.values(world.data.accounts).flatMap((account) => {
				if (!Number.isSafeInteger(account.balance)) {
					return [`${account.id} holds ${account.balance}, not whole centavos`];
				}
				if (!account.unbounded && account.balance < 0) {
					return [`${account.id} is overdrawn at ${account.balance}`];
				}
				return [];
			}),
	},
	{
		name: "ledger-balanced",
		watch: () => (world) => {
			let found: string[] = [];
			let { current, previous } = world.data.ledger;
			for (let [side, book] of [
				["current", current],
				["previous", previous],
			] as const) {
				let byReason = new Map<string, number>();
				for (let entries of Object.values(book)) {
					for (let [reason, amount] of Object.entries(entries)) {
						byReason.set(reason, (byReason.get(reason) ?? 0) + amount);
					}
				}
				for (let [reason, net] of byReason) {
					if (net !== 0) found.push(`${side} ${reason} nets to ${net}`);
				}
			}
			return found;
		},
	},
	{
		name: "buildings-within-capacity",
		watch: () => (world) =>
			world.buildings().flatMap((building) => {
				let capabilities = capabilitiesOf(building, world.content);
				let found: string[] = [];
				if (building.residents > (capabilities.housing ?? 0)) {
					found.push(`${building.id} houses ${building.residents} of ${capabilities.housing ?? 0}`);
				}
				if (building.workers > (capabilities.jobs ?? 0)) {
					found.push(`${building.id} staffs ${building.workers} of ${capabilities.jobs ?? 0}`);
				}
				return found;
			}),
	},
	{
		name: "lots-disjoint",
		watch: () => (world) => {
			let found: string[] = [];
			let { width } = world.data.config;
			let holder = new Map<number, string>();
			for (let building of world.buildings()) {
				for (let tile of rectTiles(building)) holder.set(tile.y * width + tile.x, building.id);
			}
			for (let building of world.buildings()) {
				if (building.yard === undefined) continue;
				let zones = world.content.buildings[building.type]?.zones ?? [];
				if (zones.length === 0) found.push(`${building.id} keeps a yard`);
				for (let rect of yardRects(building)) {
					for (let tile of rectTiles(rect)) {
						let at = `${building.id} yard at ${tile.x},${tile.y}`;
						let index = tile.y * width + tile.x;
						let other = holder.get(index);
						if (other !== undefined) found.push(`${at} is also ${other}'s lot`);
						holder.set(index, building.id);
						if (!world.layers.zoning.inBounds(tile)) {
							found.push(`${at} is off the map`);
							continue;
						}
						if (world.layers.transport.get(tile) !== ROAD.none) found.push(`${at} is a road`);
						if (world.layers.terrain.get(tile) === TERRAIN.water) found.push(`${at} is water`);
						if (!zones.includes(world.layers.zoning.get(tile) as Zone))
							found.push(`${at} lies outside its zone`);
						if (world.yardAt(tile) !== building) found.push(`${at} is missing from the index`);
					}
				}
			}
			return found;
		},
	},
	{
		name: "population-housed",
		watch: () => (world) => {
			let people = population(world);
			let housing = world
				.buildings()
				.filter((building) => building.status === "operating")
				.reduce((sum, b) => sum + (capabilitiesOf(b, world.content).housing ?? 0), 0);
			let housed = world.buildings().reduce((sum, building) => sum + building.residents, 0);
			let found: string[] = [];
			if (people > housing) found.push(`${people} residents for ${housing} homes`);
			if (housed > people) found.push(`${housed} housed of ${people} residents`);
			let cohorts = world.data.population[world.municipality]?.cohorts ?? [];
			if (cohorts.some((count) => !Number.isInteger(count) || count < 0)) {
				found.push(`cohorts hold ${cohorts.join(", ")}`);
			}
			return found;
		},
	},
	{
		name: "population-reconciled",
		watch(world) {
			let anchor = population(world) - netFlow(world.data.populationFlows.current);
			let closed = world.data.populationFlows.previous;
			return (now) => {
				let flows = now.data.populationFlows;
				let found: string[] = [];
				if (flows.previous !== closed) {
					let expected = anchor + netFlow(flows.previous) + netFlow(flows.current);
					if (expected !== population(now)) {
						found.push(`the closed month expects ${expected}, the city holds ${population(now)}`);
					}
					anchor += netFlow(flows.previous);
					closed = flows.previous;
				}
				let expected = anchor + netFlow(flows.current);
				if (expected !== population(now)) {
					found.push(`flows give ${expected}, the city holds ${population(now)}`);
				}
				return found;
			};
		},
	},
];

/** Every invariant: the engine's own, then each system's, in system order. */
export function allInvariants(): Invariant[] {
	return [...ENGINE_INVARIANTS, ...SYSTEMS.flatMap((system) => system.invariants ?? [])];
}

/** Every building type a government may place. */
const PLACEABLE = Object.values(BUILDING_TYPES)
	.filter((type) => type.developer === "government")
	.map((type) => type.id);

/** Every zone name a command may give. */
const ZONES = Object.keys(ZONE) as Array<keyof typeof ZONE>;

/**
 * One random command, from every kind the player issues and some no interface would send:
 * another actor, rates out of range, areas past the map's edge.
 */
export function randomCommand(world: World, random: Random): Command {
	let actor = random.next() < 0.85 ? world.data.player.government : "g-ar";
	let { width, height } = world.data.config;
	let at = { x: random.int(0, width - 1), y: random.int(Math.floor(height / 4), height - 1) };
	let kind = random.int(0, 19);
	if (kind >= 14) return landCommand(world, random, actor, kind, at);
	if (kind >= 6) return governingCommand(world, random, actor, kind);
	if (kind === 0) {
		let building = PLACEABLE[random.int(0, PLACEABLE.length - 1)] ?? "park";
		return { type: "place-building", actor, building, ...at };
	}
	if (kind === 1) {
		let to = { x: at.x + random.int(-8, 8), y: at.y + random.int(-8, 8) };
		if (random.next() < 0.7) return { type: "build-road", actor, from: at, to };
		let kind = pick(random, NETWORKS, undefined);
		let network = random.next() < 0.1 ? "no-network" : (kind?.id ?? "electricity");
		let design = pick(random, [...(kind?.designs ?? []), undefined], undefined)?.id;
		return { type: "build-line", actor, network, from: at, to, ...(design && { design }) };
	}
	if (kind === 2) {
		let zone = ZONES[random.int(0, ZONES.length - 1)] ?? "residential";
		let area = { ...at, width: random.int(1, 8), height: random.int(1, 8) };
		return { type: "zone", actor, zone, area };
	}
	if (kind === 3) {
		let target = demolitionTarget(world, random, at);
		if (random.next() < 0.8) return { type: "demolish", actor, ...target };
		let network = pick(random, [...UTILITY_NETWORKS, "no-network"], "electricity");
		return { type: "demolish", actor, ...target, network };
	}
	if (kind === 4) {
		let taxes = Object.keys(world.data.governments[actor]?.taxRates ?? {});
		let tax = pick(random, [...taxes, "no-tax"], "income");
		return { type: "set-tax-rate", actor, tax, rate: random.float(-0.1, 0.6) } as Command;
	}
	let draw = random.next();
	if (draw < 0.1) return busCommand(world, random, actor);
	if (draw < 0.28) {
		let area = { ...at, width: random.int(4, 40), height: random.int(4, 40) };
		return { type: "build-reservoir", actor, area, floodHomes: random.next() < 0.5 };
	}
	let area = { ...at, width: random.int(1, 4), height: random.int(1, 4) };
	return { type: "grade", actor, area, elevation: random.int(-4, 60) };
}

/**
 * A bus line drawn between random road nodes from a random depot, a change of frequency, or a
 * line removed, some of them on lines or depots that do not exist.
 */
function busCommand(world: World, random: Random, actor: string): Command {
	let nodes = Object.keys(world.data.roads.nodes);
	let lines = Object.keys(world.data.transit?.lines ?? {});
	let depots = Object.values(world.data.buildings)
		.filter((building) => building.type === "bus-depot")
		.map((building) => building.id);
	let line = pick(random, [...lines, "tl-0"], "tl-0");
	let draw = random.next();
	if (draw < 0.15) return { type: "remove-bus-line", actor, line };
	let frequency = random.int(0, 22);
	if (draw < 0.35) return { type: "edit-bus-line", actor, line, frequency };
	let waypoints = Array.from({ length: random.int(2, 4) }, () => pick(random, nodes, "rn-0"));
	let depot = pick(random, [...depots, "b-0"], "b-0");
	return { type: "create-bus-line", actor, waypoints, frequency, depot };
}

/**
 * Where a demolition lands: on a street most of the time, on a power or water line some of the
 * time, so roads are torn up, their lines left behind and then dug out, and otherwise `at`.
 */
function demolitionTarget(world: World, random: Random, at: Point): Point {
	let draw = random.next();
	if (draw >= 0.75) return at;
	let network: Network = world.data.roads;
	if (draw >= 0.5) network = pick(random, Object.values(world.data.utilities), network);
	let segment = pick(random, Object.values(network.segments), undefined);
	return segment === undefined ? at : pick(random, segmentTiles(network, segment), at);
}

/** Relays a random line segment in a random design, some of them of another network or none. */
function lineUpgrade(world: World, random: Random, actor: string): Command {
	let kind = pick(random, NETWORKS, undefined);
	let network = kind?.id ?? "electricity";
	let segment = pick(random, Object.keys(world.data.utilities[network].segments), "no-segment");
	let designs = NETWORKS.flatMap((entry) => entry.designs.map((design) => design.id));
	let design = pick(random, designs, "feeder");
	return { type: "upgrade-line", actor, network, segment, design };
}

/** One of `items`, or `fallback` when it is empty. */
function pick<Item>(random: Random, items: ReadonlyArray<Item>, fallback: Item): Item {
	return items.length === 0 ? fallback : (items[random.int(0, items.length - 1)] ?? fallback);
}

/**
 * A command on what the city already has: its road segments, loans, providers and policies,
 * with some ids that do not exist and figures out of range.
 */
function governingCommand(world: World, random: Random, actor: string, kind: number): Command {
	let { data } = world;
	let segment = pick(random, Object.keys(data.roads.segments), "no-segment");
	let design = pick(random, Object.keys(ROAD_DESIGNS), "street-2");
	let government = pick(random, Object.keys(data.governments), actor);
	if (kind === 6 && random.next() < 0.3) return lineUpgrade(world, random, actor);
	if (kind === 6) return { type: "upgrade-road", actor, segment, design };
	if (kind === 7) {
		let toll =
			random.next() < 0.3 ? null : { car: random.int(-10, 500), truck: random.int(0, 2000) };
		return { type: "set-road-toll", actor, segment, toll };
	}
	if (kind === 8) return { type: "transfer-road", actor, segment, to: government };
	if (kind === 9) {
		let policy = pick(random, Object.keys(POLICIES), "no-policy");
		let parameters = Object.fromEntries(
			Object.keys(POLICIES[policy]?.parameters ?? {}).map((name) => [name, random.float(-1, 200)]),
		);
		return { type: "enact-policy", actor, policy, parameters };
	}
	if (kind === 10) {
		let key = pick(
			random,
			["utility-tariffs", "street-utilities", "school-funding"] as const,
			"utility-tariffs",
		);
		return { type: "repeal-policy", actor, key };
	}
	if (kind === 11) {
		let guarantee = random.next() < 0.3 ? ("shared-revenue" as const) : undefined;
		let amount = random.int(-1_000, 2_000_000);
		return {
			type: "borrow",
			actor,
			amount,
			termMonths: random.int(0, 400),
			...(guarantee && { guarantee }),
		};
	}
	if (kind === 12) {
		let loan = pick(random, Object.keys(data.debt.loans), "no-loan");
		return { type: "repay", actor, loan, amount: random.int(-100, 500_000) };
	}
	let provider = pick(random, Object.keys(data.providers), "no-provider");
	let operator = random.next() < 0.5 ? ("public" as const) : ("private" as const);
	return { type: "contract-provider", actor, provider, operator };
}

/**
 * A command on land, buildings and other governments: densities, platting, surveys, renovations
 * and transfer agreements, with some ids that do not exist and terms out of range.
 */
function landCommand(
	world: World,
	random: Random,
	actor: string,
	kind: number,
	at: { x: number; y: number },
): Command {
	let { data } = world;
	let area = { ...at, width: random.int(1, 10), height: random.int(1, 10) };
	if (kind === 14 && random.next() < 0.5) {
		let density = pick(
			random,
			[...world.content.densities.map((tier) => tier.id), "towering"],
			"low",
		);
		return { type: "set-density", actor, area, density };
	}
	if (kind === 14) {
		let side = () => random.int(3, 60);
		return { type: "plat", actor, area, frontage: side(), depth: side() };
	}
	if (kind === 15) return { type: "survey", actor, area };
	if (kind === 16) {
		let ownedByGovernments = Object.values(data.buildings)
			.filter((each) => BUILDING_TYPES[each.type]?.developer === "government")
			.map((each) => each.id);
		let building = pick(random, [...ownedByGovernments, "no-building"], "no-building");
		return { type: "renovate", actor, building };
	}
	let agreements = Object.values(data.agreements);
	let open = agreements.filter((each) => each.status === "proposed");
	let chosen = pick(random, open.length > 0 && random.next() < 0.7 ? open : agreements, undefined);
	let agreement = chosen?.id ?? "no-agreement";
	if (kind === 17 && random.next() < 0.4) return supplyAgreement(world, random, actor);
	if (kind === 17) {
		let governments = Object.keys(data.governments);
		let payer = pick(random, governments, actor);
		let payee = pick(random, governments, actor);
		let amount = random.int(-1_000, 5_000_000);
		let months = random.int(0, 60);
		return { type: "propose-agreement", actor, kind: "transfer", payer, payee, amount, months };
	}
	if (kind === 18) {
		let responder = chosen !== undefined && random.next() < 0.7 ? chosen.counterparty : actor;
		return { type: "respond-agreement", actor: responder, agreement, accept: random.next() < 0.6 };
	}
	return { type: "terminate-agreement", actor, agreement };
}

/**
 * A proposal that changes what the city's lines can draw on: leave to build on a technology
 * ahead of its era, or bulk water by aqueduct, at sizes and terms in range and out of it.
 */
function supplyAgreement(world: World, random: Random, actor: string): Command {
	if (random.next() < 0.5) {
		let capacity = pick(random, [50_000, 200_000, 75_000], 50_000);
		return {
			type: "propose-agreement",
			actor,
			kind: "bulk-water",
			capacity,
			years: random.int(0, 31),
		};
	}
	let grantor = pick(random, Object.keys(world.data.governments), actor);
	let technology = pick(random, [...Object.keys(TECHNOLOGIES), "no-technology"], "no-technology");
	let months = random.int(0, 120);
	return { type: "propose-agreement", actor, kind: "interconnection", grantor, technology, months };
}

/** A command and the minute it was issued, so a run can be replayed exactly. */
interface LoggedCommand {
	time: number;
	command: Command;
}

/**
 * Founds the starter city for `run`, then alternates random commands with random waits until the
 * run's months pass, checking every invariant after each command and each tick. Afterwards it
 * replays the commands on a fresh world and from the save taken halfway, and reports any
 * difference from the first run's end as a `determinism` or `save-restore` violation.
 */
export function runProperty(run: PropertyRun): PropertyReport {
	let config = { ...PROPERTY_WORLD, ...run.config, seed: run.seed };
	let limit = run.maxViolations ?? MAX_VIOLATIONS;
	let longest = run.longestWait ?? LONGEST_WAIT;
	let end = run.months * MONTH;
	let random = createRandom(`property:${run.seed}`);
	let sim = found(config);
	let checks = [...allInvariants(), ...(run.invariants ?? [])].map((invariant) => ({
		name: invariant.name,
		check: invariant.watch(sim.world),
	}));
	let report: PropertyReport = { seed: run.seed, commands: 0, ticks: 0, violations: [] };
	let inspect = (at: string) => {
		for (let { name, check } of checks) {
			if (report.violations.length >= limit) return;
			for (let message of check(sim.world)) {
				report.violations.push({ invariant: name, at: `${run.seed} ${at}`, message });
			}
		}
	};

	let log: LoggedCommand[] = [];
	let midpoint: { state: WorldState; commands: number } | null = null;
	while (sim.world.data.time < end && report.violations.length < limit) {
		if (midpoint === null && sim.world.data.time >= end / 2) {
			midpoint = { state: sim.snapshot(), commands: log.length };
		}
		let command = randomCommand(sim.world, random);
		log.push({ time: sim.world.data.time, command });
		sim.execute(command);
		report.commands += 1;
		inspect(`after command ${report.commands} (${command.type})`);
		for (let wait = random.int(1, longest); wait > 0 && sim.world.data.time < end; wait--) {
			sim.step();
			report.ticks += 1;
			inspect(`at minute ${sim.world.data.time}`);
		}
	}
	if (report.violations.length > 0) return report;

	let final = sim.snapshot();
	let replayed = replay(found(config), log, final.time);
	let difference = firstDifference(final, replayed.snapshot());
	if (difference !== null) {
		report.violations.push({
			invariant: "determinism",
			at: `${run.seed} replayed from founding`,
			message: `the replay differs at ${difference}`,
		});
	}
	if (midpoint !== null) {
		let restored = Simulation.restore(midpoint.state, { trackChanges: false });
		let resumed = replay(restored, log.slice(midpoint.commands), final.time);
		let differs = firstDifference(final, resumed.snapshot());
		if (differs !== null) {
			report.violations.push({
				invariant: "save-restore",
				at: `${run.seed} restored at minute ${midpoint.state.time}`,
				message: `the restored run differs at ${differs}`,
			});
		}
	}
	return report;
}

/** The starter city on a world founded from `config`, with its generator and water pump. */
function found(config: Partial<WorldConfig>): Simulation {
	let sim = Simulation.create(config, { trackChanges: false });
	let layout = layoutStarterCity(sim);
	if (isFailure(layout)) return sim;
	buildStarterUtilities(sim, layout.data);
	return sim;
}

/** Issues each logged command at its minute, then runs on to `end`. */
function replay(sim: Simulation, log: ReadonlyArray<LoggedCommand>, end: number): Simulation {
	for (let entry of log) {
		sim.advanceTo(entry.time);
		sim.execute(entry.command);
	}
	sim.advanceTo(end);
	return sim;
}

/**
 * The path of the first value that differs between two plain JSON values, depth first in index
 * order for arrays and key order for objects, or null when they are equal.
 */
export function firstDifference(a: unknown, b: unknown, path = "state"): string | null {
	if (Object.is(a, b)) return null;
	if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) {
		return `${path} (${JSON.stringify(a)} against ${JSON.stringify(b)})`;
	}
	if (Array.isArray(a) !== Array.isArray(b)) return `${path} (array against object)`;
	if (Array.isArray(a) && Array.isArray(b)) {
		for (let index = 0; index < Math.max(a.length, b.length); index++) {
			let found = firstDifference(a[index], b[index], `${path}.${index}`);
			if (found !== null) return found;
		}
		return null;
	}
	let keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
	for (let key of keys) {
		let found = firstDifference(
			(a as Record<string, unknown>)[key],
			(b as Record<string, unknown>)[key],
			`${path}.${key}`,
		);
		if (found !== null) return found;
	}
	return null;
}
