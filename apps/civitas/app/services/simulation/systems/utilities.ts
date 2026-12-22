/**
 * Electricity and water distribution. Each component of a utility's lines pools the production
 * of the plants along it, plus the regional import where it enters, and shares that supply with
 * every consumer along it in proportion; a component is solved again only when its inputs change.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Capabilities } from "../catalog";
import type { ComponentReport, UtilityReport } from "../diagnostics";
import type { NetworkGraph, NetworkSegment } from "../road-graph";
import type { System } from "../system";
import type { Building, UtilityStats } from "../types";
import type { World } from "../world";

import { HOUR, MONTH } from "../calendar";
import { coolingLoad, HOURS_PER_DAY, sunlightFactor, warmWeatherWater } from "../climate";
import { elevationAt, isSea } from "../elevation";
import { rectEdgeNeighbors } from "../geometry";
import { headOf, liftEnergy, wellAquifer, wellYieldShare } from "../hydrology";
import { toCentavos } from "../money";
import { availability, backupHoursLeft } from "../reliability";
import { capabilitiesOf } from "../technology";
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
	supply: number;
	demand: number;
	served: number;
}

/**
 * Each graph's last solution per component. A graph is rebuilt whenever its lines change, so a
 * cached solution only ever describes the topology it was solved on.
 */
const SOLVED = new WeakMap<object, Map<number, Solved>>();

/** The component each building's edge reaches on a graph, worked out once per building. */
const ACCESS = new WeakMap<object, Map<string, number | null>>();

/** The component `building` reaches on `graph`, cached for as long as that graph stands. */
function accessOn<S extends NetworkSegment>(
	graph: NetworkGraph<S>,
	building: Building,
): number | null {
	let cache = ACCESS.get(graph) ?? new Map<string, number | null>();
	ACCESS.set(graph, cache);
	let cached = cache.get(building.id);
	if (cached !== undefined) return cached;
	let access = graph.accessOf(building);
	cache.set(building.id, access);
	return access;
}

/**
 * The share of demand a component meets, solved again only when its supply or demand moved
 * since the last solve on the same graph; `solve` counts the solves that ran.
 */
function servedShare(
	graph: object,
	component: number,
	supply: number,
	demand: number,
	solve: () => void,
): number {
	let solved = SOLVED.get(graph) ?? new Map<number, Solved>();
	SOLVED.set(graph, solved);
	let last = solved.get(component);
	if (last !== undefined && last.supply === supply && last.demand === demand) return last.served;
	solve();
	let served = demand === 0 ? 1 : Math.min(1, supply / demand);
	solved.set(component, { supply, demand, served });
	return served;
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
		"stats.electricity",
		"stats.water",
		"meter",
	],
	phases: {
		allocate({ world }) {
			let network = world.network();
			let regional = world.regionalComponent();
			for (let building of world.buildings()) {
				let access = accessOn(network, building);
				let connected = access !== null && access === regional;
				if (access !== building.network || connected !== building.connected) {
					building.network = access;
					building.connected = connected;
					world.touchBuilding(building);
				}
			}
			let reports: UtilityReport[] = [];
			for (let utility of UTILITIES) {
				let { stats, components, solved } = distribute(world, utility);
				world.data.stats[utility.key] = stats;
				reports.push({ utility: utility.key, components, solved });
			}
			alertBreakdowns(world);
			if (world.data.time % MONTH === 0) closeMonth(world);
			world.report("utilities", reports);
		},
	},
};

/**
 * Closes the billing month that ends now: its readings become the closed period the economy
 * bills this tick, and a new month starts from zero.
 */
function closeMonth(world: World) {
	let { meter } = world.data;
	meter.closed = { ...meter.current, month: Math.round(world.data.time / MONTH) };
	meter.current = emptyMeter();
}

/**
 * Solves one utility across every component, updating each building's service and the meter,
 * and reports each component's production, imports and demand in component order.
 */
