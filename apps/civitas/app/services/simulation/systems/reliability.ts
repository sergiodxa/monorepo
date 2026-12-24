/**
 * Reliability: each month every standing building and road segment gets the wear rate its use
 * earns, so its condition falls continuously between months, and power and water plants may
 * fail, more often the more worn, going out of service until crews repair them at their owner's cost.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BuildingCategory } from "../catalog";
import type { ReliabilityReport } from "../diagnostics";
import type { Condition, Durability, FailureProfile } from "../reliability";
import type { RoadSegment } from "../road-graph";
import type { GameSettings } from "../settings";
import type { System, SystemContext } from "../system";
import type { Building } from "../types";
import type { World } from "../world";

import { busFlowOn } from "../buses";
import { DAY, MONTH, YEAR } from "../calendar";
import { heavyPasses, heavyWear, pavementPasses } from "../heavy-vehicles";
import { toCentavos } from "../money";
import {
	BROKEN_CONDITION,
	conditionAt,
	FAILURE_FREQUENCY,
	failureDraw,
	FULL_CONDITION,
	hazardPerYear,
	POTHOLE_CONDITION,
	repairCost,
	wearRate,
} from "../reliability";
import { carDamage, potholesOf, segmentSteps } from "../road-wear";
import { directionCapacity, ROAD_DESIGNS } from "../roads";
import { streetLabel } from "../streets";
import { figuresOf } from "../technology";

/** How long each category of building lasts with ordinary use and maintenance. */
const BUILDING_DURABILITY: Readonly<Record<BuildingCategory, Durability>> = {
	residential: { designLifeYears: 60, loadSensitivity: 1, useSensitivity: 0.5 },
	commercial: { designLifeYears: 50, loadSensitivity: 1, useSensitivity: 0.5 },
	industrial: { designLifeYears: 40, loadSensitivity: 1, useSensitivity: 0.5 },
	mixed: { designLifeYears: 60, loadSensitivity: 1, useSensitivity: 0.5 },
	education: { designLifeYears: 50, loadSensitivity: 1, useSensitivity: 0.5 },
	health: { designLifeYears: 40, loadSensitivity: 1, useSensitivity: 0.5 },
	power: { designLifeYears: 25, loadSensitivity: 2, useSensitivity: 0.5 },
	water: { designLifeYears: 30, loadSensitivity: 2, useSensitivity: 0.5 },
	park: { designLifeYears: 30, loadSensitivity: 0, useSensitivity: 0.5 },
	port: { designLifeYears: 50, loadSensitivity: 1, useSensitivity: 0.5 },
	waste: { designLifeYears: 30, loadSensitivity: 1, useSensitivity: 0.5 },
	transport: { designLifeYears: 40, loadSensitivity: 1, useSensitivity: 0.5 },
};

/** How a road's pavement wears: traffic over capacity ruins it fastest. */
const ROAD_DURABILITY: Durability = {
	designLifeYears: 25,
	loadSensitivity: 3,
	useSensitivity: 0.5,
};

/**
 * How fast assets wear under each setting: `slow` at half the pace, and `original` at the pace and
 * by the road rules saves kept before the budget scaled all maintenance.
 */
const WEAR_PACE: Readonly<Record<GameSettings["wear"], number>> = {
	on: 1,
	slow: 0.5,
	off: 0,
	original: 1,
};

/** Years a quiet, fully maintained street takes to wear from new pavement to its first potholes. */
export const ROAD_YEARS_TO_POTHOLES = 15;

/** How many times faster pavement wears with no maintenance than with it fully funded. */
export const UNMAINTAINED_WEAR = 10;

/** Extra wear at design traffic, over a quiet street's weather and age. */
const TRAFFIC_WEAR = 1.5;

/**
 * Thousandths of condition a road segment loses a day: weather and age on every street, more with
 * traffic and most over capacity, all multiplied as maintenance falls short of its need. `heavy`
 * is the early-morning trucks' wear, in the same units as `utilisation`, outside the peak's load.
 */
