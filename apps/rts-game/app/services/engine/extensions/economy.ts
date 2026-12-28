/**
 * The economy: deposits that hold a resource, workers that carry it, and the buildings that store it.
 * Which resources exist, and who can gather them, is up to the pack.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { Entity, Order } from "../types";
import type { World } from "../world";

import { Extension } from "../extension";
import { ONE, TICKS, tileOf } from "../math";

import { face, gapTo, goTo, MOVE, walkerOf } from "./move";
import { viewAt } from "./sight";
import { isStanding, solidAreaOf, tilesUnder } from "./structure";

/** The parts a unit of a resource is worked in, so slow rates stay whole numbers. */
const PARTS = 100_000;

/** How close a worker has to be to work, or to leave what it carries. */
const REACH = (ONE * 3) / 4;

/** How far a worker looks for more once its deposit is empty, in tiles. */
const MORE = 9;

export const DEPOSIT = new Extension({
	id: "deposit",
	schema: s.object(
		{
			resource: s.string(),
			/** How much it holds; it never ends when missing. */
			amount: s.optional(s.number()),
			/** How many can work it at once. */
			workers: s.defaulted(s.number(), 6),
		},
		{ unknownKeys: "error" },
	),
	resources: ({ resource }) => [resource],
	state: ({ amount }): { left: number | null } => ({ left: amount ?? null }),
});

export const STORE = new Extension({
	id: "store",
	/** The resources it takes. */
	schema: s.array(s.string()),
	resources: (ids) => ids,
});

/** What a worker carries and how far along the next unit is. */
export interface GatherState {
	resource: string;
	load: number;
	progress: number;
	isWorking: boolean;
}

export const GATHER = new Extension({
	id: "gather",
	schema: s.object(
		{
			/** Units each second, for each resource it can gather. */
			rates: s.record(s.string(), s.number()),
			carry: s.number(),
		},
		{ unknownKeys: "error" },
	),
	resources: ({ rates }) => Object.keys(rates),
	compile: ({ carry, rates }) => ({
		carry: Math.round(carry),
		rates: Object.fromEntries(
			Object.entries(rates).map(([id, rate]) => [id, Math.round((rate * PARTS) / TICKS)]),
		),
	}),
	state: (): GatherState => ({ resource: "", load: 0, progress: 0, isWorking: false }),

	orders: {
		gather(world, entity, order) {
			let state = GATHER.stateOf(entity)!;
			let config = GATHER.configOf(world, entity)!;
			state.isWorking = false;
			let deposit = world.entities.get(order.target);
			if (state.load >= config.carry) return void carryHome(world, entity, state);
			if (deposit === undefined || !canGather(world, entity, deposit)) {
				if (state.load > 0 && !carryHome(world, entity, state)) return;
				return seekMore(world, entity, order, state);
			}
			let { resource } = DEPOSIT.configOf(world, deposit)!;
			if (state.resource !== resource) Object.assign(state, { resource, load: 0, progress: 0 });
			order.x = deposit.x;
			order.y = deposit.y;
			let move = MOVE.stateOf(entity);
			if (move !== undefined) move.stance = "ghost";
			if (!goTo(world, entity, { ...solidAreaOf(world, deposit), reach: REACH })) {
				if ((move?.stuck ?? 0) >= 4) seekMore(world, entity, order, state, deposit.id);
				return;
			}
			if (isCrowded(world, entity, deposit)) {
				return seekMore(world, entity, order, state, deposit.id);
			}
			work(world, entity, deposit, state);
		},
		deliver(world, entity) {
			if (carryHome(world, entity, GATHER.stateOf(entity)!)) world.finish(entity);
		},
	},

	intend(world, entity, { target }) {
		if (target === null) return null;
		if (canGather(world, entity, target)) return { kind: "gather", target: target.id };
		let state = GATHER.stateOf(entity)!;
		let takes = STORE.configOf(world, target)?.includes(state.resource) ?? false;
		if (!takes || state.load === 0 || target.owner !== entity.owner) return null;
		return { kind: "deliver", target: target.id };
	},
});

/** Whether an entity can take from a deposit: its own or nature's, not empty, and within its trade. */
export function canGather(world: World, entity: Entity, deposit: Entity): boolean {
	let config = DEPOSIT.configOf(world, deposit);
	let rates = GATHER.configOf(world, entity)?.rates;
	if (config === undefined || rates === undefined || !isStanding(deposit)) return false;
	if (deposit.owner !== 0 && deposit.owner !== entity.owner) return false;
	return (rates[config.resource] ?? 0) > 0 && DEPOSIT.stateOf(deposit)!.left !== 0;
}

