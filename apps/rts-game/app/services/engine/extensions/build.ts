/**
 * Building and repairing. A builder marks a site, which is paid for at once, and works on it; several
 * builders finish it sooner.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { Footprint } from "../grid";
import type { Entity } from "../types";
import type { World } from "../world";

import { command, Extension } from "../extension";
import { ONE, tileOf } from "../math";

import type { StructureConfig } from "./structure";

import { availabilityOf } from "./availability";
import { canGather, DEPOSIT, GATHER, nearestDeposit, STORE } from "./economy";
import { HEALTH, lifeOf, mend } from "./health";
import { face, gapTo, goTo, MOVE, walkerOf } from "./move";
import { NEVER, viewAt } from "./sight";
import { isLaid, isStanding, middleOfTiles, solidAreaOf, STRUCTURE } from "./structure";

/** How close a builder has to be. */
const REACH = (ONE * 3) / 4;

/** How far a builder looks for another site once one is done. */
const NEXT_SITE = 8 * ONE;

/** The part of its life a site starts with, as one over this. */
const FIRST_LIFE = 10;

/** Ticks a repair takes for each tick of building the same thing. */
const REPAIR_PACE = 1;

export const BUILD = new Extension({
	id: "build",
	/** What it can build. */
	schema: s.array(s.string()),
	names: (ids) => ids,

	orders: {
		build(world, entity, order) {
			let site = world.entities.get(order.target);
			if (site === undefined || !needsWork(world, site)) return world.finish(entity);
			let isThere = goTo(world, entity, { ...solidAreaOf(world, site), reach: REACH });
			if (!isThere) {
				if ((MOVE.stateOf(entity)?.stuck ?? 0) >= 6) world.finish(entity);
				return;
			}
			face(entity, site.x, site.y);
			if (isStanding(site)) repair(world, site);
			else raise(world, entity, site);
		},
	},

	intend(world, entity, { target }) {
		if (target === null || target.owner !== entity.owner || target === entity) return null;
		return needsWork(world, target) ? { kind: "build", target: target.id } : null;
	},

	commands: {
		build: command({
			schema: s.object({
				kind: s.literal("build"),
				units: s.array(s.number()),
				type: s.string(),
				/** The upper corner of its ground, in tiles. */
				left: s.number(),
				top: s.number(),
				/** The other end of a line of walls. */
				toLeft: s.optional(s.number()),
				toTop: s.optional(s.number()),
				isTurned: s.defaulted(s.boolean(), false),
				isQueued: s.defaulted(s.boolean(), false),
			}),
			run(world, player, { isQueued, isTurned, left, toLeft, top, toTop, type, units }) {
				let end = { left: toLeft ?? left, top: toTop ?? top };
				if (![left, top, end.left, end.top].every(Number.isInteger)) return;
				let builders = units
					.map((id) => world.entities.get(id))
					.filter((unit) => unit !== undefined)
					.filter((unit) => unit.owner === player && BUILD.configOf(world, unit)?.includes(type));
				if (builders.length === 0) return;
				let asked = availabilityOf(world, player, type);
				if (asked.state === "needs") return world.refuse(player, "needs", asked.what);
				if (asked.state === "never") return;
				let spots = spotsFor(world, player, type, { left, top, isTurned }, end);
				if (spots.length === 0) return world.refuse(player, "place");
				let sites = layOut(world, player, type, spots);
				if (sites.length === 0) return;
				/** Several builders start apart along a line, and each goes on with what is left beside it. */
				for (let [index, unit] of builders.entries()) {
					let site = sites[Math.floor((index * sites.length) / builders.length)]!;
					world.assign(unit, { kind: "build", target: site.id, x: site.x, y: site.y }, isQueued);
				}
			},
		}),
	},
});

/** Where a building goes: its upper corner in tiles, and which way it stands. */
export interface Spot {
	left: number;
	top: number;
	isTurned?: boolean;
}