function roadWearRate(utilisation: number, coverage: number, heavy = 0): number {
	let base = (FULL_CONDITION - POTHOLE_CONDITION) / ((ROAD_YEARS_TO_POTHOLES * YEAR) / DAY);
	let traffic =
		1 +
		TRAFFIC_WEAR * (utilisation + heavy) +
		ROAD_DURABILITY.loadSensitivity * Math.max(0, utilisation - 1);
	let upkeep = 1 + (UNMAINTAINED_WEAR - 1) * (1 - Math.min(1, coverage));
	return base * traffic * upkeep;
}

/** Maintenance an asset needs a year, as a share of what replacing it costs. */
export const MAINTENANCE_RATE = 0.015;

/** How much fully funded maintenance slows wear. */
const PREVENTIVE_EFFECT = 0.5;

/** How often each kind of plant fails at full condition, and how fast that rises with wear. */
const FAILURE_PROFILES: Partial<Record<BuildingCategory, FailureProfile>> = {
	power: { baseFailureRate: 0.5, conditionSensitivity: 3 },
	water: { baseFailureRate: 0.4, conditionSensitivity: 3 },
};

/** How often a kilometre of road fails, closing the segment, and how fast that rises with wear. */
const ROAD_FAILURE: FailureProfile = { baseFailureRate: 0.1, conditionSensitivity: 4 };

/** Days a crew keeps a failed road segment closed while it repairs the pavement. */
export const ROAD_REPAIR_DAYS = 2;

/** Days a repair crew takes to bring a failed plant back. */
export const REPAIR_DAYS = 3;

/** Condition, in thousandths, a patch restores under `original` wear. */
const PATCH_RESTORES = 200;

/** Patching's cost as a share of replacing the condition it restores: cheap, and partial. */
export const PATCH_SHARE = 0.15;

/** Resurfacing's cost as a share of replacing the condition it restores. */
export const RESURFACE_SHARE = 0.4;

/**
 * Rebuilding a broken segment's cost as a share of replacing the condition it restores: its base
 * has failed and is dug out and laid again, so it costs as much as new road.
 */
const REBUILD_SHARE = 1;

/** Condition, in thousandths, a repair restores. */
export const REPAIR_RESTORES = 250;

/** A repair's cost as a share of replacing the condition it restores. */
export const REPAIR_SHARE = 0.5;

/**
 * Keeps on the report the potholed segment that trucks overload most, by passes beyond what its
 * pavement carries, so the advisor can say why that road breaks; ties keep the lowest id.
 */
function noteTruckWear(
	world: World,
	report: ReliabilityReport,
	segment: RoadSegment,
	passes: number,
) {
	if (segment.condition === undefined) return;
	if (conditionAt(segment.condition, world.data.time) >= POTHOLE_CONDITION) return;
	let built = pavementPasses(segment.design);
	let worst = report.trucks;
	if (worst !== undefined && worst.passes - worst.built >= passes - built) return;
	report.trucks = { segment: segment.id, street: streetLabel(segment), passes, built };
}

