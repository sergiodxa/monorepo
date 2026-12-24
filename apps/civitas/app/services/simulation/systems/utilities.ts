/**
 * Electricity and water distribution. Each component of a utility's lines pools the production
 * of the plants along it, plus the regional import where it enters, and shares that supply with
 * every consumer along it in proportion; a component is solved again only when its inputs change.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { iife } from "@sdxc/iife";

import type { Capabilities } from "../catalog";
import type { ComponentReport, UtilityReport } from "../diagnostics";
import type { NetworkGraph, NetworkSegment } from "../road-graph";
import type { System } from "../system";
import type { Building, UtilityStats } from "../types";
import type { FlowInput, FlowSolution, FlowSource } from "../utility-flow";
import type { UtilityGraph, UtilityLines, UtilityNetwork } from "../utility-networks";
import type { World } from "../world";

import { HOUR, MONTH } from "../calendar";
import { coolingLoad, HOURS_PER_DAY, sunlightFactor, warmWeatherWater } from "../climate";
import { elevationAt } from "../elevation";
import { dieselPrice, gasPrice, GENERATOR_LITRES_PER_KWH } from "../fuel";
import { compareIds } from "../graph";
import { drawdownOf } from "../groundwater";
import { headOf, liftEnergy, wellAquifer, wellYieldShare } from "../hydrology";
import { toCentavos } from "../money";
import { availability, backupHoursLeft } from "../reliability";
import { capabilitiesOf } from "../technology";
import { attachmentOf, componentParts, edgeNodesOf, nodeNear } from "../utility-components";
import { bridges, solveFlow } from "../utility-flow";
import { networkKind } from "../utility-networks";
import { wasteFeed } from "../waste";
import { firmRiver, waterSources } from "../water-sources";
import { emptyMeter } from "../world";

/** Which capabilities describe one utility's production and demand. */
interface Utility {
	key: "electricity" | "water";
	production: "electricityProduction" | "waterProduction";
	demand: "electricityDemand" | "waterDemand";
	/** Regional capacity reachable through the highway's component. */
	importCapacity: (world: World) => number;
	/** Converts the hourly rate into the meter's units for one hour of flow. */
	perHour: number;
}

/** A component's last solution and the inputs it was solved for. */
interface Solved {
	key: string;
	solution: FlowSolution;
	bridges: string[];
}

/**
 * Each graph's last solution per component. A graph is rebuilt whenever its lines change, so a
 * cached solution only ever describes the topology it was solved on.
 */
const SOLVED = new WeakMap<object, Map<number, Solved>>();

/** What a unit of water drawn from the region costs the flow against water plants, so they run first. */
const IMPORT_COST = 1;

/**
 * Water bought under a bulk-water agreement ranks after the city's own sources and before the regional
 * import, so the agreement is drawn on, and billed, only for what those leave short.
 */
const AQUEDUCT_COST = 0.5;

/** A storage tank's draw ranks after every source and the import, so it covers only shortfalls. */
const TANK_COST = 2;

/** The share of a full tank it can give in a day, so it empties over about six hours. */
export const TANK_DRAIN_PER_DAY = 4;

/** The share of a full tank it can take back in a day from spare output, so it fills in twelve. */
export const TANK_FILL_PER_DAY = 2;

/** The component each building's edge reaches on a graph, worked out once per building. */
const ACCESS = new WeakMap<object, Map<string, number | null>>();

/** The component each building's edge reaches on `graph`, filled in as buildings are read. */
function accessCache(graph: object): Map<string, number | null> {
	let cache = ACCESS.get(graph);
	if (cache === undefined) {
		cache = new Map();
		ACCESS.set(graph, cache);
	}
	return cache;
}

/** The component `building` reaches on `graph`, cached for as long as that graph stands. */
function accessOn<S extends NetworkSegment>(
	graph: NetworkGraph<S>,
	cache: Map<string, number | null>,
	building: Building,
): number | null {
	let cached = cache.get(building.id);
	if (cached !== undefined) return cached;
	let access = graph.accessOf(building);
	cache.set(building.id, access);
	return access;
}

/** Where a building meets a utility's lines: the component it reaches and the node it uses. */
interface Placement {
	component: number | null;
	node: string | null;
}

/**
 * A component's demand in node id order: read off the component's sorted nodes when demand
 * covers many of them, sorted itself otherwise, and sorted whenever a demand node is not listed.
 */
function inNodeOrder(
	demand: ReadonlyMap<string, number>,
	nodes: ReadonlyArray<string>,
): Map<string, number> {
	if (demand.size * 8 >= nodes.length) {
		let ordered = new Map<string, number>();
		for (let node of nodes) {
			let amount = demand.get(node);
			if (amount !== undefined) ordered.set(node, amount);
		}
		if (ordered.size === demand.size) return ordered;
	}
	return new Map([...demand].sort((a, b) => compareIds(a[0], b[0])));
}

/** Each utility graph's placement per building id, worked out once per building. */
const PLACED = new WeakMap<object, Map<string, Placement>>();

/** The placements worked out so far on `graph`. */
function placementCache(graph: object): Map<string, Placement> {
	let cache = PLACED.get(graph);
	if (cache === undefined) {
		cache = new Map();
		PLACED.set(graph, cache);
	}
	return cache;
}

/** Where `building` meets the lines of `graph`, cached for as long as that graph stands. */
function placementOn(
	graph: UtilityGraph,
	lines: UtilityLines,
	cache: Map<string, Placement>,
	building: Building,
): Placement {
	let cached = cache.get(building.id);
	if (cached !== undefined) return cached;
	let component = graph.accessOf(building);
	let placement = {
		component,
		node: component === null ? null : attachmentOf(graph, lines, building),
	};
	cache.set(building.id, placement);
	return placement;
}

