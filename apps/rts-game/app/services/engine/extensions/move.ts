/**
 * Movement. An order says where an entity wants to be, and once a tick everybody who wants to be
 * somewhere takes a step there and those who overlap push each other apart.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { Walker } from "../grid";
import type { Entity } from "../types";
import type { World } from "../world";

import { Extension } from "../extension";
import { UNREACHABLE } from "../grid";
import { headingOf, lengthOf, middleOf, ONE, TICKS, tileOf, toUnits } from "../math";

/** How many tiles ahead a unit looks for a straight line. */
const LOOKAHEAD = 7;

/** Below this distance of a field, a unit of a group leaves the shared way for its own place. */
const NEAR_GROUP = 18;

/** The furthest two units push each other in a tick. */
const PUSH = ONE / 10;

/** A place, or a rectangle of tiles by its middle. */
export interface Area {
	x: number;
	y: number;
	/** Its sides in tiles; a place has none. */
	width?: number;
	height?: number;
}

/** Where an entity wants to be: a place, or beside a rectangle of tiles. */
export interface Goal extends Area {
	/** How close is enough, in units from the edge. */
	reach: number;
	groupX?: number;
	groupY?: number;
}

/** How an entity moves and how it lets others push it. */
export interface MoveState {
	heading: number;
	goal: Goal | null;
	/** A ghost crosses its own side, as workers do at a mine; an anchor is not pushed. */
	stance: "free" | "ghost" | "anchor";
	isMoving: boolean;
	/** Where it was at the last look, and for how many seconds it hardly advanced. */
	lastX: number;
	lastY: number;
	stuck: number;
}

/** The capability as each tick uses it. */
interface MoveConfig {
	speed: number;
	radius: number;
	layer: string;
}

export const MOVE = new Extension({
	id: "move",
	schema: s.object(
		{
			/** In tiles for each second. */
			speed: s.number(),
			radius: s.defaulted(s.number(), 0.28),
			/** One the terrains name, or any other name to fly over all of them. */
			layer: s.defaulted(s.string(), "ground"),
		},
		{ unknownKeys: "error" },
	),
	compile: ({ layer, radius, speed }): MoveConfig => ({
		layer,
		radius: toUnits(radius),
		speed: Math.max(1, Math.round((speed * ONE) / TICKS)),
	}),
	state: (): MoveState => ({
		heading: 1,
		goal: null,
		stance: "free",
		isMoving: false,
		lastX: 0,
		lastY: 0,
		stuck: 0,
	}),
	orders: {
		move(world, entity, order) {
			let isThere = goTo(world, entity, { ...order, reach: ONE / 8 });
			if (isThere || hasGivenUp(entity, order)) world.finish(entity);
		},
	},
	systems: [
		{ phase: "move", run: walk },
		{ phase: "move", run: spread },
		{ phase: "upkeep", every: TICKS, run: noticeStuck },
	],
});

/** The distance from a place to the edge of a goal. */
export function gapTo(
	from: { x: number; y: number },
	{ height = 0, width = 0, x, y }: Area,
): number {
	let dx = Math.max(0, Math.abs(from.x - x) - (width * ONE) / 2);
	let dy = Math.max(0, Math.abs(from.y - y) - (height * ONE) / 2);
	return lengthOf(dx, dy);
}

/** Asks to be at a goal. True once it is; until then the entity keeps walking there. */
export function goTo(world: World, entity: Entity, goal: Goal): boolean {
	if (gapTo(entity, goal) <= goal.reach) return true;
	let state = MOVE.stateOf(entity);
	if (state !== undefined && MOVE.configOf(world, entity) !== undefined) state.goal = goal;
	return false;
}

/** Whether a unit that cannot get to a place should be happy where it is: a crowd around it, or no way. */
export function hasGivenUp(entity: Entity, place: { x: number; y: number }): boolean {
	let stuck = MOVE.stateOf(entity)?.stuck ?? 0;
	return stuck >= 4 || (stuck >= 1 && gapTo(entity, { x: place.x, y: place.y }) < 3 * ONE);
}

/** Turns an entity towards a place. */
export function face(entity: Entity, x: number, y: number): void {
	let state = MOVE.stateOf(entity);
	if (state !== undefined) state.heading = headingOf(x - entity.x, y - entity.y);
}