/** Marks and pays for a site on each spot until something is short, which the side is told. */
function layOut(world: World, player: number, type: string, spots: Spot[]): Entity[] {
	let side = world.players[player]!;
	let { cost, time } = side.types.get(type)!;
	let sites: Entity[] = [];
	for (let spot of spots) {
		let missing = world.lacking(side, cost);
		if (missing !== null) {
			world.refuse(player, "lacks", missing);
			break;
		}
		world.pay(side, cost);
		let site = place(world, player, type, spot);
		STRUCTURE.stateOf(site)!.need = time;
		let health = HEALTH.configOf(world, site);
		if (health !== undefined) {
			HEALTH.stateOf(site)!.wounds = health.max - Math.ceil(health.max / FIRST_LIFE);
		}
		sites.push(site);
	}
	return sites;
}

/** The spots a building fits on: its own, or the free ones of a line when it is laid in lines. */
export function spotsFor(
	world: World,
	player: number,
	type: string,
	from: Spot,
	to: Spot = from,
): Spot[] {
	let config = configFor(world, player, type);
	let spots = config !== undefined && isLaid(config) ? lineOf(world, from, to) : [from];
	return spots.filter((spot) => canPlace(world, player, type, spot));
}

/** The tiles between two, along the longer way first and then the other, each beside the last. */
export function lineOf({ grid }: World, from: Spot, to: Spot): Spot[] {
	let end = {
		left: Math.max(0, Math.min(grid.width - 1, to.left)),
		top: Math.max(0, Math.min(grid.height - 1, to.top)),
	};
	if (!grid.has(from.left, from.top)) return [];
	let isAcross = Math.abs(end.left - from.left) >= Math.abs(end.top - from.top);
	let spot = { left: from.left, top: from.top };
	let spots: Spot[] = [{ ...spot }];
	for (let axis of isAcross ? (["left", "top"] as const) : (["top", "left"] as const)) {
		while (spot[axis] !== end[axis]) {
			spot[axis] += Math.sign(end[axis] - spot[axis]);
			spots.push({ ...spot });
		}
	}
	return spots;
}

/** Puts a finished structure on a spot, in place of what it is built over. */
export function place(world: World, owner: number, type: string, spot: Spot): Entity {
	let { isTurned = false } = spot;
	let footprint = tilesFor(world, owner, type, spot);
	let { entities, grid } = world;
	for (let tile of grid.tilesOf(footprint)) {
		let below = entities.get(grid.occupant[tile]!);
		if (below !== undefined) world.remove(below);
	}
	let { x, y } = middleOfTiles(footprint);
	return world.create(type, owner, x, y, { [STRUCTURE.id]: { isTurned } });
}

/** How a type stands on the ground for a side. */
export function configFor(world: World, owner: number, type: string): StructureConfig | undefined {
	return world.players[owner]!.types.get(type)!.capabilities[STRUCTURE.id] as
		| StructureConfig
		| undefined;
}

/** The ground a type would take on a spot. */
export function tilesFor(
	world: World,
	owner: number,
	type: string,
	{ isTurned = false, left, top }: Spot,
): Footprint {
	let { height, width } = configFor(world, owner, type) ?? { width: 1, height: 1 };
	return isTurned ? { left, top, width: height, height: width } : { left, top, width, height };
}

/** The spot that has a type with its middle on a tile. */
export function spotAround(
	world: World,
	owner: number,
	type: string,
	{ x, y }: { x: number; y: number },
): Spot {
	let { height, width } = tilesFor(world, owner, type, { left: 0, top: 0 });
	return { left: x - Math.floor(width / 2), top: y - Math.floor(height / 2) };
}

/** Whether a side can put a building on a spot: seen, free or its own to replace, and on firm ground. */
export function canPlace(world: World, player: number, type: string, spot: Spot): boolean {
	let { entities, grid, pack } = world;
	let config = configFor(world, player, type);
	let shore = config?.shore ?? null;
	let kinds = Object.values(pack.data.terrains);
	let footprint = tilesFor(world, player, type, spot);
	let tiles = grid.tilesOf(footprint);
	if (tiles.length < footprint.width * footprint.height) return false;
	let wet = 0;
	for (let tile of tiles) {
		let below = entities.get(grid.occupant[tile]!);
		let isMine = below?.owner === player && config?.replaces.includes(below.type) === true;
		if (below !== undefined && !isMine) return false;
		let x = tile % grid.width;
		let y = Math.floor(tile / grid.width);
		if (viewAt(world, player, x * ONE, y * ONE) === NEVER) return false;
		let { buildable, open } = kinds[grid.terrain[tile]!]!;
		if (buildable) continue;
		if (shore === null || !open.includes(shore)) return false;
		wet += 1;
	}
	return shore === null || (wet > 0 && wet < tiles.length);
}

