/**
 * The condition owner: damage from outside the reliability system, such as a flood or a storm
 * surge, reaches a building's or road segment's condition only through it, so wear, damage and
 * repairs all write one record and the page hears of every change.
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

/** What the condition owner is asked to do. */
export type ConditionRequest = {
	kind: "damage";
	asset: { type: "building"; id: string } | { type: "road-segment"; id: string };
	/** Thousandths of `FULL_CONDITION` taken off. */
	amount: number;
	cause: DamageCause;
};

/** The asset's condition after the request, or null when the asset no longer exists. */
export interface ConditionAnswer {
	value: number | null;
}

/** Applies damage to assets' condition. */
export const condition: Owner<ConditionRequest, ConditionAnswer> = {
	name: "condition",
	owns: ["buildings.*.condition", "roads.segments.*.condition"],
	resolve(world, request) {
		if (request.asset.type === "building") {
			let building = world.data.buildings[request.asset.id];
			if (building === undefined) return { value: null };
			building.condition = damaged(world, building.condition, request);
			world.touchBuilding(building);
			return { value: building.condition.value };
		}
		let segment = world.data.roads.segments[request.asset.id];
		if (segment === undefined) return { value: null };
		segment.condition = damaged(world, segment.condition, request);
		world.touchRoadSegment(segment);
		return { value: segment.condition.value };
	},
};

/** The condition rebased to now with `amount` taken off, never below 0, carrying its cause. */
function damaged(
	world: World,
	current: Condition | undefined,
	request: ConditionRequest,
): Condition {
	let now = world.data.time;
	let base =
		current === undefined
			? { value: FULL_CONDITION, at: now, rate: 0 }
			: rebase(current, now, current.rate);
	return {
		...base,
		value: Math.max(0, base.value - Math.max(0, Math.round(request.amount))),
		damage: { cause: request.cause, at: now },
	};
}
