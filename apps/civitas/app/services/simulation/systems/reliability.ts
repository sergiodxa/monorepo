/**
 * Reliability: each month every standing building and road segment gets the wear rate its use
 * earns, so its condition falls continuously between months, and power and water plants may
 * fail, more often the more worn, going out of service until crews repair them at their owner's cost.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BuildingCategory } from "../catalog";
import type { Condition, Durability, FailureProfile } from "../reliability";
import type { System } from "../system";
import type { Building } from "../types";
import type { World } from "../world";

import { DAY, MONTH } from "../calendar";
import { toCentavos } from "../money";
import {
	conditionAt,
	FAILURE_FREQUENCY,
	failureDraw,
	FULL_CONDITION,
	hazardPerYear,
	rebase,
	repairCost,
	wearRate,
} from "../reliability";
import { directionCapacity, ROAD_DESIGNS } from "../roads";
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
};

/** How a road's pavement wears: traffic over capacity ruins it fastest. */
const ROAD_DURABILITY: Durability = {
	designLifeYears: 25,
	loadSensitivity: 3,
	useSensitivity: 0.5,
};

/** How much fully paid maintenance slows wear; every owner pays upkeep in full until budgets exist. */
const PREVENTIVE_EFFECT = 0.5;

/** How often each kind of plant fails at full condition, and how fast that rises with wear. */
const FAILURE_PROFILES: Partial<Record<BuildingCategory, FailureProfile>> = {
	power: { baseFailureRate: 0.5, conditionSensitivity: 3 },
	water: { baseFailureRate: 0.4, conditionSensitivity: 3 },
};

/** Days a repair crew takes to bring a failed plant back. */
const REPAIR_DAYS = 3;

/** Condition, in thousandths, a repair restores. */
const REPAIR_RESTORES = 250;

/** A repair's cost as a share of replacing the condition it restores. */
const REPAIR_SHARE = 0.5;

/** A change in rate smaller than this keeps the stored condition, so steady assets send nothing. */
const RATE_TOLERANCE = 1e-6;

/** Runs monthly, as the month's money settles, after the networks have carried the month's load. */
export const reliability: System = {
	name: "reliability",
	interval: MONTH,
	owns: ["buildings.*.condition", "buildings.*.outage", "roads.segments.*.condition"],
	phases: {
		settle({ world }) {
			let wear = world.data.config.settings.wear !== "off";
			for (let building of world.buildings()) {
				if (building.status !== "operating") continue;
				let type = world.content.buildings[building.type];
				let durability = type === undefined ? undefined : BUILDING_DURABILITY[type.category];
				if (durability === undefined) continue;
				let rate = wear
					? wearRate(durability, {
							utilisation: 1,
							coverage: 1,
							preventiveEffect: PREVENTIVE_EFFECT,
						})
					: 0;
				let condition = updated(world, building.condition, rate);
				if (condition === building.condition) continue;
				building.condition = condition;
				world.touchBuilding(building);
			}
			for (let building of world.buildings()) checkFailure(world, building);
			for (let segment of Object.values(world.data.roads.segments)) {
				let design = ROAD_DESIGNS[segment.design];
				let capacity = design === undefined ? 0 : directionCapacity(design);
				let utilisation = capacity > 0 ? segment.flow / capacity : 0;
				let rate = wear
					? wearRate(ROAD_DURABILITY, {
							utilisation,
							coverage: 1,
							preventiveEffect: PREVENTIVE_EFFECT,
						})
					: 0;
				let condition = updated(world, segment.condition, rate);
				if (condition === segment.condition) continue;
				segment.condition = condition;
				world.touchRoadSegment(segment);
			}
		},
	},
};

/**
 * The condition with `rate` from now: a new asset's full condition when it has none, the same
 * object when its rate already matches, so callers send a change only for a real one.
 */
function updated(world: World, condition: Condition | undefined, rate: number): Condition {
	let now = world.data.time;
	if (condition === undefined) return { value: FULL_CONDITION, at: now, rate };
	if (Math.abs(condition.rate - rate) < RATE_TOLERANCE) return condition;
	return rebase(condition, now, rate);
}

/**
 * Ends an outage whose repair is done, then draws this month's failure for a plant in service:
 * a seeded draw per plant and month against its hazard, so one plant's luck never moves
 * another's. A failure is repaired at once at the owner's cost, and takes the plant out of
 * service for the repair's days unless the game's repairs are instant.
 */
function checkFailure(world: World, building: Building) {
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
	building.condition = { value: restored, at: now, rate: building.condition.rate };
	if (settings.repairs !== "instant") building.outage = { until: now + REPAIR_DAYS * DAY };
	world.touchBuilding(building);
}