/** Runs monthly, as the month's money settles, after the networks have carried the month's load. */
export const reliability: System = {
	name: "reliability",
	interval: MONTH,
	owns: ["buildings.*.outage", "roads.segments.*.outage"],
	phases: {
		settle(ctx) {
			let { world } = ctx;
			let { wear } = world.data.config.settings;
			let pace = WEAR_PACE[wear];
			let report: ReliabilityReport = {
				buildings: { count: 0, condition: FULL_CONDITION },
				roads: { count: 0, condition: FULL_CONDITION },
				maintenance: { paid: 0, needed: 0 },
				works: { patched: 0, resurfaced: 0, cost: 0 },
				potholes: { segments: 0, broken: 0, carDamage: 0 },
				failures: [],
				outOfService: { buildings: 0, roads: 0 },
			};
			for (let building of world.buildings()) {
				if (building.status !== "operating") continue;
				let type = world.content.buildings[building.type];
				let durability = type === undefined ? undefined : BUILDING_DURABILITY[type.category];
				if (durability === undefined) continue;
				let replacement = figuresOf(building, world.content).constructionCost;
				let coverage = maintain(world, building.owner, replacement, report);
				let rate =
					pace *
					wearRate(durability, { utilisation: 1, coverage, preventiveEffect: PREVENTIVE_EFFECT });
				ctx.request("condition", {
					kind: "wear",
					asset: { type: "building", id: building.id },
					rate,
				});
			}
			for (let building of world.buildings()) checkFailure(ctx, building, report);
			let trucks =
				world.data.config.settings.truckWear === "on"
					? heavyPasses(world)
					: new Map<string, number>();
			for (let segment of Object.values(world.data.roads.segments)) {
				let design = ROAD_DESIGNS[segment.design];
				let capacity = design === undefined ? 0 : directionCapacity(design);
				let load = segment.flow + busFlowOn(world, segment.id);
				let utilisation = capacity > 0 ? load / capacity : 0;
				let passes = trucks.get(segment.id) ?? 0;
				let heavy = heavyWear(passes, segment.design, capacity);
				if (heavy > 0) noteTruckWear(world, report, segment, passes);
				let account = world.data.governments[segment.owner]?.account ?? segment.owner;
				let coverage = maintain(world, account, segmentReplacement(world, segment), report);
				let rate =
					wear === "original"
						? wearRate(ROAD_DURABILITY, {
								utilisation,
								coverage,
								preventiveEffect: PREVENTIVE_EFFECT,
							})
						: pace * roadWearRate(utilisation, coverage, heavy);
				ctx.request("condition", {
					kind: "wear",
					asset: { type: "road-segment", id: segment.id },
					rate,
				});
				checkRoadFailure(ctx, segment, account, report);
				repave(ctx, segment, account, report, rate);
			}
			chargeCarDamage(world, report);
			summarise(world, report);
			world.report("reliability", report);
		},
	},
	invariants: [
		{
			name: "car-repairs-from-households",
			watch: () => (world) => {
				let { households, businesses } = world.data.city;
				let found: string[] = [];
				let { current, previous } = world.data.ledger;
				for (let [side, book] of [
					["current", current],
					["previous", previous],
				] as const) {
					for (let [account, entries] of Object.entries(book)) {
						let amount = entries["car-repairs"] ?? 0;
						let allowed =
							amount === 0 ||
							(account === households && amount < 0) ||
							(account === businesses && amount > 0);
						if (!allowed) found.push(`${side} car-repairs moves ${amount} for ${account}`);
					}
				}
				return found;
			},
		},
	],
};

/**
 * Ends an outage whose repair is done, then draws this month's failure for a plant in service:
 * a seeded draw per plant and month against its hazard, so one plant's luck never moves
 * another's. A failure is repaired at once at the owner's cost, and takes the plant out of
 * service for the repair's days unless the game's repairs are instant.
 */
function checkFailure(ctx: SystemContext, building: Building, report: ReliabilityReport) {
	let { world } = ctx;
	let now = world.data.time;
	let settings = world.data.config.settings;
	let type = world.content.buildings[building.type];
	let profile = type === undefined ? undefined : FAILURE_PROFILES[type.category];
	if (building.outage !== undefined && building.outage.until <= now) {
		delete building.outage;
		world.touchBuilding(building);
	}
	let frequency = FAILURE_FREQUENCY[settings.failures];
	if (profile === undefined || frequency === 0 || building.outage !== undefined) return;
	if (building.status !== "operating" || building.condition === undefined) return;
	let condition = conditionAt(building.condition, now);
	let chance = 1 - Math.exp(-hazardPerYear(condition, profile, frequency) / 12);
	if (failureDraw(world.data.config.seed, building.id, Math.floor(now / MONTH)) >= chance) return;
	let restored = Math.min(FULL_CONDITION, Math.round(condition) + REPAIR_RESTORES);
	let replacement = figuresOf(building, world.content).constructionCost;
	let cost = toCentavos(repairCost(condition, restored, replacement, REPAIR_SHARE));
	world.transfer(building.owner, world.data.city.external, cost, "repair");
	report.failures.push({ asset: "building", id: building.id, kind: building.type, cost });
	ctx.request("condition", {
		kind: "restore",
		asset: { type: "building", id: building.id },
		value: restored,
	});
	if (settings.repairs === "instant") return;
	building.outage = { since: now, until: now + REPAIR_DAYS * DAY };
	world.touchBuilding(building);
}

