/**
 * Carrying units: a ship or a tower takes some aboard, and leaves them on the open ground closest to where
 * the player points. Who is aboard is off the map, so nothing reaches it until its carrier falls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { Entity, Order } from "../types";
import type { World } from "../world";

import { command, Extension } from "../extension";
import { ringOf } from "../grid";
import { lengthOf, middleOf, ONE, tileOf, toUnits } from "../math";

import { gapTo, goTo, hasGivenUp, layerOf, MOVE, reachable, release, walkerOf } from "./move";

/** How many get off on the same tile before the next one is used. */
const ON_A_TILE = 2;

/** Who is aboard, in the order they came. */
export interface CarryState {
	held: Entity[];
}

export const CARRY = new Extension({
	id: "carry",
	schema: s.object(
		{
			/** How many fit. */
			room: s.number(),
			/** The tags of those who may come aboard; one is enough. */
			takes: s.array(s.string()),
			/** How far from it they get on and off, in tiles. */
			reach: s.defaulted(s.number(), 2.5),
		},
		{ unknownKeys: "error" },
	),
	compile: ({ reach, room, takes }) => ({ room, takes, reach: toUnits(reach) }),
	state: (): CarryState => ({ held: [] }),

	receive(world, host, unit) {
		return canBoard(world, host, unit) ? { kind: "board", target: host.id } : null;
	},

	orders: {
		board(world, unit, order) {
			let host = world.entities.get(order.target);
			if (host === undefined || !canBoard(world, host, unit)) return world.finish(unit);
			if (gapTo(unit, { x: host.x, y: host.y }) <= CARRY.configOf(world, host)!.reach) {
				return takeIn(world, host, unit);
			}
			let isThere = goTo(world, unit, { ...reachable(world, unit, host), reach: ONE / 4 });
			let isWaiting = isThere && !comeFor(world, host, unit);
			if (isWaiting || hasGivenUp(unit, order)) world.finish(unit);
		},
		land(world, host, order) {
			let isThere = goTo(world, host, { ...reachable(world, host, order), reach: ONE / 4 });
			if (!isThere && !hasGivenUp(host, order)) return;
			if (!letOff(world, host, order)) world.refuse(host.owner, "shore");
			world.finish(host);
		},
	},

	commands: {
		unload: command({
			schema: s.object({
				kind: s.literal("unload"),
				units: s.array(s.number()),
				x: s.number(),
				y: s.number(),
				isQueued: s.defaulted(s.boolean(), false),
			}),
			run(world, player, { isQueued, units, x, y }) {
				for (let id of units) {
					let host = world.entities.get(id);
					if (host === undefined || host.owner !== player) continue;
					if ((CARRY.stateOf(host)?.held.length ?? 0) === 0) continue;
					world.assign(host, { kind: "land", target: 0, x, y }, isQueued);
				}
			},
		}),
	},

	hooks: {
		/** Who is aboard falls with its carrier. */
		removed(world, host) {
			let state = CARRY.stateOf(host);
			if (state === undefined) return;
			for (let unit of state.held.splice(0)) {
				Object.assign(unit, { x: host.x, y: host.y });
				world.entities.set(unit.id, unit);
				world.noteAt("died", unit, "0");
				world.remove(unit);
			}
		},
	},
});

/** Whether somebody may get on: of the same side, of a kind it takes, and with room left. */
function canBoard(world: World, host: Entity, unit: Entity): boolean {
	let config = CARRY.configOf(world, host);
	if (config === undefined || host.owner !== unit.owner || CARRY.stateOf(unit) !== undefined) {
		return false;
	}
	if (MOVE.stateOf(unit) === undefined || CARRY.stateOf(host)!.held.length >= config.room) {
		return false;
	}
	let { tags } = world.typeOf(unit);
	return config.takes.some((tag) => tags.has(tag));
}

/** Has a carrier with nothing to do come close to who waits for it. False when it can come no closer. */
function comeFor(world: World, host: Entity, unit: Entity): boolean {
	if (MOVE.stateOf(host) === undefined || layerOf(world, host) === layerOf(world, unit))
		return true;
	if (host.order !== null) return true;
	let place = reachable(world, host, unit);
	if (gapTo(host, place) < ONE / 2) return false;
	world.assign(host, { kind: "move", target: 0, ...place });
	return true;
}

/** Takes a unit off the map and aboard. */
function takeIn(world: World, host: Entity, unit: Entity): void {
	release(unit);
	unit.order = null;
	unit.queue = [];
	world.entities.delete(unit.id);
	CARRY.stateOf(host)!.held.push(unit);
}

/** Leaves on the ground everybody who fits there, the closest to where they were sent. */
function letOff(world: World, host: Entity, to: Pick<Order, "x" | "y">): boolean {
	let state = CARRY.stateOf(host)!;
	let staying: Entity[] = [];
	let taken = new Map<number, number>();
	for (let unit of state.held) {
		let spot = spotsAround(world, host, unit)
			.toSorted((one, other) => far(one, to) - far(other, to))
			.find(({ tile }) => (taken.get(tile) ?? 0) < ON_A_TILE);
		if (spot === undefined) {
			staying.push(unit);
			continue;
		}
		taken.set(spot.tile, (taken.get(spot.tile) ?? 0) + 1);
		Object.assign(unit, { x: spot.x, y: spot.y });
		world.entities.set(unit.id, unit);
		world.retype(unit, world.currentOf(unit.owner, unit.type));
	}
	let isAny = staying.length < state.held.length;
	state.held = staying;
	return isAny;
}

/** The open tiles within reach of a carrier for a unit. */
function spotsAround(world: World, host: Entity, unit: Entity) {
	let { grid } = world;
	let { reach } = CARRY.configOf(world, host)!;
	let walker = walkerOf(world, unit);
	let spots: Array<{ x: number; y: number; tile: number }> = [];
	for (let ring = 0; ring <= Math.ceil(reach / ONE); ring++) {
		for (let [column, row] of ringOf(tileOf(host.x), tileOf(host.y), ring)) {
			let place = { x: middleOf(column), y: middleOf(row), tile: row * grid.width + column };
			if (grid.isOpen(walker, column, row) && far(place, host) <= reach) spots.push(place);
		}
	}
	return spots;
}

/** The distance between two places. */
function far(one: { x: number; y: number }, other: { x: number; y: number }): number {
	return lengthOf(one.x - other.x, one.y - other.y);
}
