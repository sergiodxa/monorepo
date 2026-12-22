/**
 * Reliability arithmetic: an asset's condition read from its last value and wear rate, the
 * capacity a worn asset keeps, failure hazards, and failure times drawn per asset from the
 * seed alone, so failures are reproducible and one asset's fate never shifts another's.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Seed } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import { DAY, MONTH, YEAR } from "./calendar";

/** A new asset's condition, in thousandths; whole numbers keep saved conditions exact. */
export const FULL_CONDITION = 1_000;

/** Days in the calendar's year, the period design lives are stated in. */
const DAYS_PER_YEAR = YEAR / DAY;

/**
 * How the per-game failure setting scales every hazard: `normal` is the catalog's rate,
 * `rare` a quarter of it, `frequent` three times it, and `off` no failures at all.
 */
export const FAILURE_FREQUENCY = { off: 0, rare: 0.25, normal: 1, frequent: 3 } as const;

/**
 * An asset's condition as saved: its value in thousandths at minute `at`, and the thousandths
 * it loses a day since. Read with `conditionAt`; nothing updates it tick by tick.
 */
export interface Condition {
	value: number;
	at: number;
	rate: number;
	/** The last damage from outside wear, and when; a later repair or rebase keeps it. */
	damage?: { cause: "flood" | "surge"; at: number };
}

/** How a type or road design wears, from its catalog data. */
export interface Durability {
	designLifeYears: number;
	/** Extra wear per unit of utilisation above capacity. */
	loadSensitivity: number;
	/** Extra wear per unit of utilisation. */
	useSensitivity: number;
}

/** What an asset went through last month. */
export interface WearInputs {
	/** Output, or traffic, over capacity: 1 at full use, above 1 overloaded. */
	utilisation: number;
	/** Share of the asset's required maintenance its owner paid, between 0 and 1. */
	coverage: number;
	/** How much fully paid maintenance slows wear, between 0 and 1. */
	preventiveEffect: number;
}

/** How condition limits capacity. */
export interface CapacityCurve {
	/** Condition, in thousandths, below which capacity starts to fall. */
	wornThreshold: number;
	/** Share of capacity left at condition 0. */
	minCapacity: number;
}

/** How often an asset fails. */
export interface FailureProfile {
	/** Failures a year at full condition. */
	baseFailureRate: number;
	/** How steeply the hazard rises as condition falls to 0. */
	conditionSensitivity: number;
}

/** The condition at minute `now`, never below 0. */
export function conditionAt(condition: Condition, now: number): number {
	return Math.max(0, condition.value - condition.rate * ((now - condition.at) / DAY));
}

/**
 * Writes today's condition, rounded to a whole thousandth, with a new rate. Whoever changes an
 * asset's rate rebases first, so its condition reads continuously across the change.
 */
export function rebase(condition: Condition, now: number, rate: number): Condition {
	return { ...condition, value: Math.round(conditionAt(condition, now)), at: now, rate };
}

/** Thousandths of condition an asset loses a day, from its durability and last month's use. */
export function wearRate(durability: Durability, inputs: WearInputs): number {
	let base = FULL_CONDITION / (durability.designLifeYears * DAYS_PER_YEAR);
	let use =
		1 +
		durability.loadSensitivity * Math.max(0, inputs.utilisation - 1) +
		durability.useSensitivity * inputs.utilisation;
	return base * use * (1 - inputs.preventiveEffect * inputs.coverage);
}

/** The share of its capacity an asset in `condition` delivers. */
export function capacityFactor(condition: number, curve: CapacityCurve): number {
	if (condition >= curve.wornThreshold) return 1;
	return curve.minCapacity + (1 - curve.minCapacity) * (condition / curve.wornThreshold);
}

/** Failures a year an asset in `condition` suffers, scaled by the game's failure setting. */
export function hazardPerYear(
	condition: number,
	profile: FailureProfile,
	frequency: number,
): number {
	let worn = 1 - condition / FULL_CONDITION;
	return frequency * profile.baseFailureRate * Math.exp(profile.conditionSensitivity * worn);
}

/**
 * Minutes until the next failure at a constant hazard, from a uniform draw in [0, 1): the
 * exponential waiting time. Exponential waits have no memory, so a check that finds the hazard
 * changed may simply draw again.
 */
export function failureDelay(hazard: number, uniform: number): number {
	if (hazard <= 0) return Infinity;
	return (-Math.log(1 - uniform) / hazard) * YEAR;
}

/**
 * A uniform draw in [0, 1) for one asset's `counter`-th failure check, from the world seed and
 * the asset id alone, so no other asset's draws shift it.
 */
export function failureDraw(seed: Seed, asset: string, counter: number): number {
	return createRandom(`${seed}|failure|${asset}|${counter}`).next();
}

