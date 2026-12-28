/**
 * Fighting. An entity with an attack goes after the enemies it sees, and its blows land a moment after
 * it starts them, or when its shot arrives.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { Entity, Order } from "../types";
import type { World } from "../world";

import { Extension } from "../extension";
import { lengthOf, ONE, TICKS, tileOf, toTicks, toUnits } from "../math";

import { HEALTH, hurt } from "./health";
import { face, gapTo, goTo, hasGivenUp, layerOf, MOVE, reachable, walkerOf } from "./move";
import { SIGHT, sees } from "./sight";
import { areaOf, solidAreaOf, STRUCTURE, tilesUnder } from "./structure";

/** Ticks between two searches for an enemy. */
const SEARCH = 5;

/** How far from its post a unit chases an enemy it found by itself. */
const LEASH = 7 * ONE;

/** The capability as each tick uses it. */
interface AttackConfig {
	damage: Record<string, number>;
	bonus: Record<string, number>;
	range: number;
	min: number;
	every: number;
	windup: number;
	layers: string[];
	/** In units for each tick; 0 for a blow in the hand. */
	flight: number;
	/** The name of what flies, for the screen. */
	shot: string;
	splash: number;
	burst: number;
}

/** The blow an entity is giving. */
export interface AttackState {
	wait: number;
	/** Ticks until the blow leaves, 0 when none is being given. */
	windup: number;
	target: number;
	/** The tick the last blow started, for its animation. */
	struckAt: number;
}

/** A shot in the air. It follows its target, or falls where the target was. */
export interface Shot {
	id: number;
	x: number;
	y: number;
	fromX: number;
	fromY: number;
	toX: number;
	toY: number;
	source: number;
	owner: number;
	target: number;
	look: string;
	flight: number;
	damage: Record<string, number>;
	bonus: Record<string, number>;
	splash: number;
	layers: string[];
}

export const ATTACK = new Extension({
	id: "attack",
	schema: s.object(
		{
			/** By class; the armor against each class takes from its part. */
			damage: s.record(s.string(), s.number()),
			/** More damage against a tag. */
			bonus: s.defaulted(s.record(s.string(), s.number()), (): Record<string, number> => ({})),
			/** In tiles; 0 for arm's reach. */
			range: s.defaulted(s.number(), 0),
			/** Too close to aim. */
			min: s.defaulted(s.number(), 0),
			/** Seconds between two blows. */
			every: s.number(),
			/** Seconds from starting a blow until it lands or leaves. */
			windup: s.defaulted(s.number(), 0.3),
			layers: s.defaulted(s.array(s.string()), () => ["ground", "water"]),
			/** It blows up with its only blow, and hurts every enemy this many tiles around. */
			burst: s.defaulted(s.number(), 0),
			shot: s.optional(
				s.object(
					{ look: s.string(), speed: s.number(), splash: s.defaulted(s.number(), 0) },
					{ unknownKeys: "error" },
				),
			),
		},
		{ unknownKeys: "error" },
	),
	compile: ({ bonus, burst, damage, every, layers, min, range, shot, windup }): AttackConfig => ({
		damage,
		bonus,
		layers,
		range: Math.max(toUnits(range), ONE / 3),
		min: toUnits(min),
		every: toTicks(every),
		windup: toTicks(windup),
		flight: shot === undefined ? 0 : Math.round((shot.speed * ONE) / TICKS),
		shot: shot?.look ?? "",
		splash: toUnits(shot?.splash ?? 0),
		burst: toUnits(burst),
	}),
	state: (): AttackState => ({ wait: 0, windup: 0, target: 0, struckAt: -1000 }),
	shared: (): { shots: Shot[]; nextId: number } => ({ shots: [], nextId: 1 }),

	orders: {
		attack(world, entity, order) {
			let target = world.entities.get(order.target);
			if (target === undefined || !canHit(world, entity, target)) return world.finish(entity);
			let isStuck = (MOVE.stateOf(entity)?.stuck ?? 0) >= 6;
			if (isStuck && !canReach(world, entity, target)) return world.finish(entity);
			engage(world, entity, target);
		},
		/** After an enemy it found by itself, and back to its post. */
		chase(world, entity, order) {
			let target = world.entities.get(order.target);
			let post = { x: order.x, y: order.y };
			let isLost = target === undefined || !canHit(world, entity, target);
			if (isLost || gapTo(entity, post) > LEASH) {
				let isPost = goTo(world, entity, { ...post, reach: ONE });
				if (isPost || hasGivenUp(entity, order)) world.finish(entity);
				else if (isLost) retarget(world, entity, order);
				return;
			}
			engage(world, entity, target!);
		},
		/** Walks to a place and fights whatever it meets. */
		march(world, entity, order) {
			let target = world.entities.get(order.target);
			if (target !== undefined && canHit(world, entity, target)) {
				let isBlocked = (MOVE.stateOf(entity)?.stuck ?? 0) >= 2;
				if (isBlocked) order.target = 0;
				return engage(world, entity, target);
			}
			order.target = 0;
			retarget(world, entity, order, "buildings");
			let isThere = goTo(world, entity, { ...order, reach: ONE / 4 });
			if (!isThere && !hasGivenUp(entity, order)) return;
			if (goesOn(world, entity, order)) return;
			world.finish(entity);
		},
	},

	intend(world, entity, { target }) {
		if (target === null || !world.areEnemies(entity.owner, target.owner)) return null;
		return canHit(world, entity, target) ? { kind: "attack", target: target.id } : null;
	},

	idle(world, entity) {
		if ((world.tick + entity.id) % SEARCH !== 0) return;
		let found = search(world, entity, "armed");
		if (found === null) return;
		world.assign(entity, { kind: "chase", target: found.id, x: entity.x, y: entity.y });
	},

	systems: [
		{ phase: "strike", run: strike },
		{ phase: "strike", run: fly },
	],

	hooks: {
		/** Who is hit while doing nothing turns on who hit them, even from out of sight. */
		struck(world, { source, target }) {
			if (source === null || target.order !== null || !ATTACK.stateOf(target)) return;
			if (!world.entities.has(target.id) || !world.works(target)) return;
			if (!canHit(world, target, source)) return;
			world.assign(target, { kind: "chase", target: source.id, x: target.x, y: target.y });
		},
	},
});

