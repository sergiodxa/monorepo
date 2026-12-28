/**
 * Making units and researching technologies: both wait their turn in the same building, are paid when
 * ordered and given back when cancelled.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { Entity, Order } from "../types";
import type { World } from "../world";

import { command, Extension } from "../extension";
import { ringOf } from "../grid";
import { middleOf, tileOf, toTicks } from "../math";

import { availabilityOf } from "./availability";
import { POPULATION, populationOf } from "./population";
import { footprintOf, isStanding } from "./structure";

/** The most a building keeps waiting. */
const LONGEST = 10;

/** What a building is making and where it sends it. */
export interface ProduceState {
	/** The first one is being made. `left` is in ticks. */
	queue: Array<{ id: string; left: number; total: number }>;
	rally: { x: number; y: number; target: number } | null;
	/** Whether the first one is done but the side has no room for it. */
	isFull: boolean;
}

export const PRODUCE = new Extension({
	id: "produce",
	/** The units and technologies it can make. */
	schema: s.array(s.string()),
	names: (ids) => ids,
	state: (): ProduceState => ({ queue: [], rally: null, isFull: false }),
	systems: [{ phase: "upkeep", run: advance }],
	commands: {
		produce: command({
			schema: s.object({ kind: s.literal("produce"), building: s.number(), id: s.string() }),
			run(world, player, { building, id }) {
				let entity = ownProducer(world, player, building);
				if (entity === null || !PRODUCE.configOf(world, entity)!.includes(id)) return;
				order(world, player, entity, id);
			},
		}),
		cancel: command({
			schema: s.object({ kind: s.literal("cancel"), building: s.number(), index: s.number() }),
			run(world, player, { building, index }) {
				let entity = ownProducer(world, player, building);
				let [removed] = entity === null ? [] : PRODUCE.stateOf(entity)!.queue.splice(index, 1);
				if (removed !== undefined)
					world.pay(world.players[player]!, costOf(world, player, removed.id), 1);
			},
		}),
		rally: command({
			schema: s.object({
				kind: s.literal("rally"),
				building: s.number(),
				x: s.number(),
				y: s.number(),
				target: s.defaulted(s.number(), 0),
			}),
			run(world, player, { building, target, x, y }) {
				let entity = ownProducer(world, player, building);
				if (entity !== null) PRODUCE.stateOf(entity)!.rally = { x, y, target };
			},
		}),
	},
});

/** A finished building of a side that makes things. */
function ownProducer(world: World, player: number, id: number): Entity | null {
	let entity = world.entities.get(id);
	if (entity === undefined || entity.owner !== player || !isStanding(entity)) return null;
	return PRODUCE.stateOf(entity) === undefined ? null : entity;
}

/** The cost of a unit or a technology for a side. */
export function costOf(world: World, player: number, id: string) {
	return world.players[player]!.types.get(id)?.cost ?? world.pack.data.technologies[id]!.cost;
}

/** Whether a technology is known or on its way. */
export function isTaken(world: World, player: number, technology: string): boolean {
	if (world.players[player]!.technologies.includes(technology)) return true;
	for (let entity of world.entities.values()) {
		if (entity.owner !== player) continue;
		if (PRODUCE.stateOf(entity)?.queue.some(({ id }) => id === technology)) return true;
	}
	return false;
}

/** Pays for something and puts it at the end of a building's queue. */
function order(world: World, player: number, entity: Entity, id: string): void {
	let side = world.players[player]!;
	let { queue } = PRODUCE.stateOf(entity)!;
	let technology = world.pack.data.technologies[id];
	let asked = availabilityOf(world, player, id);
	if (asked.state === "never") return;
	if (asked.state === "needs") return world.refuse(player, "needs", asked.what);
	if (technology !== undefined && isTaken(world, player, id)) return;
	if (queue.length >= LONGEST) return world.refuse(player, "queue");
	let cost = costOf(world, player, id);
	let missing = world.lacking(side, cost);
	if (missing !== null) return world.refuse(player, "lacks", missing);
	world.pay(side, cost);
	let total = technology === undefined ? side.types.get(id)!.time : toTicks(technology.time);
	queue.push({ id, left: total, total });
}