/**
 * A component's flow, solved again only when its sources or demand moved since the last solve
 * on the same graph, whose `lines` and so whose bridges stay as they were; `solve` counts the
 * solves that ran.
 */
function solveComponent(
	graph: object,
	component: number,
	input: FlowInput,
	lines: ComponentLines,
	solve: () => void,
	earlier: Map<string, { input: FlowInput; solved: Solved }>,
): Solved {
	let solved = SOLVED.get(graph) ?? new Map<number, Solved>();
	SOLVED.set(graph, solved);
	let key = flowKey(input);
	let last = solved.get(component);
	if (last !== undefined && last.key === key) return last;
	let first = input.nodes[0] ?? "";
	let before = earlier.get(first);
	if (before !== undefined && before.solved.key === key && sameLines(before.input, input)) {
		solved.set(component, before.solved);
		earlier.set(first, { input, solved: before.solved });
		return before.solved;
	}
	solve();
	let fresh = {
		key,
		solution: solveFlow(input),
		bridges: last?.bridges ?? bridges(lines.nodes, lines.segments),
	};
	solved.set(component, fresh);
	earlier.set(first, { input, solved: fresh });
	return fresh;
}

/**
 * Each world's last solve per network, by the component's first node, so a component a line
 * change elsewhere left as it was keeps its solution when the graph is rebuilt.
 */
const EARLIER = new WeakMap<
	World,
	Map<string, Map<string, { input: FlowInput; solved: Solved }>>
>();

/** The last solves of `network` in `world`. */
function earlierSolves(world: World, network: string) {
	let byNetwork = EARLIER.get(world);
	if (byNetwork === undefined) {
		byNetwork = new Map();
		EARLIER.set(world, byNetwork);
	}
	let solves = byNetwork.get(network);
	if (solves === undefined) {
		solves = new Map();
		byNetwork.set(network, solves);
	}
	return solves;
}

/** Whether two components have the same nodes and the same segments, in the same order. */
function sameLines(a: FlowInput, b: FlowInput): boolean {
	if (a.nodes.length !== b.nodes.length || a.segments.length !== b.segments.length) return false;
	for (let index = 0; index < a.nodes.length; index++) {
		if (a.nodes[index] !== b.nodes[index]) return false;
	}
	return a.segments.every((segment, index) => {
		let other = b.segments[index];
		return (
			other !== undefined &&
			segment.id === other.id &&
			segment.from === other.from &&
			segment.to === other.to &&
			segment.capacity === other.capacity &&
			segment.loss === other.loss
		);
	});
}

/** Everything a component's flow depends on beyond its graph, as one comparable string. */
function flowKey(input: FlowInput): string {
	let sources = input.sources.map((source) => `${source.node}@${source.supply}@${source.cost}`);
	let demand = [...input.demand].map(([node, amount]) => `${node}=${amount}`);
	return `${sources.join(",")}|${demand.join(",")}`;
}

/** What a generator's diesel costs per kWh it makes, in currency units. */
const BACKUP_FUEL_PER_KWH = 0.4;

/** Electricity flows in kW, metered in kWh; water in m³ a day, metered in m³. */
const UTILITIES: ReadonlyArray<Utility> = [
	{
		key: "electricity",
		production: "electricityProduction",
		demand: "electricityDemand",
		importCapacity: (world) => world.data.config.connections.electricityImport,
		perHour: 1,
	},
	{
		key: "water",
		production: "waterProduction",
		demand: "waterDemand",
		importCapacity: (world) => world.data.config.connections.waterImport,
		perHour: 1 / 24,
	},
];

/**
 * Runs every hour. Electricity is solved before water, because pumps need power: a pump's output
 * is scaled by its own electricity service.
 */
export const utilities: System = {
	name: "utilities",
	interval: HOUR,
	owns: [
		"buildings.*.network",
		"buildings.*.connected",
		"buildings.*.service",
		"buildings.*.backup",
		"buildings.*.tank",
		"stats.electricity",
		"stats.water",
		"meter",
	],
	phases: {
		allocate({ world }) {
			let buildings = [...world.buildings()];
			let last = LAST_HOURS.get(world);
			let reads = readHour(world, buildings, last?.reads);
			let repeated =
				last !== undefined && last.replayable && sameReads(last.reads, reads) ? last : null;
			let repeats = repeated !== null;
			let checks = CHECKS.get(world);
			let hour =
				repeated !== null && checks === undefined ? repeated : solveHour(world, buildings, reads);
			if (repeated !== null && checks !== undefined) {
				let difference = replayDifference(repeated, hour, reads);
				if (difference !== null) checks.push(`minute ${world.data.time}: ${difference}`);
			}
			LAST_HOURS.set(world, hour);
			let reports: UtilityReport[] = [];
			for (let outcome of hour.outcomes) {
				meterHour(world, outcome);
				let { utility, stats, components, unjoined, river } = outcome;
				world.data.stats[utility.key] = { ...stats };
				let solved = repeats ? 0 : outcome.solved;
				let report: UtilityReport = { utility: utility.key, components, solved };
				if (unjoined > 0) report.unjoined = unjoined;
				if (river !== null && river.capacity > 0) {
					let firm = firmRiver(world);
					report.river = { ...river, firm, served: stats.satisfaction };
				}
				reports.push(report);
			}
			alertBreakdowns(world);
			if (world.data.time % MONTH === 0) closeMonth(world);
			world.report("utilities", reports);
		},
	},
	invariants: [
		{
			name: "repeated-hours-match",
			watch(world) {
				let found = checkRepeatedHours(world);
				return () => found.splice(0);
			},
		},
	],
};