/**
 * Reopens a segment whose repair is done, then draws this month's failure for an open one,
 * its hazard scaled by its length. A failure is repaired at the owner's cost and closes the
 * segment for the repair's days unless the game's repairs are instant.
 */
function checkRoadFailure(
	ctx: SystemContext,
	segment: RoadSegment,
	account: string,
	report: ReliabilityReport,
) {
	let { world } = ctx;
	let now = world.data.time;
	let settings = world.data.config.settings;
	if (segment.outage !== undefined && segment.outage.until <= now) {
		delete segment.outage;
		world.touchRoadSegment(segment);
	}
	let frequency = FAILURE_FREQUENCY[settings.failures];
	if (frequency === 0 || segment.outage !== undefined || segment.condition === undefined) return;
	let condition = conditionAt(segment.condition, now);
	let km = (segmentSteps(world, segment) * world.data.config.tileSizeMeters) / 1000;
	let chance = 1 - Math.exp((-hazardPerYear(condition, ROAD_FAILURE, frequency) * km) / 12);
	if (failureDraw(world.data.config.seed, segment.id, Math.floor(now / MONTH)) >= chance) return;
	let restored = Math.min(FULL_CONDITION, Math.round(condition) + REPAIR_RESTORES);
	let cost = toCentavos(
		repairCost(condition, restored, segmentReplacement(world, segment), REPAIR_SHARE),
	);
	world.transfer(account, world.data.city.external, cost, "repair");
	report.failures.push({ asset: "road-segment", id: segment.id, kind: segment.design, cost });
	ctx.request("condition", {
		kind: "restore",
		asset: { type: "road-segment", id: segment.id },
		value: restored,
	});
	if (settings.repairs === "instant") return;
	segment.outage = { since: now, until: now + ROAD_REPAIR_DAYS * DAY };
	world.touchRoadSegment(segment);
}

/**
 * Pays this month's maintenance on an asset worth `replacement` units and answers the share of
 * its need that was met. A government pays the share its maintenance budget funds, as far as
 * its treasury allows; private owners maintain from their upkeep and always meet the need.
 */
function maintain(
	world: World,
	account: string,
	replacement: number,
	report: ReliabilityReport,
): number {
	let funded = fundedShare(world, account);
	let need = toCentavos((replacement * MAINTENANCE_RATE) / 12);
	if (need <= 0) return funded;
	let paid = world.transfer(
		account,
		world.data.city.external,
		Math.round(need * funded),
		"maintenance",
	);
	report.maintenance.paid += paid;
	report.maintenance.needed += need;
	return paid / need;
}

/**
 * The share of its maintenance need an account's budget funds: the government's enacted budget,
 * or 1 for a private owner, who maintains from its upkeep.
 */
function fundedShare(world: World, account: string): number {
	let government = Object.values(world.data.governments).find((each) => each.account === account);
	if (government === undefined) return 1;
	let enacted = government.policies["asset-maintenance"];
	return enacted?.policy === "asset-maintenance/budget" ? (enacted.parameters.funded ?? 1) : 1;
}

/**
 * Repaves a segment with potholes out of its owner's maintenance budget: crews patch potholed
 * pavement, restoring part of its condition cheaply, and resurface broken pavement to new. A
 * budget below full does that share of the work, and a short treasury as much as it can pay.
 */