/** Advances what every building is making. */
function advance(world: World): void {
	for (let entity of world.entities.values()) {
		let state = PRODUCE.stateOf(entity);
		let first = state?.queue[0];
		if (state === undefined || first === undefined || !world.works(entity)) continue;
		if (first.left > 0) first.left -= 1;
		if (first.left > 0) continue;
		if (first.id in world.pack.data.technologies) learn(world, entity, first.id);
		else {
			state.isFull = !hasRoom(world, entity.owner, first.id);
			if (state.isFull) continue;
			release(world, entity, world.currentOf(entity.owner, first.id), state);
		}
		state.queue.shift();
	}
}

/** Whether a side has room for one more of a type. */
function hasRoom(world: World, player: number, type: string): boolean {
	let config = world.players[player]!.types.get(type)!.capabilities[POPULATION.id];
	let { uses } = (config as { uses: number } | undefined) ?? { uses: 0 };
	let { room, used } = populationOf(world, player);
	return used + uses <= room;
}

/** Adds a technology to a side. */
function learn(world: World, entity: Entity, id: string): void {
	let player = world.players[entity.owner]!;
	player.technologies.push(id);
	world.refreshTypes(player);
	for (let unit of world.entities.values()) {
		if (unit.owner === player.id) world.retype(unit, world.currentOf(player.id, unit.type));
	}
	let { owner, x, y } = entity;
	world.note({ kind: "researched", player: owner, x, y, subject: id });
}

/** Puts a new unit beside its building, on the side of the rally point, and sends it there. */
function release(world: World, entity: Entity, type: string, { rally }: ProduceState): void {
	let door = doorOf(world, entity, type, rally ?? { x: entity.x, y: entity.y + 1 });
	let unit = world.create(type, entity.owner, door.x, door.y);
	if (rally === null) return;
	let target = world.entities.get(rally.target) ?? null;
	world.assign(unit, orderFor(world, unit, { x: rally.x, y: rally.y, target }));
}

/** The open tile around a building nearest to where its units go. */
function doorOf(world: World, entity: Entity, type: string, to: { x: number; y: number }) {
	let { height, left, top, width } = footprintOf(world, entity)!;
	let capabilities = world.players[entity.owner]!.types.get(type)!.capabilities;
	let { layer } = (capabilities["move"] as { layer: string } | undefined) ?? { layer: "ground" };
	let walker = { layer, side: entity.owner };
	let middle = { x: left + Math.floor(width / 2), y: top + Math.floor(height / 2) };
	let best = { x: entity.x, y: entity.y };
	let closest = Infinity;
	for (let [x, y] of ringOf(middle.x, middle.y, Math.floor(Math.max(width, height) / 2) + 1)) {
		if (!world.grid.isOpen(walker, x, y) || !world.grid.has(x, y)) continue;
		let gap = (middleOf(x) - to.x) ** 2 + (middleOf(y) - to.y) ** 2;
		if (gap >= closest) continue;
		closest = gap;
		best = { x: middleOf(x), y: middleOf(y) };
	}
	if (closest < Infinity) return best;
	let open = world.grid.nearest(walker, tileOf(entity.x), tileOf(entity.y));
	return open === null ? best : { x: middleOf(open.x), y: middleOf(open.y) };
}

/**
 * What a unit does about a place or what is there: the first of its own extensions with an answer, then
 * the first of what is there, or walking.
 */
export function orderFor(
	world: World,
	unit: Entity,
	aim: { x: number; y: number; target: Entity | null },
): Order {
	for (let { id, rules } of world.extensions) {
		if (!(id in unit.parts)) continue;
		let intent = rules.intend?.(world, unit, aim) ?? null;
		if (intent !== null) return { ...intent, x: aim.x, y: aim.y };
	}
	let host = aim.target;
	if (host !== null && host !== unit) {
		for (let { id, rules } of world.extensions) {
			let intent = id in host.parts ? (rules.receive?.(world, host, unit) ?? null) : null;
			if (intent !== null) return { ...intent, x: aim.x, y: aim.y };
		}
	}
	return { kind: "move", target: 0, x: aim.x, y: aim.y };
}
