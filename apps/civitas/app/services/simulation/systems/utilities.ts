/**
 * Electricity and water distribution. Networks follow the roads: each road component pools the
 * production of the plants beside it, plus the regional imports where the highway enters, and
 * shares that supply with every consumer beside it, in proportion to what it can meet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ComponentReport, UtilityReport } from "../diagnostics";
import type { System } from "../system";
import type { Building, UtilityStats } from "../types";
import type { World } from "../world";

import { HOUR, MONTH } from "../calendar";
import { BUILDING_TYPES } from "../catalog";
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
		"stats.electricity",
		"stats.water",
		"meter",
	],
	phases: {
		allocate({ world }) {
			let network = world.network();
			let regional = world.regionalComponent();
			for (let building of world.buildings()) {
				let access = network.accessOf(building);
				let connected = access !== null && access === regional;
				if (access !== building.network || connected !== building.connected) {
					building.network = access;
					building.connected = connected;
					world.touchBuilding(building);
				}
			}
			let hours = minutesBetweenRuns(world.data.config.minutesPerTick) / HOUR;
			let reports: UtilityReport[] = [];
			for (let utility of UTILITIES) {
				let { stats, components } = distribute(world, utility, regional, hours);
				world.data.stats[utility.key] = stats;
				reports.push({ utility: utility.key, components });
			}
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
 * Minutes between two runs of an hourly system under ticks of `minutesPerTick`: it runs when
 * the clock is a multiple of both, so each run meters the whole stretch since the last one.
 */
export function minutesBetweenRuns(minutesPerTick: number): number {
	let a = HOUR;
	let b = minutesPerTick;
	while (b !== 0) [a, b] = [b, a % b];
	return (HOUR * minutesPerTick) / a;
}

/**
 * Solves one utility across every component, updating each building's service and the meter,
 * and reports each component's production, imports and demand in component order.
 */
function distribute(
	world: World,
	utility: Utility,
	regional: number | null,
	hours: number,
): { stats: UtilityStats; components: ComponentReport[] } {
	let supply = new Map<number, number>();
	let demand = new Map<number, number>();
	let produced = 0;
	for (let building of world.buildings()) {
		if (building.network === null || building.status !== "operating") continue;
		let capabilities = BUILDING_TYPES[building.type]?.capabilities ?? {};
		let output = (capabilities[utility.production] ?? 0) * producerFactor(building, utility);
		produced += output;
		add(supply, building.network, output);
		add(demand, building.network, capabilities[utility.demand] ?? 0);
	}
	let production = new Map(supply);
	let importCapacity = utility.importCapacity(world);
	let imported = 0;
	if (regional !== null) {
		let local = supply.get(regional) ?? 0;
		imported = Math.min(importCapacity, Math.max(0, (demand.get(regional) ?? 0) - local));
		add(supply, regional, importCapacity);
	}

	let totalDemand = 0;
	let met = 0;
	for (let building of world.buildings()) {
		let need = BUILDING_TYPES[building.type]?.capabilities[utility.demand] ?? 0;
		let share = serviceShare(building, supply, demand);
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
		meter[building.owner] = (meter[building.owner] ?? 0) + need * share * utility.perHour * hours;
	}
	if (utility.key === "electricity")
		world.data.meter.current.importedKWh += imported * utility.perHour * hours;
	else world.data.meter.current.importedWater += imported * utility.perHour * hours;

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
	return { stats, components };
}

/** A producer's output share: a pump runs only as well as its power supply. */
function producerFactor(building: Building, utility: Utility): number {
	return utility.key === "water" ? building.service.electricity : 1;
}

/** The share of demand its component can meet, 0 without a road and before it operates. */
function serviceShare(
	building: Building,
	supply: Map<number, number>,
	demand: Map<number, number>,
): number {
	if (building.network === null || building.status !== "operating") return 0;
	let wanted = demand.get(building.network) ?? 0;
	if (wanted === 0) return 1;
	return Math.min(1, (supply.get(building.network) ?? 0) / wanted);
}

/** Adds `amount` to the entry for `key`. */
function add(map: Map<number, number>, key: number, amount: number) {
	map.set(key, (map.get(key) ?? 0) + amount);
}
