/**
 * Trade: a cart or a ship goes to a post of any side and brings home what the trip is worth, which grows
 * with the square of the distance, so a far partner pays for its risk.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { Entity } from "../types";
import type { World } from "../world";

import { Extension } from "../extension";
import { ONE, tileOf } from "../math";

import { gapTo, goTo, hasGivenUp, MOVE, walkerOf } from "./move";
import { isStanding, solidAreaOf, tilesUnder } from "./structure";

/** How close to a post it has to be. */
const REACH = ONE;

/** The tiles of a trip that brings exactly what the pack says. */
const USUAL = 10;

export const TRADE = new Extension({
	id: "trade",
	schema: s.object(
		{
			/** The resource it brings. */
			gives: s.string(),
			/** The buildings it trades between. */
			posts: s.array(s.string()),
			/** What a trip to a post ten tiles away brings; twice as far brings four times as much. */
			worth: s.number(),
		},
		{ unknownKeys: "error" },
	),
	names: ({ posts }) => posts,
	resources: ({ gives }) => [gives],
	state: (): { load: number } => ({ load: 0 }),
	orders: {
		trade(world, entity, order) {
			let state = TRADE.stateOf(entity)!;
			let partner = world.entities.get(order.target);
			let isOver = partner === undefined || !isPost(world, entity, partner);
			if (isOver && state.load === 0) return world.finish(entity);
			let home = homeOf(world, entity, order.target);
			if (home === null) return world.finish(entity);
			let move = MOVE.stateOf(entity);
			if (move !== undefined) move.stance = "ghost";
			let goal = state.load > 0 ? home : partner!;
			if (!goTo(world, entity, { ...solidAreaOf(world, goal), reach: REACH })) {
				if (hasGivenUp(entity, goal)) world.finish(entity);
				return;
			}
			if (state.load === 0) state.load = worthOf(world, entity, home, goal);
			else {
				let { gives } = TRADE.configOf(world, entity)!;
				world.pay(world.players[entity.owner]!, { [gives]: state.load }, 1);
				state.load = 0;
			}
		},
	},
	intend(world, entity, { target }) {
		if (target === null || !isPost(world, entity, target)) return null;
		return homeOf(world, entity, target.id) === null ? null : { kind: "trade", target: target.id };
	},
});

/** Whether something is a finished building this one trades with. */
function isPost(world: World, entity: Entity, target: Entity): boolean {
	return TRADE.configOf(world, entity)!.posts.includes(target.type) && isStanding(target);
}

/** The nearest post of its side it can get to, other than the one it trades with. */
function homeOf(world: World, entity: Entity, partner: number): Entity | null {
	let walker = walkerOf(world, entity);
	let region = world.grid.regionAt(walker, tileOf(entity.x), tileOf(entity.y));
	let best: Entity | null = null;
	let closest = Infinity;
	for (let other of world.entities.values()) {
		if (other.owner !== entity.owner || other.id === partner) continue;
		if (!isPost(world, entity, other)) continue;
		if (!world.grid.touches(walker, region, tilesUnder(world, other))) continue;
		let gap = gapTo(entity, other);
		if (gap >= closest) continue;
		closest = gap;
		best = other;
	}
	return best;
}

/** What a trip between two posts brings, at least one. */
function worthOf(world: World, entity: Entity, home: Entity, partner: Entity): number {
	let { worth } = TRADE.configOf(world, entity)!;
	let square = (home.x - partner.x) ** 2 + (home.y - partner.y) ** 2;
	return Math.max(1, Math.round((worth * square) / (USUAL * ONE) ** 2));
}
