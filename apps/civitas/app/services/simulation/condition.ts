/**
 * The condition owner: the one place a building's or road segment's condition is written, by
 * the reliability system's wear and repairs and by hazards' damage alike, so every change goes
 * through one set of rules and the page hears of each one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Condition } from "./reliability";
import type { Owner } from "./system";
import type { World } from "./world";

import { FULL_CONDITION, rebase } from "./reliability";

/** What wrecked an asset's condition, kept with the condition for repairs to report. */
export type DamageCause = "flood" | "surge";

/** The building or road segment a request is about. */
export type ConditionAsset =
	| { type: "building"; id: string }
	| { type: "road-segment"; id: string };

/** What the condition owner is asked to do. */
export type ConditionRequest =
	/** Takes `amount` thousandths of `FULL_CONDITION` off, never below 0, recording the cause. */
	| { kind: "damage"; asset: ConditionAsset; amount: number; cause: DamageCause }
	/**
	 * Wears the asset at `rate` thousandths a day from now: a new asset starts full, and a rate
	 * within a millionth of the current one changes nothing, so steady assets send no change.
	 */
	| { kind: "wear"; asset: ConditionAsset; rate: number }
	/** Sets today's condition to `value` thousandths, keeping its rate, as a repair leaves it. */
	| { kind: "restore"; asset: ConditionAsset; value: number };

/** The asset's condition after the request, or null when the asset no longer exists. */
export interface ConditionAnswer {
	value: number | null;
}

/** A change in rate smaller than this keeps the stored condition. */
const RATE_TOLERANCE = 1e-6;

/** Writes assets' condition. */
export const condition: Owner<ConditionRequest, ConditionAnswer> = {
	name: "condition",
	owns: ["buildings.*.condition", "roads.segments.*.condition"],
	resolve(world, request) {
		let asset = assetOf(world, request.asset);
		if (asset === null) return { value: null };
		let next = nextCondition(world, asset.condition, request);
		if (next === asset.condition) return { value: next.value };
		asset.condition = next;
		touch(world, request.asset, asset);
		return { value: next.value };
	},
};

/** The record a request names, or null when it is gone. */
function assetOf(world: World, asset: ConditionAsset): { condition?: Condition } | null {
	if (asset.type === "building") return world.data.buildings[asset.id] ?? null;
	return world.data.roads.segments[asset.id] ?? null;
}

/** Sends the asset's new state to the page. */
function touch(world: World, asset: ConditionAsset, record: { condition?: Condition }) {
	if (asset.type === "building") {
		let building = world.data.buildings[asset.id];
		if (building !== undefined) world.touchBuilding(building);
		return;
	}
	let segment = world.data.roads.segments[asset.id];
	if (segment !== undefined && segment === record) world.touchRoadSegment(segment);
}

/** The condition a request leaves, or `current` itself when it changes nothing. */
function nextCondition(
	world: World,
	current: Condition | undefined,
	request: ConditionRequest,
): Condition {
	let now = world.data.time;
	if (request.kind === "wear") {
		if (current === undefined) return { value: FULL_CONDITION, at: now, rate: request.rate };
		if (Math.abs(current.rate - request.rate) < RATE_TOLERANCE) return current;
		return rebase(current, now, request.rate);
	}
	let base =
		current === undefined
			? { value: FULL_CONDITION, at: now, rate: 0 }
			: rebase(current, now, current.rate);
	if (request.kind === "restore") return { ...base, value: Math.round(request.value) };
	return {
		...base,
		value: Math.max(0, base.value - Math.max(0, Math.round(request.amount))),
		damage: { cause: request.cause, at: now },
	};
}