/** One utility's solved hour: its stats and reports, and what the meter books for it. */
interface Outcome {
	utility: Utility;
	stats: UtilityStats;
	components: ComponentReport[];
	solved: number;
	unjoined: number;
	river: { allowance: number; capacity: number } | null;
	/** Each metered consumer's account and its use this hour, in building order. */
	owners: string[];
	amounts: number[];
	imported: number;
	pumped: number;
	gathered: Map<number, Gathered>;
	solutions: Map<number, Solved>;
	/** No backup generator ran, so an hour that reads the same, tanks included, ends the same. */
	settled: boolean;
}

/**
 * Everything an hour of distribution reads: the world's graphs and conditions as one key, and
 * each building's own inputs in building order, `READ_STRIDE` numbers to a building.
 */
interface HourReads {
	graphs: ReadonlyArray<object>;
	world: string;
	buildings: ReadonlyArray<Building>;
	types: ReadonlyArray<string>;
	technology: ReadonlyArray<ReadonlyArray<string> | undefined>;
	owners: ReadonlyArray<string>;
	capabilities: ReadonlyArray<Capabilities>;
	numbers: Float64Array;
}

/** An hour's reads and the outcome of each utility it solved, electricity first. */
interface Hour {
	/**
	 * What the next hour must read to repeat this one: the world as the solve left it, before
	 * the meter moves any tank, so a tank that moved reads differently and is solved afresh.
	 */
	reads: HourReads;
	outcomes: Outcome[];
	/** Whether the next hour may repeat this one's outcome when it reads the same. */
	replayable: boolean;
	/** Each building's service and road access as the hour left them, in building order. */
	services: ReadonlyArray<string>;
}

/**
 * The numbers kept per building: residents, status, flooding, a plant's working share (with an
 * incinerator's feed), its water source's share, its tank and its power.
 */
const READ_STRIDE = 7;

/** A code per building status, so statuses compare as numbers. */
const STATUS_CODES = new Map<string, number>();

/** Each world's last hour, which the next repeats while nothing it reads has changed. */
const LAST_HOURS = new WeakMap<World, Hour>();

/**
 * What this hour's distribution reads. A building whose type and technology are unchanged
 * keeps the capabilities read last hour, so reading costs a pass of plain comparisons.
 */
function readHour(
	world: World,
	buildings: ReadonlyArray<Building>,
	last: HourReads | undefined,
): HourReads {
	let now = world.data.time;
	let sources = waterSources(world);
	let numbers = new Float64Array(buildings.length * READ_STRIDE);
	let capabilities: Capabilities[] = [];
	let types: string[] = [];
	let technology: Array<ReadonlyArray<string> | undefined> = [];
	let owners: string[] = [];
	for (let [index, building] of buildings.entries()) {
		let same =
			last?.buildings[index] === building &&
			last.types[index] === building.type &&
			last.technology[index] === building.technology;
		let read = same ? (last?.capabilities[index] ?? {}) : capabilitiesOf(building, world.content);
		capabilities.push(read);
		types.push(building.type);
		technology.push(building.technology);
		owners.push(building.owner);
		let code = STATUS_CODES.get(building.status) ?? STATUS_CODES.size;
		STATUS_CODES.set(building.status, code);
		let makes =
			(read.electricityProduction ?? 0) + (read.waterProduction ?? 0) + (read.waterStorage ?? 0);
		let at = index * READ_STRIDE;
		numbers[at] = building.residents;
		numbers[at + 1] = code;
		numbers[at + 2] = building.flooded === undefined ? 0 : 1;
		numbers[at + 3] =
			makes > 0 ? availability(building, now) * wasteFeed(world, building, read) : 0;
		numbers[at + 4] = (read.waterProduction ?? 0) > 0 ? sources.factor(building).share : 0;
		numbers[at + 5] = building.tank?.stored ?? -1;
		numbers[at + 6] = makes > 0 ? building.service.electricity : 0;
	}
	return {
		graphs: [world.network(), world.utilityNetwork("electricity"), world.utilityNetwork("water")],
		world: worldKey(world),
		buildings,
		types,
		technology,
		owners,
		capabilities,
		numbers,
	};
}

/**
 * The world's conditions distribution reads, as one comparable string: its revision, which
 * moves with every building, tile, road and line, the weather, fuel, the region's connections,
 * the river's allowance and the wells' aquifer; each water source's own share is read per
 * building. A month's first hour never matches, so its close always runs on a fresh solve.
 */
function worldKey(world: World): string {
	let { data } = world;
	let aquifer = wellAquifer(data.aquifers);
	let tileArea = data.config.tileSizeMeters ** 2;
	return JSON.stringify([
		world.revision,
		data.time % MONTH === 0 ? data.time : 0,
		data.weather,
		data.fuel?.wholesale,
		data.fuel?.chargingPerResident,
		data.config.connections,
		data.connections,
		data.river.allowance,
		aquifer === undefined ? null : [headOf(aquifer, tileArea), wellYieldShare(aquifer, tileArea)],
	]);
}

/** Whether two hours read the same graphs, conditions, buildings and buildings' inputs. */
function sameReads(a: HourReads, b: HourReads): boolean {
	if (a.world !== b.world || a.buildings.length !== b.buildings.length) return false;
	if (a.graphs.some((graph, index) => graph !== b.graphs[index])) return false;
	for (let index = 0; index < a.buildings.length; index++) {
		if (a.buildings[index] !== b.buildings[index] || a.owners[index] !== b.owners[index]) {
			return false;
		}
		if (a.capabilities[index] !== b.capabilities[index]) return false;
	}
	let { numbers } = a;
	for (let index = 0; index < numbers.length; index++) {
		if (!Object.is(numbers[index], b.numbers[index])) return false;
	}
	return true;
}

/** Worlds whose repeatable hours are solved afresh anyway, with each way a repeat would have differed. */
const CHECKS = new WeakMap<World, string[]>();