function repave(
	ctx: SystemContext,
	segment: RoadSegment,
	account: string,
	report: ReliabilityReport,
	rate: number,
) {
	let { world } = ctx;
	if (segment.condition === undefined) return;
	let condition = conditionAt(segment.condition, world.data.time);
	if (condition >= POTHOLE_CONDITION) return;
	let funded = Math.min(1, fundedShare(world, account));
	let { resurface, target, share } = repaving(
		condition,
		funded,
		rate,
		world.data.config.settings.wear === "original",
	);
	let replacement = segmentReplacement(world, segment);
	let need = toCentavos(repairCost(condition, target, replacement, share));
	report.maintenance.needed += need;
	if (need <= 0 || funded <= 0) return;
	let paid = world.transfer(
		account,
		world.data.city.external,
		Math.round(need * funded),
		resurface ? "resurfacing" : "patching",
	);
	if (paid <= 0) return;
	report.maintenance.paid += paid;
	report.works.cost += paid;
	report.works[resurface ? "resurfaced" : "patched"] += 1;
	ctx.request("condition", {
		kind: "restore",
		asset: { type: "road-segment", id: segment.id },
		value: Math.round(condition + (target - condition) * (paid / need)),
	});
}

/** One month's work on a potholed segment: what it is, the condition it aims for, and its cost share. */
interface Repaving {
	resurface: boolean;
	target: number;
	share: number;
}

/**
 * The month's work on a segment in `condition`. A fully funded budget resurfaces potholes away, a
 * partial one patches the funded share of the month's wear, and a broken segment is rebuilt as
 * new road. Under `original` wear, patching restores a fixed amount and broken roads resurface.
 */
function repaving(condition: number, funded: number, rate: number, original: boolean): Repaving {
	let broken = condition < BROKEN_CONDITION;
	if (original) {
		return broken
			? { resurface: true, target: FULL_CONDITION, share: RESURFACE_SHARE }
			: {
					resurface: false,
					target: Math.min(FULL_CONDITION, condition + PATCH_RESTORES),
					share: PATCH_SHARE,
				};
	}
	if (broken) return { resurface: true, target: FULL_CONDITION, share: REBUILD_SHARE };
	if (funded >= 1) return { resurface: true, target: FULL_CONDITION, share: RESURFACE_SHARE };
	let patched = Math.min(FULL_CONDITION, condition + (rate * MONTH) / DAY);
	return { resurface: false, target: patched, share: PATCH_SHARE };
}

/**
 * Charges the month's pothole damage to the households who drive the city's roads, paid to
 * local businesses that repair their cars, as far as their savings allow.
 */
function chargeCarDamage(world: World, report: ReliabilityReport) {
	let { households, businesses } = world.data.city;
	for (let segment of Object.values(world.data.roads.segments)) {
		let state = potholesOf(world, segment).state;
		if (state !== "smooth") report.potholes.segments += 1;
		if (state === "broken") report.potholes.broken += 1;
	}
	let damage = toCentavos(carDamage(world));
	if (damage <= 0) return;
	report.potholes.carDamage = world.transfer(households, businesses, damage, "car-repairs");
}

/** What rebuilding a segment costs: its tiles at its design's price per tile. */
function segmentReplacement(world: World, segment: RoadSegment): number {
	let design = ROAD_DESIGNS[segment.design];
	let street = ROAD_DESIGNS["street-2"];
	if (design === undefined || street === undefined) return 0;
	let perTile = (world.data.config.prices.road * design.costPerMeter) / street.costPerMeter;
	return segmentSteps(world, segment) * perTile;
}

/** Fills the report's average conditions and what stands out of service at the month's close. */
function summarise(world: World, report: ReliabilityReport) {
	let now = world.data.time;
	let buildings = world.buildings().filter((building) => building.condition !== undefined);
	let segments = Object.values(world.data.roads.segments);
	let worn = segments.filter((segment) => segment.condition !== undefined);
	report.buildings = { count: buildings.length, condition: averageCondition(buildings, now) };
	report.roads = { count: worn.length, condition: averageCondition(worn, now) };
	report.outOfService = {
		buildings: world.buildings().filter((building) => (building.outage?.until ?? 0) > now).length,
		roads: segments.filter((segment) => (segment.outage?.until ?? 0) > now).length,
	};
}

/** The mean condition of assets that have one, in whole thousandths; full with none. */
function averageCondition(assets: ReadonlyArray<{ condition?: Condition }>, now: number): number {
	if (assets.length === 0) return FULL_CONDITION;
	let total = assets.reduce((sum, asset) => sum + conditionAt(asset.condition!, now), 0);
	return Math.round(total / assets.length);
}