/** Whether an attack can be aimed at something: seen, hurtable and on a layer it reaches. */
function canHit(world: World, entity: Entity, target: Entity): boolean {
	let config = ATTACK.configOf(world, entity);
	if (config === undefined || HEALTH.stateOf(target) === undefined) return false;
	if (target.owner === entity.owner) return false;
	return config.layers.includes(layerOf(world, target)) && sees(world, entity.owner, target);
}

/** The space between two entities, edge to edge. */
export function gapBetween(world: World, entity: Entity, target: Entity): number {
	let own = MOVE.configOf(world, entity)?.radius ?? halfOf(world, entity);
	let other = MOVE.configOf(world, target)?.radius ?? 0;
	return Math.max(0, gapTo(entity, areaOf(world, target)) - own - other);
}

/** Half the shorter side of a structure, in units; 0 for the rest. */
function halfOf(world: World, entity: Entity): number {
	let { height, width } = areaOf(world, entity);
	return (Math.min(width, height) * ONE) / 2;
}

/** What a search looks at: units and armed buildings, every building, or walls and gates too. */
type Prey = "armed" | "buildings" | "walls";

/** Whether something is a piece of a wall or its gate, which matter only when they close the way. */
function isWall(world: World, target: Entity): boolean {
	return (STRUCTURE.configOf(world, target)?.joins ?? null) !== null;
}

/**
 * Whether a march that came as near as it could has more to do: a way that opened to where it was sent, or
 * a look around for what closes it.
 */
function goesOn(world: World, entity: Entity, order: Order): boolean {
	let { wantedX, wantedY } = order;
	if (wantedX === undefined || wantedY === undefined) return false;
	let place = reachable(world, entity, { x: wantedX, y: wantedY });
	if (lengthOf(place.x - order.x, place.y - order.y) < ONE) {
		if (lengthOf(wantedX - order.x, wantedY - order.y) < ONE) return false;
		retarget(world, entity, order, "walls");
		return order.target !== 0 || (world.tick + entity.id) % SEARCH !== 0;
	}
	Object.assign(order, { ...place, groupX: place.x, groupY: place.y });
	return true;
}

/** Looks for another enemy now and then and keeps it in the order. */
function retarget(world: World, entity: Entity, order: Order, among: Prey = "armed"): void {
	if ((world.tick + entity.id) % SEARCH !== 0) return;
	order.target = search(world, entity, among)?.id ?? 0;
}

/** The best enemy in sight: the closest, those who fight before those who do not. */
function search(world: World, entity: Entity, among: Prey): Entity | null {
	let config = ATTACK.configOf(world, entity)!;
	let canWalk = MOVE.stateOf(entity) !== undefined;
	let sight = toUnits(SIGHT.configOf(world, entity) ?? 0);
	let own = canWalk ? 0 : halfOf(world, entity);
	let reach = canWalk ? Math.max(sight, config.range) : config.range + own + ONE;
	let best: Entity | null = null;
	let lowest = Infinity;
	for (let other of world.near(entity.x, entity.y, reach + ONE)) {
		if (!world.areEnemies(entity.owner, other.owner) || !canHit(world, entity, other)) continue;
		let isBuilding = STRUCTURE.stateOf(other) !== undefined;
		let isArmed = ATTACK.stateOf(other) !== undefined;
		if (isBuilding && !isArmed && among === "armed") continue;
		if (among !== "walls" && isWall(world, other)) continue;
		let gap = gapBetween(world, entity, other);
		if (!canWalk && (gap > config.range || gap < config.min)) continue;
		if (gap > config.range && !canReach(world, entity, other)) continue;
		let score = gap + (isArmed ? 0 : 2 * ONE) + (isBuilding ? 4 * ONE : 0);
		if (score >= lowest) continue;
		lowest = score;
		best = other;
	}
	return best;
}