/**
 * Has every hour `world` would repeat solved afresh as well, and returns the list each difference
 * between the two is added to, so a test proves a repeated hour books what a fresh solve books.
 */
export function checkRepeatedHours(world: World): string[] {
	let found = CHECKS.get(world) ?? [];
	CHECKS.set(world, found);
	return found;
}

/**
 * How a fresh solve of an hour that read the same differs from the hour it would have repeated:
 * a backup that ran or a tank that moved, a building's service or road access, or any figure
 * the meter, stats and reports take. Null when they agree.
 */
function replayDifference(last: Hour, fresh: Hour, reads: HourReads): string | null {
	if (!fresh.replayable) return "a backup generator ran";
	let { buildings } = reads;
	for (let [index, building] of buildings.entries()) {
		let before = last.services[index];
		let after = serviceOf(building);
		if (before !== after) return `${building.id} serves ${after} against ${before}`;
	}
	for (let [index, outcome] of fresh.outcomes.entries()) {
		let earlier = last.outcomes[index];
		let a = earlier === undefined ? "" : outcomeKey(earlier);
		let b = outcomeKey(outcome);
		if (a !== b) return `${outcome.utility.key} books differently`;
	}
	return null;
}

/** A building's service and road access, as one comparable string. */
function serviceOf(building: Building): string {
	let { electricity, water } = building.service;
	return `${electricity}/${water}/${building.network}/${building.connected}`;
}

/** Every figure one utility's hour books, as one comparable string. */
function outcomeKey(outcome: Outcome): string {
	let { stats, components, unjoined, river, owners, amounts, imported, pumped } = outcome;
	let flows = [...outcome.gathered].map(([component, entry]) => [
		component,
		entry.sources,
		entry.generators,
		entry.contracts,
		entry.burners,
		entry.deliveries,
		outcome.solutions.get(component)?.solution.drawn,
	]);
	return JSON.stringify([
		stats,
		components,
		unjoined,
		river,
		owners,
		amounts,
		imported,
		pumped,
		flows,
	]);
}

/**
 * Solves the hour from the buildings up: where each building meets the roads, then electricity
 * and water in turn, since a pump's output follows its own power.
 */
function solveHour(world: World, buildings: ReadonlyArray<Building>, reads: HourReads): Hour {
	let network = world.network();
	let regional = world.regionalComponent();
	let reached = accessCache(network);
	for (let building of buildings) {
		let access = accessOn(network, reached, building);
		let connected = access !== null && access === regional;
		if (access !== building.network || connected !== building.connected) {
			building.network = access;
			building.connected = connected;
			world.touchBuilding(building);
		}
	}
	let outcomes = UTILITIES.map((utility) =>
		distribute(world, utility, buildings, reads.capabilities),
	);
	let replayable = outcomes.every((outcome) => outcome.settled);
	return {
		reads: replayable ? readHour(world, buildings, reads) : reads,
		outcomes,
		replayable,
		services: buildings.map(serviceOf),
	};
}

/**
 * Builds a restored world's utility graphs, their components and where each building meets
 * them, and solves each component as the saved city stands, so loading pays for that once and
 * the first hour solves again only what changed since.
 */
export function warmUtilities(world: World) {
	let network = world.network();
	let reached = accessCache(network);
	let buildings = [...world.buildings()];
	for (let building of buildings) accessOn(network, reached, building);
	let capabilities = buildings.map((building) => capabilitiesOf(building, world.content));
	for (let utility of UTILITIES) gatherAndSolve(world, utility, buildings, capabilities);
}

/**
 * Closes the billing month that ends now: its readings become the closed period the economy
 * bills this tick, and a new month starts from zero.
 */
function closeMonth(world: World) {
	let { meter } = world.data;
	meter.closed = { ...meter.current, month: Math.round(world.data.time / MONTH) };
	meter.current = emptyMeter();
}

/** One component's sources, demand by node and production, gathered for its flow. */
interface Gathered {
	sources: FlowSource[];
	demand: Map<string, number>;
	produced: number;
	/** What its operating sources make at their rating, powered or not. */
	rated: number;
	/** The regional import's position among `sources`, on the component the region reaches. */
	imports?: number;
	/** The diesel generators among `sources`, by their position there, with each one's owner. */
	generators: Array<{ position: number; owner: string }>;
	/** The grid contracts among `sources`, by position, with each one's owner and price a kWh. */
	contracts: Array<{ position: number; owner: string; price: number }>;
	/** The gas plants among `sources`, by position, with each one's owner and m³ a kWh. */
	burners: Array<{ position: number; owner: string; gasPerKWh: number }>;
	/** Large works joined inside to every line node along their edge, each fed at its hub. */
	hubs: Hub[];
	/** The aqueduct stations among `sources`, by position, with each one's owner. */
	deliveries: Array<{ position: number; owner: string }>;
	/** The storage tanks on the component, with their position in `sources` when they give. */
	tanks: Array<{ building: Building; capacity: number; position: number | null }>;
}

/** A large work's own node, joined without loss or limit to each line node along its edge. */
interface Hub {
	node: string;
	edges: ReadonlyArray<string>;
}

/** A component's lines with its large works' hubs joined in, the last set reused while unchanged. */
const WITH_HUBS = new WeakMap<object, { key: string; part: ComponentLines }>();

/** The nodes and segments the flow solves over. */
interface ComponentLines {
	nodes: ReadonlyArray<string>;
	segments: FlowInput["segments"];
}

/**
 * `part` with each hub's node and its joins appended after the lines' own, so a component without
 * large works solves exactly as before and the lines keep their order.
 */