/** The layer an entity moves on; what does not move is on the ground. */
export function layerOf(world: World, entity: Entity): string {
	return MOVE.configOf(world, entity)?.layer ?? "ground";
}

/** An entity as the ground sees it: what it moves over and whose gates open for it. */
export function walkerOf(world: World, entity: Entity): Walker {
	return { layer: layerOf(world, entity), side: entity.owner };
}

/** The place itself when a unit can get to it, or the middle of the nearest tile it can. */
export function reachable(world: World, unit: Entity, place: { x: number; y: number }) {
	let { grid } = world;
	let walker = walkerOf(world, unit);
	let x = Math.max(0, Math.min(grid.width - 1, tileOf(place.x)));
	let y = Math.max(0, Math.min(grid.height - 1, tileOf(place.y)));
	let region = grid.regionAt(walker, tileOf(unit.x), tileOf(unit.y));
	let isFine = grid.isOpen(walker, x, y) && grid.regionAt(walker, x, y) === region;
	if (isFine && x === tileOf(place.x) && y === tileOf(place.y)) return place;
	let open = grid.nearest(walker, x, y, region) ?? { x: tileOf(unit.x), y: tileOf(unit.y) };
	return { x: middleOf(open.x), y: middleOf(open.y) };
}

/** Advances everybody who wants to be somewhere. */
function walk(world: World): void {
	for (let entity of world.entities.values()) {
		let config = MOVE.configOf(world, entity);
		if (config === undefined) continue;
		let state = MOVE.stateOf(entity)!;
		let way = exitOf(world, entity) ?? wayTo(world, entity, state.goal);
		if (way !== null && !world.isReady(entity, "move")) way = null;
		state.isMoving = way !== null;
		if (way !== null) stepTo(world, entity, config, state, way);
	}
}

/** The way out for a unit whose tile was closed, by a building placed over it. */
function exitOf(world: World, entity: Entity): Place | null {
	let walker = walkerOf(world, entity);
	let x = tileOf(entity.x);
	let y = tileOf(entity.y);
	if (world.grid.isOpen(walker, x, y)) return null;
	let open = world.grid.nearest(walker, x, y);
	return open === null ? null : { x: middleOf(open.x), y: middleOf(open.y) };
}

/** A place in units. */
interface Place {
	x: number;
	y: number;
}

/** The next place to walk straight to on the way to a goal. */
function wayTo(world: World, entity: Entity, goal: Goal | null): Place | null {
	if (goal === null) return null;
	let { grid } = world;
	let walker = walkerOf(world, entity);
	if (grid.isFree(walker.layer)) return goal;
	let isNear = lengthOf(goal.x - entity.x, goal.y - entity.y) < LOOKAHEAD * ONE;
	if (goal.width === undefined && isNear && grid.isClear(walker, entity, goal)) return goal;
	let here = tileOf(entity.y) * grid.width + tileOf(entity.x);
	let field = fieldTo(world, walker, goal, here);
	let tile = here;
	let way: Place = goal;
	for (let ahead = 0; ahead < LOOKAHEAD; ahead++) {
		let next = field.next(tile);
		if (next === tile) break;
		tile = next;
		let place = { x: middleOf(tile % grid.width), y: middleOf(Math.floor(tile / grid.width)) };
		if (ahead > 0 && !grid.isClear(walker, entity, place)) break;
		way = place;
	}
	return way;
}

/** The field a unit follows: the one of its group until it is close, then its own. */
function fieldTo(world: World, walker: Walker, goal: Goal, here: number) {
	let { groupX, groupY, height = 0, width = 0 } = goal;
	if (groupX !== undefined && groupY !== undefined) {
		let shared = world.grid.field(walker, {
			left: tileOf(groupX),
			top: tileOf(groupY),
			width: 1,
			height: 1,
		});
		let distance = shared.distanceAt(here);
		if (distance > NEAR_GROUP && distance !== UNREACHABLE) return shared;
	}
	return world.grid.field(walker, {
		left: tileOf(goal.x - (width * ONE) / 2),
		top: tileOf(goal.y - (height * ONE) / 2),
		width: Math.max(1, width),
		height: Math.max(1, height),
	});
}