/** Whether something is unfinished, or is a building or a machine with wounds. */
function needsWork(world: World, target: Entity): boolean {
	if (!isStanding(target)) return true;
	let isMachine = world.typeOf(target).tags.has("machine");
	let canMend = STRUCTURE.stateOf(target) !== undefined || isMachine;
	return canMend && lifeOf(world, target) < (HEALTH.configOf(world, target)?.max ?? 0);
}

/** One tick of a builder on a site, which gains life as it grows. */
function raise(world: World, builder: Entity, site: Entity): void {
	let state = STRUCTURE.stateOf(site)!;
	let missing = missingAt(world, site, state.work, state.need);
	state.work += 1;
	mend(site, missing - missingAt(world, site, state.work, state.need));
	if (state.work < state.need) return;
	world.noteAt("completed", site);
	world.tell("completed", (hooks) => hooks.completed?.(world, site));
	for (let other of world.near(site.x, site.y, NEXT_SITE)) {
		let isDone = other.order?.kind === "build" && other.order.target === site.id;
		if (isDone || other === builder) moveOn(world, other, site);
	}
}

/** The life a site still lacks for being unfinished. */
function missingAt(world: World, site: Entity, work: number, need: number): number {
	let { max } = HEALTH.configOf(world, site) ?? { max: 0 };
	return Math.floor(((max - Math.ceil(max / FIRST_LIFE)) * (need - Math.min(work, need))) / need);
}

/** One tick of repair. */
function repair(world: World, target: Entity): void {
	let { max } = HEALTH.configOf(world, target)!;
	let { time } = world.typeOf(target);
	if (world.tick % 5 === 0) mend(target, Math.max(1, Math.round((max * 5) / (time * REPAIR_PACE))));
}

/** What a builder does once a building stands: work in it, near it, or on the next site. */
function moveOn(world: World, builder: Entity, site: Entity): void {
	world.finish(builder);
	if (builder.order !== null) return;
	let order = nextTask(world, builder, site);
	if (order !== null) world.assign(builder, order);
}

/** The task a finished building suggests. */
function nextTask(world: World, builder: Entity, site: Entity) {
	let isField = DEPOSIT.stateOf(site) !== undefined && canGather(world, builder, site);
	if (isField) return { kind: "gather", target: site.id, x: site.x, y: site.y };
	let next = world
		.near(site.x, site.y, NEXT_SITE)
		.filter((other) => other.owner === builder.owner && !isStanding(other))
		.toSorted((one, two) => gapTo(builder, one) - gapTo(builder, two));
	if (next[0] !== undefined) {
		return { kind: "build", target: next[0].id, x: next[0].x, y: next[0].y };
	}
	if (GATHER.stateOf(builder) === undefined) return null;
	let stored = STORE.configOf(world, site) ?? [];
	let deposits = stored
		.map((resource) => nearestDeposit(world, builder, resource, { from: site }))
		.filter((deposit) => deposit !== null)
		.toSorted((one, two) => gapTo(site, one) - gapTo(site, two));
	let deposit = deposits[0];
	if (deposit === undefined) return null;
	return { kind: "gather", target: deposit.id, x: deposit.x, y: deposit.y };
}

/** Whether a builder can walk to a building on some tiles. */
export function canGetTo(world: World, builder: Entity, footprint: Footprint): boolean {
	let walker = walkerOf(world, builder);
	let region = world.grid.regionAt(walker, tileOf(builder.x), tileOf(builder.y));
	return world.grid.touches(walker, region, footprint);
}