function withHubs(part: ComponentLines, hubs: ReadonlyArray<Hub>): ComponentLines {
	if (hubs.length === 0) return part;
	let key = hubs.map((hub) => `${hub.node}>${hub.edges.join(" ")}`).join(",");
	let cached = WITH_HUBS.get(part);
	if (cached?.key === key) return cached.part;
	let nodes = [...part.nodes];
	let segments = [...part.segments];
	for (let hub of hubs) {
		nodes.push(hub.node);
		for (let edge of hub.edges) {
			segments.push({
				id: `${hub.node}>${edge}`,
				from: hub.node,
				to: edge,
				capacity: Infinity,
				loss: 0,
			});
		}
	}
	let joined = { nodes, segments };
	WITH_HUBS.set(part, { key, part: joined });
	return joined;
}

/**
 * Where a producer stands in the order supplies run: what a kWh of its electricity costs against
 * diesel's fuel, so cheaper supplies run first, diesel and the regional import keep the costs
 * their networks always solved with, and water plants all stand level.
 */
function sourceCost(
	world: World,
	utility: Utility,
	building: Building,
	capabilities: Capabilities,
): number {
	if (utility.key !== "electricity" || burnsDiesel(world, building)) return 0;
	let wholesale = world.data.fuel?.wholesale;
	let gas = (capabilities.gasPerKWh ?? 0) * gasPrice(wholesale);
	let diesel = GENERATOR_LITRES_PER_KWH * dieselPrice(wholesale);
	return (capabilities.electricityPrice ?? 0) + gas - diesel;
}

/**
 * What a unit drawn from the region costs the flow. Power is priced against the diesel the city
 * buys, so the import runs before generators whenever it sells for less than their fuel; on free
 * fuel the generators always run first.
 */
function importCost(world: World, utility: Utility): number {
	if (utility.key !== "electricity") return IMPORT_COST;
	if (world.data.config.settings.generationFuel === "free") return IMPORT_COST;
	let diesel = GENERATOR_LITRES_PER_KWH * dieselPrice(world.data.fuel?.wholesale);
	return world.data.config.prices.electricityImport - diesel;
}

/**
 * Solves one utility across every component and updates each building's service; returns what
 * the meter books for the hour and each component's production, imports, demand, losses and
 * weak points in order.
 */
function distribute(
	world: World,
	utility: Utility,
	buildings: ReadonlyArray<Building>,
	capabilitiesByBuilding: ReadonlyArray<Capabilities>,
): Outcome {
	let {
		lines,
		regional,
		gathered,
		placed,
		needs,
		produced,
		pumped,
		importCapacity,
		solutions,
		solved,
		sources,
		unjoined,
	} = gatherAndSolve(world, utility, buildings, capabilitiesByBuilding);

	let totalDemand = 0;
	let met = 0;
	let backup = false;
	let owners: string[] = [];
	let amounts: number[] = [];
	for (let [index, building] of buildings.entries()) {
		let need = needs[index] ?? 0;
		let where = placed[index] ?? { component: null, node: null };
		let share = serviceShare(building, where, need, solutions);
		if (utility.key === "electricity" && share < 1 && need > 0) {
			let before = share;
			share = runBackup(world, building, need * (1 - share), share);
			backup ||= share !== before;
		}
		if (building.service[utility.key] !== share) {
			building.service[utility.key] = share;
			world.touchBuilding(building);
		}
		if (building.status !== "operating" || need === 0) continue;
		totalDemand += need;
		met += need * share;
		owners.push(building.owner);
		amounts.push(need * share * utility.perHour);
	}
	let imported = 0;
	if (regional !== null) {
		let entry = gathered.get(regional);
		let solution = solutions.get(regional)?.solution;
		if (entry?.imports !== undefined) imported = solution?.drawn[entry.imports] ?? 0;
	}
	let components = [...gathered.keys()]
		.sort((a, b) => a - b)
		.map((network) => {
			let entry = gathered.get(network);
			return componentReport(network, regional, entry, solutions.get(network), {
				imported: network === regional ? imported : 0,
				importCapacity: network === regional ? importCapacity : 0,
				relay: (segment) => relayDesign(utility.key, lines.segments[segment]?.design),
			});
		})
		.filter((report) => report.demand > 0 || report.produced > 0 || report.rated > 0);
	let stranded = components.reduce((sum, report) => sum + strandedSupply(report), 0);
	let stats = {
		supply: produced + (regional === null ? 0 : importCapacity) - stranded,
		demand: totalDemand,
		produced,
		imported,
		satisfaction: totalDemand === 0 ? 1 : met / totalDemand,
	};
	return {
		utility,
		stats,
		components,
		solved,
		unjoined,
		river: sources?.river ?? null,
		owners,
		amounts,
		imported,
		pumped,
		gathered,
		solutions,
		settled: !backup,
	};
}

/**
 * Books one utility's hour on the meter: each consumer's use in building order, then diesel,
 * contracts and gas or the tanks and aqueduct deliveries, well abstraction and the import, so a replayed hour adds the
 * very same amounts in the same order as the hour it repeats.
 */
function meterHour(world: World, outcome: Outcome) {
	let { utility, owners, amounts, gathered, solutions, pumped, imported } = outcome;
	let meter =
		utility.key === "electricity"
			? world.data.meter.current.electricityByAccount
			: world.data.meter.current.waterByAccount;
	for (let index = 0; index < owners.length; index++) {
		let owner = owners[index] ?? "";
		meter[owner] = (meter[owner] ?? 0) + (amounts[index] ?? 0);
	}
	if (utility.key === "electricity") {
		meterDiesel(world, gathered, solutions, utility.perHour);
		meterContracts(world, gathered, solutions, utility.perHour);
	} else {
		cycleTanks(world, gathered, solutions, utility.perHour);
		meterDeliveries(world, gathered, solutions, utility.perHour);
	}
	let aquifer = wellAquifer(world.data.aquifers);
	if (pumped > 0 && aquifer !== undefined) {
		let abstraction = (world.data.meter.current.abstraction ??= {});
		abstraction[aquifer.id] = (abstraction[aquifer.id] ?? 0) + pumped * utility.perHour;
	}
	if (utility.key === "electricity")
		world.data.meter.current.importedKWh += imported * utility.perHour;
	else world.data.meter.current.importedWater += imported * utility.perHour;
}