function distribute(
	world: World,
	utility: Utility,
): { stats: UtilityStats; components: ComponentReport[]; solved: number } {
	let lines = world.utilityNetwork(utility.key);
	let regional = world.regionalUtilityComponent(utility.key);
	let access = new Map(
		world.buildings().map((building) => [building.id, accessOn(lines, building)]),
	);
	let supply = new Map<number, number>();
	let demand = new Map<number, number>();
	let produced = 0;
	let sources = utility.key === "water" ? waterSources(world) : null;
	let pumped = 0;
	for (let building of world.buildings()) {
		let component = access.get(building.id) ?? null;
		if (component === null || building.status !== "operating") continue;
		let capabilities = capabilitiesOf(building, world.content);
		let source = sources?.factor(building) ?? { share: 1, well: false };
		let output =
			(capabilities[utility.production] ?? 0) *
			producerFactor(building, utility, world.data.time) *
			weatherFactor(world, capabilities) *
			source.share;
		if (source.well) pumped += output;
		produced += output;
		add(supply, component, output);
		add(demand, component, demandOf(world, building, capabilities, utility));
	}
	let production = new Map(supply);
	let importCapacity = utility.importCapacity(world);
	let imported = 0;
	if (regional !== null) {
		let local = supply.get(regional) ?? 0;
		imported = Math.min(importCapacity, Math.max(0, (demand.get(regional) ?? 0) - local));
		add(supply, regional, importCapacity);
	}

	let solved = 0;
	let served = new Map<number, number>();
	for (let component of [...demand.keys()].sort((a, b) => a - b)) {
		let share = servedShare(
			lines,
			component,
			supply.get(component) ?? 0,
			demand.get(component) ?? 0,
			() => (solved += 1),
		);
		served.set(component, share);
	}

	let totalDemand = 0;
	let met = 0;
	for (let building of world.buildings()) {
		let need = demandOf(world, building, capabilitiesOf(building, world.content), utility);
		let share = serviceShare(building, access.get(building.id) ?? null, served);
		if (utility.key === "electricity" && share < 1 && need > 0) {
			share = runBackup(world, building, need * (1 - share), share);
		}
		if (building.service[utility.key] !== share) {
			building.service[utility.key] = share;
			world.touchBuilding(building);
		}
		if (building.status !== "operating" || need === 0) continue;
		totalDemand += need;
		met += need * share;
		let meter =
			utility.key === "electricity"
				? world.data.meter.current.electricityByAccount
				: world.data.meter.current.waterByAccount;
		meter[building.owner] = (meter[building.owner] ?? 0) + need * share * utility.perHour;
	}
	let aquifer = wellAquifer(world.data.aquifers);
	if (pumped > 0 && aquifer !== undefined) {
		let abstraction = (world.data.meter.current.abstraction ??= {});
		abstraction[aquifer.id] = (abstraction[aquifer.id] ?? 0) + pumped * utility.perHour;
	}
	if (utility.key === "electricity")
		world.data.meter.current.importedKWh += imported * utility.perHour;
	else world.data.meter.current.importedWater += imported * utility.perHour;

	let networks = [...new Set([...production.keys(), ...demand.keys()])].sort((a, b) => a - b);
	let components = networks.map((network): ComponentReport => {
		let isRegional = network === regional;
		let wanted = demand.get(network) ?? 0;
		let available = supply.get(network) ?? 0;
		return {
			network,
			regional: isRegional,
			produced: production.get(network) ?? 0,
			imported: isRegional ? imported : 0,
			importCapacity: isRegional ? importCapacity : 0,
			demand: wanted,
			served: wanted === 0 ? 1 : Math.min(1, available / wanted),
		};
	});
	let stats = {
		supply: produced + (regional === null ? 0 : importCapacity),
		demand: totalDemand,
		produced,
		imported,
		satisfaction: totalDemand === 0 ? 1 : met / totalDemand,
	};
	return { stats, components, solved };
}

