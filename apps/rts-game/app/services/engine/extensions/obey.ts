/**
 * Has every entity do what it was told: each tick it follows its order, through the extension that
 * knows that kind, or does what its capabilities do by themselves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Entity, Order } from "../types";
import type { World } from "../world";

import { Extension } from "../extension";

import { release } from "./move";

type Follow = (world: World, entity: Entity, order: Order) => void;

/** The kinds of order of each match, gathered once. */
const KINDS = new WeakMap<World, Map<string, Follow>>();

export const OBEY = new Extension({
	id: "obey",
	systems: [{ phase: "act", run: obey }],
});

/** Every kind of order the extensions of a match bring. */
function kindsOf(world: World): Map<string, Follow> {
	let known = KINDS.get(world);
	if (known !== undefined) return known;
	let kinds = new Map(world.extensions.flatMap(({ rules }) => Object.entries(rules.orders ?? {})));
	KINDS.set(world, kinds);
	return kinds;
}

/** One tick of everybody's orders. */
function obey(world: World): void {
	let kinds = kindsOf(world);
	world.index();
	for (let entity of world.entities.values()) {
		if (entity.owner === 0) continue;
		release(entity);
		if (!world.works(entity)) continue;
		if (entity.order === null && entity.queue.length > 0) world.finish(entity);
		if (entity.order !== null) {
			let follow = kinds.get(entity.order.kind);
			if (follow === undefined) world.finish(entity);
			else follow(world, entity, entity.order);
			continue;
		}
		for (let { id, rules } of world.extensions) {
			if (id in entity.parts && entity.order === null) rules.idle?.(world, entity);
		}
	}
}