/**
 * Gathers one utility's sources and demand by component for the hour and solves each component
 * whose inputs moved, touching nothing in the world, so loading can prime the solves.
 */
function gatherAndSolve(
	world: World,
	utility: Utility,
	buildings: ReadonlyArray<Building>,
	capabilitiesByBuilding: ReadonlyArray<Capabilities>,
) {
	let graph = world.utilityNetwork(utility.key);
	let lines = world.data.utilities[utility.key];
	let regional = world.regionalUtilityComponent(utility.key);
	let parts = componentParts(utility.key, graph, lines, world.data.config.tileSizeMeters);
	let gathered = new Map<number, Gathered>();
	let gather = (component: number) => {
		let entry = gathered.get(component) ?? {
			sources: [],
			demand: new Map(),
			produced: 0,
			rated: 0,
			generators: [],
			contracts: [],
			burners: [],
			hubs: [],
			deliveries: [],
			tanks: [],
		};
		gathered.set(component, entry);
		return entry;
	};
	let placements = placementCache(graph);
	let placed: Placement[] = [];
	let needs: number[] = [];
	let produced = 0;
	let unjoined = 0;
	let sources = utility.key === "water" ? waterSources(world) : null;
	let pumped = 0;
	for (let [index, building] of buildings.entries()) {
		let capabilities = capabilitiesByBuilding[index] ?? {};
		let { component, node } = placementOn(graph, lines, placements, building);
		placed.push({ component, node });
		let need = demandOf(world, building, capabilities, utility);
		needs.push(need);
		let rating = building.status === "operating" ? (capabilities[utility.production] ?? 0) : 0;
		if (component === null || node === null) {
			if (rating > 0) unjoined += 1;
			continue;
		}
		if (building.status !== "operating") continue;
		gather(component).rated += rating;
		let source = sources?.factor(building) ?? { share: 1, well: false };
		let output =
			(capabilities[utility.production] ?? 0) *
			producerFactor(building, utility, world.data.time) *
			weatherFactor(world, capabilities) *
			wasteFeed(world, building, capabilities) *
			source.share;
		if (source.well) pumped += output;
		produced += output;
		let entry = gather(component);
		let storage = utility.key === "water" ? (capabilities.waterStorage ?? 0) : 0;
		if (storage > 0) {
			let supply = Math.min(storage * TANK_DRAIN_PER_DAY, (building.tank?.stored ?? 0) * 24);
			let position = supply > 0 ? entry.sources.length : null;
			if (position !== null) entry.sources.push({ node, supply, cost: TANK_COST });
			entry.tanks.push({ building, capacity: storage, position });
		}
		entry.produced += output;
		if (output > 0) {
			let position = entry.sources.length;
			if (burnsDiesel(world, building)) {
				entry.generators.push({ position, owner: building.owner });
			}
			if (source.aqueduct === true) entry.deliveries.push({ position, owner: building.owner });
			let price = utility.key === "electricity" ? capabilities.electricityPrice : undefined;
			if (price !== undefined) entry.contracts.push({ position, owner: building.owner, price });
			let gasPerKWh = utility.key === "electricity" ? capabilities.gasPerKWh : undefined;
			if (gasPerKWh !== undefined) {
				entry.burners.push({ position, owner: building.owner, gasPerKWh });
			}
			let at = node;
			if (world.content.buildings[building.type]?.scale === "major") {
				let edges = edgeNodesOf(graph, lines, building);
				if (edges.length > 1) {
					at = `hub:${building.id}`;
					entry.hubs.push({ node: at, edges });
				}
			}
			entry.sources.push({
				node: at,
				supply: output,
				cost:
					source.aqueduct === true
						? AQUEDUCT_COST
						: sourceCost(world, utility, building, capabilities),
			});
		}
		if (need > 0) entry.demand.set(node, (entry.demand.get(node) ?? 0) + need);
	}
	let importCapacity = utility.importCapacity(world);
	let entryTile = world.regionalUtilityEntry(utility.key);
	let entryNode = entryTile === null ? null : nodeNear(graph, lines, entryTile);
	if (regional !== null && entryNode !== null) {
		let entry = gather(regional);
		entry.imports = entry.sources.length;
		entry.sources.push({
			node: entryNode,
			supply: importCapacity,
			cost: importCost(world, utility),
		});
	}

	let solved = 0;
	let solutions = new Map<number, Solved>();
	let earlier = earlierSolves(world, utility.key);
	for (let [component, entry] of [...gathered].sort((a, b) => a[0] - b[0])) {
		let lines = parts.get(component) ?? { nodes: [], segments: [] };
		let part = withHubs(lines, entry.hubs);
		let demand = inNodeOrder(entry.demand, lines.nodes);
		let input = { nodes: part.nodes, segments: part.segments, sources: entry.sources, demand };
		solutions.set(
			component,
			solveComponent(graph, component, input, lines, () => (solved += 1), earlier),
		);
	}
	return {
		lines,
		regional,
		gathered,
		placed,
		needs,
		produced,
		pumped,
		importCapacity,
		solutions,
		solved,
		sources,
		unjoined,
	};
}

/**
 * Drains each tank by what its network drew from it this hour, then fills the tanks of each
 * network in a fixed order from what its own sources had to spare, never from the import.
 */
