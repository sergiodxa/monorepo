/**
 * Healing: a unit that takes the wounds off the living around it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { Entity } from "../types";
import type { World } from "../world";

import { Extension } from "../extension";
import { ONE, TICKS, toUnits } from "../math";

import { gapBetween } from "./attack";
import { HEALTH, mend } from "./health";
import { face, goTo, hasGivenUp, MOVE } from "./move";

export const HEAL = new Extension({
	id: "heal",
	schema: s.object(
		{
			/** Points of life each second. */
			rate: s.number(),
			range: s.number(),
			/** The tag of what it can heal. */
			on: s.string(),
		},
		{ unknownKeys: "error" },
	),
	compile: ({ on, range, rate }) => ({
		on,
		range: toUnits(range),
		every: Math.max(1, Math.round(TICKS / rate)),
	}),
	state: (): { isHealing: boolean } => ({ isHealing: false }),
	orders: {
		heal(world, entity, order) {
			let state = HEAL.stateOf(entity)!;
			state.isHealing = false;
			let target = world.entities.get(order.target);
			let isDone = target === undefined || !canHeal(world, entity, target);
			if (isDone || hasGivenUp(entity, entity)) return world.finish(entity);
			let { every, range } = HEAL.configOf(world, entity)!;
			if (gapBetween(world, entity, target!) > range) {
				goTo(world, entity, { x: target!.x, y: target!.y, reach: 0 });
				return;
			}
			state.isHealing = true;
			let move = MOVE.stateOf(entity);
			if (move !== undefined) move.stance = "anchor";
			face(entity, target!.x, target!.y);
			if (world.tick % every === 0) mend(target!, 1);
		},
	},
	intend(world, entity, { target }) {
		if (target === null || !canHeal(world, entity, target)) return null;
		return { kind: "heal", target: target.id };
	},
	idle(world, entity) {
		HEAL.stateOf(entity)!.isHealing = false;
		if ((world.tick + entity.id) % 10 !== 0) return;
		let hurt = world
			.near(entity.x, entity.y, 7 * ONE)
			.find((other) => canHeal(world, entity, other));
		if (hurt === undefined) return;
		world.assign(entity, { kind: "heal", target: hurt.id, x: hurt.x, y: hurt.y });
	},
});

/** Whether an entity can heal another: its own side's, wounded and of the kind it heals. */
function canHeal(world: World, entity: Entity, target: Entity): boolean {
	if (target === entity || target.owner !== entity.owner) return false;
	if (!world.typeOf(target).tags.has(HEAL.configOf(world, entity)!.on)) return false;
	return (HEALTH.stateOf(target)?.wounds ?? 0) > 0;
}