/** Whether an entity can walk up to another; what is behind a wall waits until the wall falls. */
function canReach(world: World, entity: Entity, target: Entity): boolean {
	let { grid } = world;
	let walker = walkerOf(world, entity);
	let region = grid.regionAt(walker, tileOf(entity.x), tileOf(entity.y));
	return grid.touches(walker, region, tilesUnder(world, target));
}

/** Gets in range of a target and starts a blow whenever it can. */
function engage(world: World, entity: Entity, target: Entity): void {
	let config = ATTACK.configOf(world, entity)!;
	let state = ATTACK.stateOf(entity)!;
	let gap = gapBetween(world, entity, target);
	if (gap > config.range) {
		if (MOVE.stateOf(entity) === undefined) return world.finish(entity);
		goTo(world, entity, { ...solidAreaOf(world, target), reach: 0 });
		return;
	}
	let move = MOVE.stateOf(entity);
	if (move !== undefined) move.stance = "anchor";
	face(entity, target.x, target.y);
	if (state.wait > 0 || gap < config.min || !world.isReady(entity, "strike")) return;
	state.wait = config.every;
	state.windup = config.windup;
	state.target = target.id;
	state.struckAt = world.tick;
}

/** Counts down every blow, and lands or sends the ones whose moment came. */
function strike(world: World): void {
	for (let entity of world.entities.values()) {
		let state = ATTACK.stateOf(entity);
		if (state === undefined) continue;
		if (state.wait > 0) state.wait -= 1;
		if (state.windup === 0) continue;
		state.windup -= 1;
		if (state.windup > 0) continue;
		let config = ATTACK.configOf(world, entity)!;
		if (config.burst > 0) {
			blowUp(world, entity, config);
			continue;
		}
		let target = world.entities.get(state.target);
		if (target === undefined) continue;
		if (config.flight === 0)
			land(world, { ...config, owner: entity.owner, source: entity }, target);
		else send(world, entity, target, config);
	}
}

/** Ends an entity with a blast around it. */
function blowUp(world: World, entity: Entity, config: AttackConfig): void {
	let { owner, x, y } = entity;
	world.noteAt("blast", entity);
	world.remove(entity);
	world.index();
	burst(world, { ...config, owner, source: null, splash: config.burst, toX: x, toY: y });
}

/** Puts a shot in the air. */
function send(world: World, entity: Entity, target: Entity, config: AttackConfig): void {
	let shared = ATTACK.sharedOf(world);
	let { bonus, damage, flight, layers, shot, splash } = config;
	shared.shots.push({
		id: shared.nextId,
		x: entity.x,
		y: entity.y,
		fromX: entity.x,
		fromY: entity.y,
		toX: target.x,
		toY: target.y,
		source: entity.id,
		owner: entity.owner,
		target: target.id,
		look: shot,
		flight,
		damage,
		bonus,
		splash,
		layers,
	});
	shared.nextId += 1;
}

/** Advances the shots in the air and lands the ones that arrive. */
function fly(world: World): void {
	let shared = ATTACK.sharedOf(world);
	if (shared.shots.length === 0) return;
	world.index();
	shared.shots = shared.shots.filter((shot) => {
		let target = world.entities.get(shot.target);
		if (target !== undefined && shot.splash === 0) {
			shot.toX = target.x;
			shot.toY = target.y;
		}
		let dx = shot.toX - shot.x;
		let dy = shot.toY - shot.y;
		let distance = lengthOf(dx, dy);
		if (distance > shot.flight) {
			shot.x += Math.trunc((dx * shot.flight) / distance);
			shot.y += Math.trunc((dy * shot.flight) / distance);
			return true;
		}
		let source = world.entities.get(shot.source) ?? null;
		if (shot.splash > 0) burst(world, { ...shot, source });
		else if (target !== undefined) land(world, { ...shot, source }, target);
		return false;
	});
}

/** What a blow carries when it lands. */
interface Impact {
	damage: Record<string, number>;
	bonus: Record<string, number>;
	owner: number;
	source: Entity | null;
}

/** Hurts every enemy around the place a shot falls. */
function burst(world: World, shot: Impact & Pick<Shot, "layers" | "splash" | "toX" | "toY">): void {
	for (let other of world.near(shot.toX, shot.toY, shot.splash + 2 * ONE)) {
		if (!world.areEnemies(shot.owner, other.owner)) continue;
		let isIn = gapTo({ x: shot.toX, y: shot.toY }, areaOf(world, other));
		if (isIn > shot.splash || !shot.layers.includes(layerOf(world, other))) continue;
		land(world, shot, other);
	}
}

/** Lands a blow: each class of damage less the armor against it, and never less than one point. */
function land(world: World, { bonus, damage, owner, source }: Impact, target: Entity): void {
	let armor = HEALTH.configOf(world, target)?.armor;
	let { tags } = world.typeOf(target);
	let amount = 0;
	for (let [kind, points] of Object.entries(damage))
		amount += Math.max(0, points - (armor?.[kind] ?? 0));
	for (let [tag, points] of Object.entries(bonus)) if (tags.has(tag)) amount += points;
	hurt(world, { owner, source, target, amount: Math.max(1, Math.round(amount)) });
}