function cycleTanks(
	world: World,
	gathered: ReadonlyMap<number, Gathered>,
	solutions: ReadonlyMap<number, Solved>,
	perHour: number,
): void {
	for (let [component, entry] of gathered) {
		if (entry.tanks.length === 0) continue;
		let drawn = solutions.get(component)?.solution.drawn ?? [];
		let tankPositions = new Set(entry.tanks.map((tank) => tank.position));
		let spare = 0;
		entry.sources.forEach((source, position) => {
			if (position === entry.imports || tankPositions.has(position)) return;
			spare += Math.max(0, source.supply - (drawn[position] ?? 0));
		});
		for (let tank of entry.tanks) {
			let stored = tank.building.tank?.stored ?? 0;
			if (tank.position !== null) stored -= (drawn[tank.position] ?? 0) * perHour;
			let fill = Math.min(
				spare,
				tank.capacity * TANK_FILL_PER_DAY,
				(tank.capacity - stored) / perHour,
			);
			spare -= Math.max(0, fill);
			stored = Math.max(0, Math.min(tank.capacity, stored + Math.max(0, fill) * perHour));
			if (stored !== tank.building.tank?.stored) {
				tank.building.tank = { stored };
				world.touchBuilding(tank.building);
			}
		}
	}
}

/** A component's line in the hour's report, with what its flow lost and where it is weak. */
function componentReport(
	network: number,
	regional: number | null,
	entry: Gathered | undefined,
	solved: Solved | undefined,
	extra: {
		imported: number;
		importCapacity: number;
		relay: (segment: string) => string | null;
	},
): ComponentReport {
	let { relay, ...imports } = extra;
	let wanted = 0;
	let delivered = 0;
	for (let [node, amount] of entry?.demand ?? []) {
		wanted += amount;
		delivered += amount * (solved?.solution.served.get(node) ?? 0);
	}
	return {
		network,
		regional: network === regional,
		produced: entry?.produced ?? 0,
		rated: entry?.rated ?? 0,
		...imports,
		demand: wanted,
		served: wanted === 0 ? 1 : delivered / wanted,
		losses: solved?.solution.losses ?? 0,
		full: solved?.solution.full ?? [],
		relay: iife(() => {
			let [first] = solved?.solution.full ?? [];
			return first === undefined ? null : relay(first);
		}),
		bridges: solved?.bridges ?? [],
	};
}

/**
 * The supply a component holds but cannot deliver because its lines are full: what its plants
 * and import could give beyond what reached its buildings and the lines lost on the way.
 */
function strandedSupply(report: ComponentReport): number {
	if (report.full.length === 0) return 0;
	let available = report.produced + report.importCapacity;
	let through = report.demand * report.served + report.losses;
	return Math.max(0, available - through);
}

/** The cheapest design of `network` that carries more than `design`, to relay a full line in. */
function relayDesign(network: UtilityNetwork, design: string | undefined): string | null {
	let designs = networkKind(network).designs;
	let current = designs.find((entry) => entry.id === design)?.capacity ?? 0;
	let larger = designs
		.filter((entry) => entry.capacity > current)
		.sort((a, b) => a.costPerMeter - b.costPerMeter);
	return larger[0]?.id ?? null;
}

/**
 * Sends one alert for each plant that failed within the last hour and left people on its network
 * short of power or water: the first allocation after a failure is the one that sees what it cut.
 */
function alertBreakdowns(world: World) {
	let now = world.data.time;
	let short: Map<number, Shortfall> | null = null;
	for (let plant of world.buildings()) {
		let since = plant.outage?.since;
		if (since === undefined || now <= since || now - since > HOUR) continue;
		if (plant.network === null) continue;
		short ??= shortfallByNetwork(world);
		let found = short.get(plant.network);
		if (found === undefined) continue;
		world.changes.push({
			type: "breakdown",
			alert: {
				building: plant.id,
				kind: plant.type,
				at: since,
				until: plant.outage!.until,
				buildings: found.buildings,
				without: { ...found.without },
			},
		});
	}
}

/** The occupied buildings short of power or water on one network, and the residents each lacks. */
interface Shortfall {
	buildings: number;
	without: { electricity: number; water: number };
}

/**
 * Every network's shortfall, tallied in one pass over the buildings, so an hour in which many
 * plants fail costs the same as an hour in which one does. Networks with no shortfall are absent.
 */
function shortfallByNetwork(world: World): Map<number, Shortfall> {
	let short = new Map<number, Shortfall>();
	for (let building of world.buildings()) {
		if (building.network === null || building.residents + building.workers === 0) continue;
		let power = building.service.electricity < 1;
		let water = building.service.water < 1;
		if (!power && !water) continue;
		let entry = short.get(building.network) ?? {
			buildings: 0,
			without: { electricity: 0, water: 0 },
		};
		short.set(building.network, entry);
		entry.buildings += 1;
		if (power) entry.without.electricity += building.residents;
		if (water) entry.without.water += building.residents;
	}
	return short;
}

/** Whether `building` makes its power from diesel, and so buys fuel for every kWh it delivers. */
function burnsDiesel(world: World, building: Building): boolean {
	return world.content.buildings[building.type]?.requires?.includes("diesel-generation") === true;
}

/**
 * Meters the diesel each generator burned this hour for what the flow drew from it, by its owner,
 * so the economy bills the fuel for the power actually delivered.
 */
function meterDiesel(
	world: World,
	gathered: Map<number, Gathered>,
	solutions: Map<number, Solved>,
	hours: number,
) {
	for (let [component, entry] of gathered) {
		let drawn = solutions.get(component)?.solution?.drawn;
		if (drawn === undefined) continue;
		for (let { position, owner } of entry.generators) {
			let kWh = (drawn[position] ?? 0) * hours;
			if (kWh <= 0) continue;
			let litres = (world.data.meter.current.dieselLitres ??= {});
			litres[owner] = (litres[owner] ?? 0) + kWh * GENERATOR_LITRES_PER_KWH;
		}
	}
}