/**
 * Sends one alert for each plant that failed within the last hour and left people on its network
 * short of power or water: the first allocation after a failure is the one that sees what it cut.
 */
function alertBreakdowns(world: World) {
	let now = world.data.time;
	for (let plant of world.buildings()) {
		let since = plant.outage?.since;
		if (since === undefined || now <= since || now - since > HOUR) continue;
		if (plant.network === null) continue;
		let without = { electricity: 0, water: 0 };
		let buildings = 0;
		for (let building of world.buildings()) {
			if (building.network !== plant.network || building.residents + building.workers === 0) {
				continue;
			}
			let power = building.service.electricity < 1;
			let water = building.service.water < 1;
			if (!power && !water) continue;
			buildings += 1;
			if (power) without.electricity += building.residents;
			if (water) without.water += building.residents;
		}
		if (buildings === 0) continue;
		world.changes.push({
			type: "breakdown",
			alert: {
				building: plant.id,
				kind: plant.type,
				at: since,
				until: plant.outage!.until,
				buildings,
				without,
			},
		});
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
 * What a building draws this month: its rated demand, plus cooling power in a warm month and
 * the outdoor and cooling water its residents use when it is warm.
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
		return base + coolingLoad(capabilities.cooling ?? 0, weather) + liftLoad(world, building);
	}
	return base + warmWeatherWater(building.residents, weather);
}

/**
 * The extra kW a well draws to lift its water from the aquifer's head to the ground, so a
 * falling water table costs more power for the same water.
 */
function liftLoad(world: World, building: Building): number {
	if (world.content.buildings[building.type]?.waterSource !== "well") return 0;
	let aquifer = wellAquifer(world.data.aquifers);
	if (aquifer === undefined) return 0;
	let tileArea = world.data.config.tileSizeMeters ** 2;
	let lift = elevationAt(world, building) - headOf(aquifer, tileArea);
	let water = capabilitiesOf(building, world.content).waterProduction ?? 0;
	return (liftEnergy(lift) * water) / HOURS_PER_DAY;
}

/** Where a water producer's water comes from this month, and how much of its capacity it gets. */
interface SourceShare {
	share: number;
	well: boolean;
}

/**
 * The month's limits on water sources: wells yield what the aquifer's head allows, the estuary
 * is unlimited, and river intakes share the river's allowance in proportion to their capacity.
 */
function waterSources(world: World): { factor: (building: Building) => SourceShare } {
	let aquifer = wellAquifer(world.data.aquifers);
	let tileArea = world.data.config.tileSizeMeters ** 2;
	let wellShare = aquifer === undefined ? 0 : wellYieldShare(aquifer, tileArea);
	let sourceOf = (building: Building) => world.content.buildings[building.type]?.waterSource;
	let fromRiver = (building: Building) =>
		sourceOf(building) === "intake" &&
		!rectEdgeNeighbors(building).some((tile) => isSea(world, tile));
	let riverCapacity = 0;
	for (let building of world.buildings()) {
		if (building.status !== "operating" || !fromRiver(building)) continue;
		riverCapacity += capabilitiesOf(building, world.content).waterProduction ?? 0;
	}
	let riverShare = riverCapacity > 0 ? Math.min(1, world.data.river.allowance / riverCapacity) : 1;
	return {
		factor(building) {
			let source = sourceOf(building);
			if (source === "well") return { share: wellShare, well: true };
			if (source === "intake" && fromRiver(building)) return { share: riverShare, well: false };
			return { share: 1, well: false };
		},
	};
}

/** The share of demand its component meets, 0 off every line and before it operates. */
function serviceShare(
	building: Building,
	component: number | null,
	served: ReadonlyMap<number, number>,
): number {
	if (component === null || building.status !== "operating") return 0;
	return served.get(component) ?? 1;
}

/** Adds `amount` to the entry for `key`. */
function add(map: Map<number, number>, key: number, amount: number) {
	map.set(key, (map.get(key) ?? 0) + amount);
}