/** Whether as many as fit are already working a deposit. */
function isCrowded(world: World, entity: Entity, deposit: Entity): boolean {
	let { workers } = DEPOSIT.configOf(world, deposit)!;
	let others = world.near(deposit.x, deposit.y, 3 * ONE).filter((other) => {
		let isSame = other.order?.kind === "gather" && other.order.target === deposit.id;
		return isSame && other.id < entity.id && GATHER.stateOf(other) !== undefined;
	});
	return others.length >= workers;
}

/** One tick of work. */
function work(world: World, entity: Entity, deposit: Entity, state: GatherState): void {
	let { rates } = GATHER.configOf(world, entity)!;
	let source = DEPOSIT.stateOf(deposit)!;
	state.isWorking = true;
	face(entity, deposit.x, deposit.y);
	state.progress += rates[state.resource]!;
	if (state.progress < PARTS) return;
	state.progress -= PARTS;
	state.load += 1;
	if (source.left === null) return;
	source.left -= 1;
	if (source.left === 0) world.remove(deposit);
}

/** Takes a load to the nearest store. True once there is nothing to carry. */
function carryHome(world: World, entity: Entity, state: GatherState): boolean {
	if (state.load === 0) return true;
	let store = nearestStore(world, entity, state.resource, entity.owner, entity);
	if (store === null) return false;
	let move = MOVE.stateOf(entity);
	if (move !== undefined) move.stance = "ghost";
	if (!goTo(world, entity, { ...solidAreaOf(world, store), reach: REACH })) return false;
	world.pay(world.players[entity.owner]!, { [state.resource]: state.load }, 1);
	state.load = 0;
	return true;
}

/** The nearest building of a side that takes a resource, among those a worker can get to if one is given. */
export function nearestStore(
	world: World,
	from: { x: number; y: number },
	resource: string,
	owner: number,
	worker: Entity | null = null,
): Entity | null {
	let walker = worker === null ? null : walkerOf(world, worker);
	let region = walker === null ? 0 : world.grid.regionAt(walker, tileOf(from.x), tileOf(from.y));
	let best: Entity | null = null;
	let closest = Infinity;
	for (let other of world.entities.values()) {
		if (other.owner !== owner || !isStanding(other)) continue;
		if (!STORE.configOf(world, other)?.includes(resource)) continue;
		let gap = gapTo(from, other);
		if (gap >= closest) continue;
		if (walker !== null && !world.grid.touches(walker, region, tilesUnder(world, other))) continue;
		closest = gap;
		best = other;
	}
	return best;
}

/** Goes on with the nearest deposit of the same resource, or ends the order when there is none. */
function seekMore(
	world: World,
	entity: Entity,
	order: Order,
	state: GatherState,
	except = 0,
): void {
	let more = nearestDeposit(world, entity, state.resource, { from: order, except });
	if (more === null) return world.finish(entity);
	order.target = more.id;
}

/** The nearest deposit of a resource a worker can get to and still has room. */
export function nearestDeposit(
	world: World,
	worker: Entity,
	resource: string,
	{
		except = 0,
		from,
		tiles = MORE,
	}: { from: { x: number; y: number }; except?: number; tiles?: number },
): Entity | null {
	let walker = walkerOf(world, worker);
	let region = world.grid.regionAt(walker, tileOf(worker.x), tileOf(worker.y));
	let found = world.near(from.x, from.y, tiles * ONE).filter((other) => {
		if (other.id === except || DEPOSIT.configOf(world, other)?.resource !== resource) return false;
		return canGather(world, worker, other) && viewAt(world, worker.owner, other.x, other.y) > 0;
	});
	let near = found
		.map((other) => ({ other, gap: gapTo(from, other) }))
		.toSorted((one, two) => one.gap - two.gap || one.other.id - two.other.id);
	for (let { other } of near) {
		if (!world.grid.touches(walker, region, tilesUnder(world, other))) continue;
		if (countWorkers(world, other) < DEPOSIT.configOf(world, other)!.workers) return other;
	}
	return null;
}

/** How many have a deposit as their target, wherever they are. */
export function countWorkers(world: World, deposit: Entity): number {
	let count = 0;
	for (let { order } of world.entities.values()) {
		if (order?.kind === "gather" && order.target === deposit.id) count += 1;
	}
	return count;
}