/** Meters the m³ each aqueduct station delivered this hour, for its owner's bulk-water bill. */
function meterDeliveries(
	world: World,
	gathered: Map<number, Gathered>,
	solutions: Map<number, Solved>,
	hours: number,
) {
	for (let [component, entry] of gathered) {
		let drawn = solutions.get(component)?.solution?.drawn;
		if (drawn === undefined) continue;
		for (let { position, owner } of entry.deliveries) {
			let cubicMetres = (drawn[position] ?? 0) * hours;
			if (cubicMetres <= 0) continue;
			let delivered = (world.data.meter.current.bulkWater ??= {});
			delivered[owner] = (delivered[owner] ?? 0) + cubicMetres;
		}
	}
}

/**
 * Meters what each grid contract delivered this hour at its price, and the gas each gas plant
 * burned for what it delivered, by owner, so the economy bills the region for what was drawn.
 */
function meterContracts(
	world: World,
	gathered: Map<number, Gathered>,
	solutions: Map<number, Solved>,
	hours: number,
) {
	for (let [component, entry] of gathered) {
		let drawn = solutions.get(component)?.solution?.drawn;
		if (drawn === undefined) continue;
		for (let { position, owner, price } of entry.contracts) {
			let kWh = (drawn[position] ?? 0) * hours;
			if (kWh <= 0) continue;
			let charges = (world.data.meter.current.contractCharges ??= {});
			charges[owner] = (charges[owner] ?? 0) + kWh * price;
		}
		for (let { position, owner, gasPerKWh } of entry.burners) {
			let kWh = (drawn[position] ?? 0) * hours;
			if (kWh <= 0) continue;
			let burned = (world.data.meter.current.gasBurned ??= {});
			burned[owner] = (burned[owner] ?? 0) + kWh * gasPerKWh;
		}
	}
}

/**
 * Covers a health building's power shortfall of `missing` kW from its generator for this hour,
 * buying the fuel, while it has hours left this month; answers the service share it ends with.
 * A building off the grid or of another kind keeps `share`.
 */
function runBackup(world: World, building: Building, missing: number, share: number): number {
	if (building.status !== "operating" || building.network === null) return share;
	if (world.content.buildings[building.type]?.category !== "health") return share;
	if (backupHoursLeft(building, world.data.time) <= 0) return share;
	let month = Math.floor(world.data.time / MONTH);
	let used = building.backup?.month === month ? building.backup.hours : 0;
	building.backup = { month, hours: used + 1 };
	world.touchBuilding(building);
	let fuel = toCentavos(missing * BACKUP_FUEL_PER_KWH);
	world.transfer(building.owner, world.data.city.external, fuel, "backup-fuel");
	return 1;
}

/**
 * A producer's output share: what its condition and any outage leave of its rating, none while
 * floodwater stands in it, and for a pump, only as much as its power supply runs it.
 */
function producerFactor(building: Building, utility: Utility, now: number): number {
	if (building.flooded !== undefined) return 0;
	let available = availability(building, now);
	return utility.key === "water" ? available * building.service.electricity : available;
}

/**
 * How this month's sun scales a producer's rated output: the sunlit share follows irradiance
 * against a normal year, so a solar farm still averages its rated output over the year.
 */
function weatherFactor(world: World, capabilities: Capabilities): number {
	let sunlit = capabilities.sunlight ?? 0;
	if (sunlit === 0) return 1;
	let { weather, config } = world.data;
	return 1 - sunlit + sunlit * sunlightFactor(weather, config.climate);
}

/**
 * What a building draws this month: its rated demand, plus cooling power in a warm month, its
 * residents' electric cars charging at home, and the outdoor and cooling water they use when warm.
 */
function demandOf(
	world: World,
	building: Building,
	capabilities: Capabilities,
	utility: Utility,
): number {
	let base = capabilities[utility.demand] ?? 0;
	let { weather } = world.data;
	if (utility.key === "electricity") {
		let charging = building.residents * (world.data.fuel?.chargingPerResident ?? 0);
		return (
			base + coolingLoad(capabilities.cooling ?? 0, weather) + liftLoad(world, building) + charging
		);
	}
	return base + warmWeatherWater(building.residents, weather);
}

/**
 * The extra kW a well draws to lift its water from the aquifer's head, lowered by the wells
 * round it, to the ground, so a falling water table costs more power for the same water.
 */
function liftLoad(world: World, building: Building): number {
	if (world.content.buildings[building.type]?.waterSource !== "well") return 0;
	let aquifer = wellAquifer(world.data.aquifers);
	if (aquifer === undefined) return 0;
	let tileArea = world.data.config.tileSizeMeters ** 2;
	let lift = elevationAt(world, building) - headOf(aquifer, tileArea) + drawdownOf(world, building);
	let water = capabilitiesOf(building, world.content).waterProduction ?? 0;
	return (liftEnergy(lift) * water) / HOURS_PER_DAY;
}

/**
 * The share of its demand a building receives: 0 off every line and before it operates, what
 * reaches its node when it draws, and its component's supply share when it draws nothing.
 */
function serviceShare(
	building: Building,
	where: { component: number | null; node: string | null },
	need: number,
	solutions: ReadonlyMap<number, Solved>,
): number {
	if (where.component === null || where.node === null || building.status !== "operating") {
		return 0;
	}
	let solution = solutions.get(where.component)?.solution;
	if (solution === undefined) return 1;
	if (need > 0) return solution.served.get(where.node) ?? 0;
	return solution.served.size === 0 ? 1 : solution.supplyShare;
}