/** Takes one step, along one axis alone when the other one is closed. */
function stepTo(
	world: World,
	entity: Entity,
	{ speed }: MoveConfig,
	state: MoveState,
	way: Place,
): void {
	let dx = way.x - entity.x;
	let dy = way.y - entity.y;
	let distance = lengthOf(dx, dy);
	if (distance === 0) return;
	state.heading = headingOf(dx, dy);
	let step = Math.min(speed, distance);
	let x = Math.trunc((dx * step) / distance);
	let y = Math.trunc((dy * step) / distance);
	let isInside = world.grid.isOpen(walkerOf(world, entity), tileOf(entity.x), tileOf(entity.y));
	if (!isInside) {
		entity.x += x;
		entity.y += y;
		return;
	}
	shift(world, entity, x, y);
}

/** Moves an entity as far as the ground lets it. */
function shift(world: World, entity: Entity, dx: number, dy: number): void {
	let { grid } = world;
	let walker = walkerOf(world, entity);
	let isOpen = (x: number, y: number) => grid.isOpen(walker, tileOf(x), tileOf(y));
	if (isOpen(entity.x + dx, entity.y + dy)) {
		entity.x += dx;
		entity.y += dy;
	} else if (isOpen(entity.x + dx, entity.y)) entity.x += dx;
	else if (isOpen(entity.x, entity.y + dy)) entity.y += dy;
}

/** Pushes apart the units of a layer that overlap. */
function spread(world: World): void {
	world.index();
	for (let entity of world.entities.values()) {
		let config = MOVE.configOf(world, entity);
		if (config === undefined) continue;
		let state = MOVE.stateOf(entity)!;
		for (let other of world.near(entity.x, entity.y, config.radius + ONE)) {
			if (other.id <= entity.id) continue;
			let otherConfig = MOVE.configOf(world, other);
			if (otherConfig === undefined || otherConfig.layer !== config.layer) continue;
			let otherState = MOVE.stateOf(other)!;
			let isCrossing = state.stance === "ghost" || otherState.stance === "ghost";
			if (isCrossing && entity.owner === other.owner) continue;
			let overlap =
				config.radius + otherConfig.radius - lengthOf(other.x - entity.x, other.y - entity.y);
			if (overlap > 0) part(world, [entity, state], [other, otherState], overlap);
		}
	}
}

/** Shares a push between two units; one that is anchored leaves all of it to the other. */
function part(
	world: World,
	[one, oneState]: [Entity, MoveState],
	[other, otherState]: [Entity, MoveState],
	overlap: number,
): void {
	let dx = other.x - one.x;
	let dy = other.y - one.y;
	/** Two in the very same place part along a way their ids choose. */
	if (dx === 0 && dy === 0) {
		dx = one.id % 2 === 0 ? 1 : -1;
		dy = other.id % 3 === 0 ? 1 : -1;
	}
	let distance = Math.max(1, lengthOf(dx, dy));
	let push = Math.min(PUSH, Math.ceil(overlap / 2));
	let x = Math.trunc((dx * push) / distance);
	let y = Math.trunc((dy * push) / distance);
	let isOneHeld = oneState.stance === "anchor";
	let isOtherHeld = otherState.stance === "anchor";
	if (!isOneHeld || isOtherHeld) shift(world, one, -x, -y);
	if (!isOtherHeld || isOneHeld) shift(world, other, x, y);
}

/** Counts the seconds each unit that wants to move hardly does. */
function noticeStuck(world: World): void {
	for (let entity of world.entities.values()) {
		let state = MOVE.stateOf(entity);
		let config = MOVE.configOf(world, entity);
		if (state === undefined || config === undefined) continue;
		let advanced = lengthOf(entity.x - state.lastX, entity.y - state.lastY);
		state.stuck = state.isMoving && advanced * 3 < config.speed * TICKS ? state.stuck + 1 : 0;
		state.lastX = entity.x;
		state.lastY = entity.y;
	}
}

/** Forgets what everybody wanted, before their orders say it again. */
export function release(entity: Entity): void {
	let state = MOVE.stateOf(entity);
	if (state === undefined) return;
	state.goal = null;
	state.stance = "free";
}
