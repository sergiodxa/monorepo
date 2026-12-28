/**
 * Conversion: a unit that talks to an enemy for a while and brings it to its own side.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { Entity } from "../types";
import type { World } from "../world";

import { Extension } from "../extension";
import { toTicks, toUnits } from "../math";

import { gapBetween } from "./attack";
import { face, goTo, MOVE } from "./move";
import { sees } from "./sight";

export const CONVERT = new Extension({
	id: "convert",
	schema: s.object(
		{
			range: s.number(),
			/** Seconds it takes. */
			time: s.number(),
			/** Seconds it rests afterwards. */
			rest: s.number(),
			/** The tags that never listen. */
			except: s.defaulted(s.array(s.string()), (): string[] => []),
		},
		{ unknownKeys: "error" },
	),
	compile: ({ except, range, rest, time }) => ({
		except,
		range: toUnits(range),
		rest: toTicks(rest),
		time: toTicks(time),
	}),
	state: (): { target: number; talked: number; rest: number } => ({
		target: 0,
		talked: 0,
		rest: 0,
	}),
	systems: [
		{
			phase: "upkeep",
			run(world) {
				for (let entity of world.entities.values()) {
					let state = CONVERT.stateOf(entity);
					if (state !== undefined && state.rest > 0) state.rest -= 1;
				}
			},
		},
	],
	orders: {
		convert(world, entity, order) {
			let target = world.entities.get(order.target);
			let state = CONVERT.stateOf(entity)!;
			if (target === undefined || !canConvert(world, entity, target)) {
				state.talked = 0;
				return world.finish(entity);
			}
			let { range, rest, time } = CONVERT.configOf(world, entity)!;
			if (gapBetween(world, entity, target) > range) {
				goTo(world, entity, { x: target.x, y: target.y, reach: 0 });
				return;
			}
			let move = MOVE.stateOf(entity);
			if (move !== undefined) move.stance = "anchor";
			face(entity, target.x, target.y);
			if (state.rest > 0) return;
			if (state.target !== target.id) Object.assign(state, { target: target.id, talked: 0 });
			state.talked += 1;
			if (state.talked < time) return;
			Object.assign(state, { target: 0, talked: 0, rest });
			target.owner = entity.owner;
			world.assign(target, { kind: "move", target: 0, x: target.x, y: target.y });
			world.noteAt("converted", target);
			world.finish(entity);
		},
	},
	intend(world, entity, { target }) {
		if (target === null || !canConvert(world, entity, target)) return null;
		return { kind: "convert", target: target.id };
	},
	idle(world, entity) {
		if ((world.tick + entity.id) % 10 !== 0 || CONVERT.stateOf(entity)!.rest > 0) return;
		let { range } = CONVERT.configOf(world, entity)!;
		let found = world
			.near(entity.x, entity.y, range)
			.find((other) => canConvert(world, entity, other));
		if (found === undefined) return;
		world.assign(entity, { kind: "convert", target: found.id, x: found.x, y: found.y });
	},
});

/** Whether somebody can be talked to: an enemy in sight that moves and listens. */
function canConvert(world: World, entity: Entity, target: Entity): boolean {
	if (!world.areEnemies(entity.owner, target.owner) || !sees(world, entity.owner, target))
		return false;
	let { except } = CONVERT.configOf(world, entity)!;
	let { tags } = world.typeOf(target);
	return MOVE.stateOf(target) !== undefined && !except.some((tag) => tags.has(tag));
}
