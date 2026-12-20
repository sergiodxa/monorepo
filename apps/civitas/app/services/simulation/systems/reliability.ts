/**
 * Reliability: each month every standing building and road segment gets the wear rate its use
 * earns, so its condition falls continuously between months and is read on demand. Assets with
 * no condition yet start as new. With wear off, nothing wears.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BuildingCategory } from "../catalog";
import type { Condition, Durability } from "../reliability";
import type { System } from "../system";
import type { World } from "../world";

import { MONTH } from "../calendar";
import { FULL_CONDITION, rebase, wearRate } from "../reliability";
import { directionCapacity, ROAD_DESIGNS } from "../roads";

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

/** A change in rate smaller than this keeps the stored condition, so steady assets send nothing. */
const RATE_TOLERANCE = 1e-6;

/** Runs monthly, as the month's money settles, after the networks have carried the month's load. */
export const reliability: System = {
	name: "reliability",
	interval: MONTH,
	owns: ["buildings.*.condition", "roads.segments.*.condition"],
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