/**
 * The minute a wearing condition reaches `level` thousandths: now if it already has, and never
 * if it is not wearing. Used to schedule threshold checks as events.
 */
export function minutesUntil(condition: Condition, level: number): number {
	if (condition.value <= level) return condition.at;
	if (condition.rate <= 0) return Infinity;
	return condition.at + ((condition.value - level) / condition.rate) * DAY;
}

/** What restoring an asset from `condition` to `target` costs, as a share of replacing it. */
export function repairCost(
	condition: number,
	target: number,
	replacementCost: number,
	share: number,
): number {
	return (Math.max(0, target - condition) / FULL_CONDITION) * replacementCost * share;
}

/** An asset out of service until a repair completes. */
export interface Outage {
	/** The minute the asset failed; absent on outages saved before it was kept. */
	since?: number;
	/** The minute the repair completes and service resumes. */
	until: number;
}

/**
 * A breakdown that left people without power or water: the one notification a failure earns,
 * naming the failed plant, the buildings it cut off, and the residents left without each utility.
 */
export interface BreakdownAlert {
	building: string;
	kind: string;
	at: number;
	until: number;
	buildings: number;
	without: { electricity: number; water: number };
}

/** How condition limits a plant's output: full down to 600, half of it at 0. */
export const PRODUCER_CURVE: CapacityCurve = { wornThreshold: 600, minCapacity: 0.5 };

/**
 * The share of its rated output a plant delivers at minute `now`: none while out of service,
 * otherwise what its condition allows. A plant with no condition yet is new.
 */
export function availability(
	asset: { condition?: Condition; outage?: Outage },
	now: number,
): number {
	if (asset.outage !== undefined && asset.outage.until > now) return 0;
	if (asset.condition === undefined) return 1;
	return capacityFactor(conditionAt(asset.condition, now), PRODUCER_CURVE);
}

/** Below this condition, in thousandths, a road's pavement has potholes: slower and hard on cars. */
export const POTHOLE_CONDITION = 700;

/** Below this condition the pavement is broken, and crews resurface it instead of patching. */
export const BROKEN_CONDITION = 350;

/** How potholes slow traffic: full speed down to the pothole condition, half of it at 0. */
const PAVEMENT_SPEED: CapacityCurve = { wornThreshold: POTHOLE_CONDITION, minCapacity: 0.5 };

/** How potholes cut a lane's throughput: full down to the pothole condition, 70% of it at 0. */
const PAVEMENT_CAPACITY: CapacityCurve = { wornThreshold: POTHOLE_CONDITION, minCapacity: 0.7 };

/** Extra car repairs a vehicle-km costs on pavement at condition 0, in currency units. */
const POTHOLE_COST_AT_ZERO = 0.2;

/** How a road's pavement reads on the map: smooth, potholed, or broken up. */
export type PavementState = "smooth" | "potholed" | "broken";

/** What a segment's potholes cost the people who drive it. */
export interface Potholes {
	state: PavementState;
	/** Share of its free-flow speed the segment has lost, 0 to 1. */
	speedLoss: number;
	/** Share of its capacity the segment has lost, 0 to 1. */
	capacityLoss: number;
	/** Extra car repairs per vehicle-km, in currency units. */
	costPerKm: number;
}

/** The pavement's state, speed and capacity losses, and car damage at `condition` thousandths. */
export function potholesAt(condition: number): Potholes {
	return {
		state: pavementState(condition),
		speedLoss: 1 - capacityFactor(condition, PAVEMENT_SPEED),
		capacityLoss: 1 - capacityFactor(condition, PAVEMENT_CAPACITY),
		costPerKm: potholeCostPerKm(condition),
	};
}

/** How pavement at `condition` thousandths reads on the map. */
export function pavementState(condition: number): PavementState {
	if (condition >= POTHOLE_CONDITION) return "smooth";
	return condition >= BROKEN_CONDITION ? "potholed" : "broken";
}

/** Extra car repairs a vehicle-km on pavement at `condition` costs, in currency units. */
export function potholeCostPerKm(condition: number): number {
	if (condition >= POTHOLE_CONDITION) return 0;
	return POTHOLE_COST_AT_ZERO * (1 - Math.max(0, condition) / POTHOLE_CONDITION);
}

/** Hours a month a health building's generator may cover a power shortfall. */
export const BACKUP_HOURS = 72;

/**
 * Hours of backup power a building has left this month: the full allowance in a month its
 * generator has not run, none once it has run them all, when the building goes dark.
 */
export function backupHoursLeft(
	building: { backup?: { month: number; hours: number } },
	now: number,
): number {
	let month = Math.floor(now / MONTH);
	let used = building.backup?.month === month ? building.backup.hours : 0;
	return Math.max(0, BACKUP_HOURS - used);
}
