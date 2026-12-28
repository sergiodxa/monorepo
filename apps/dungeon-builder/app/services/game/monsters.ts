/**
 * What monsters do: they guard the place they were summoned to, fight whoever comes near it or near their
 * nest, and go back to the nest when they are badly hurt.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Guard, State, Visitor } from "./state";
import type { SpeciesId } from "./types";

import { NEST, SPECIES, WATCH } from "./balance";
import { canReach, findFigure, heal, healthAt, landBlow, swing } from "./combat";
import { isEnd, isSameFloor } from "./depth";
import { freeSpot, hasArrived, head, show, tick, walk } from "./movement";
import { isWalkable } from "./paths";
import { isCrowded } from "./spacing";
import { bodies, createBody, isGuard, nextNumber, steps, tileOf } from "./state";

/** Steps between two decisions of the same monster. */
const THINKS_EVERY = 8;

/** Share of its health with which a monster leaves the nest. */
const RECOVERED = 0.95;

/** Share of its health below which a monster with nobody to fight goes to rest. */
const RESTS_BELOW = 0.8;

/** Figures on a tile that make a strolling monster choose another. */
const CROWD = 2;

/** Steps from the nest within which it heals, enough for several to lie around it. */
const AT_NEST = 2;

/** Brings a new monster to a tile. */
export function summon(state: State, species: SpeciesId, tile: number): Guard {
	let seq = nextNumber(state);
	let at = freeSpot(state, tile);
	let health = healthAt(SPECIES[species], 1);
	let guard: Guard = {
		...createBody(seq, at),
		id: `m${seq}`,
		species,
		x: at.x,
		y: at.y,
		direction: "x-",
		pose: "stand",
		poseSteps: 0,
		health,
		maxHealth: health,
		level: 1,
		held: 0,
		kills: 0,
		nest: null,
		raised: false,
		intent: "guard",
		post: tile,
		home: null,
		stroll: steps(state.random.monsters.float(WATCH.strollLeast, WATCH.strollMost)),
		mending: 0,
	};
	state.world.monsters.push(guard);
	return guard;
}

/** The nest closest to a monster's post, or null when none is close enough to be its own. */
function findHome(state: State, guard: Guard): number | null {
	let { nest: own } = guard;
	if (own) return tileOf(state, own);
	let home: number | null = null;
	let closest = NEST.joins + 1;
	for (let nest of state.nests) {
		let distance = state.paths.between(guard.post, nest);
		if (!isSameFloor(guard.post, nest) || distance >= closest) continue;
		closest = distance;
		home = nest;
	}
	return home;
}

/** How far around a nest its monsters defend; a larger room reaches farther. */
export function defendedAround(state: State, nest: number): number {
	let space = state.world.tiles[nest]?.piece?.space ?? 0;
	return Math.min(NEST.farthest, NEST.defend + NEST.defendEach * space);
}

/** The closest adventurer a monster goes after, always on its own floor: near itself or its nest, and within its leash. */
function findIntruder(state: State, guard: Guard): Visitor | null {
	let { paths, world } = state;
	let here = tileOf(state, guard);
	let around = paths.to(here);
	let found: Visitor | null = null;
	let closest = Number.POSITIVE_INFINITY;
	for (let visitor of world.adventurers) {
		let tile = tileOf(state, visitor);
		let distance = around[tile] ?? -1;
		if (distance === -1 || distance >= closest || !isSameFloor(tile, here)) continue;
		let toHome = guard.home === null ? Number.POSITIVE_INFINITY : paths.between(tile, guard.home);
		let isNoticed =
			distance <= WATCH.notice ||
			visitor.id === guard.foe ||
			(guard.home !== null && toHome <= defendedAround(state, guard.home));
		if (!isNoticed || Math.min(paths.between(tile, guard.post), toHome) > WATCH.leash) continue;
		closest = distance;
		found = visitor;
	}
	return found;
}

/** How many other figures stand on a tile or are about to. */
function countHeaded(state: State, guard: Guard, tile: number): number {
	return bodies(state).filter(
		(body) => body !== guard && tileOf(state, { x: body.toX, y: body.toY }) === tile,
	).length;
}

/** Walks to a tile beside the post from time to time, so a guard does not look like a statue. */
function strollAround(state: State, guard: Guard): void {
	guard.stroll -= THINKS_EVERY;
	if (guard.stroll > 0) return;
	guard.stroll = steps(state.random.monsters.float(WATCH.strollLeast, WATCH.strollMost));
	let around = [guard.post, ...state.paths.beside(guard.post)].filter(
		(tile) => !isEnd(state, tile) && isWalkable(state.world.tiles[tile]),
	);
	let calm = around.filter((tile) => countHeaded(state, guard, tile) < CROWD);
	let choices = calm.length > 0 ? calm : around;
	head(guard, choices.length > 0 ? state.random.monsters.pick(choices) : guard.post);
}

/** Decides what a monster does until it thinks again. */
function think(state: State, guard: Guard): void {
	if (!isWalkable(state.world.tiles[guard.post])) guard.post = tileOf(state, guard);
	guard.home = findHome(state, guard);
	let intruder = findIntruder(state, guard);
	let bearable = intruder ? SPECIES[guard.species].retreats : RESTS_BELOW;
	let isWeak = guard.health < guard.maxHealth * bearable;
	let isHealing = guard.intent === "rest" && guard.health < guard.maxHealth * RECOVERED;
	if (guard.home !== null && (isWeak || isHealing)) {
		let atHome = state.paths.between(tileOf(state, guard), guard.home) <= AT_NEST;
		let isCornered = atHome && intruder !== null && canReach(state, guard, intruder);
		if (!isCornered) {
			guard.intent = "rest";
			guard.foe = null;
			head(guard, guard.home, AT_NEST);
			return;
		}
	}
	if (intruder) {
		guard.intent = "fight";
		guard.foe = intruder.id;
		head(guard, tileOf(state, intruder));
		return;
	}
	if (guard.intent !== "guard") {
		guard.intent = "guard";
		head(guard, guard.post);
	}
	guard.foe = null;
	strollAround(state, guard);
}

/** Lets the nest close the wounds of a monster beside it, a bit each second. */
function mendAtNest(state: State, guard: Guard): void {
	if (guard.home === null || !hasArrived(state, guard)) return;
	guard.mending -= 1;
	if (guard.mending > 0) return;
	guard.mending = steps(1);
	let space = state.world.tiles[guard.home]?.piece?.space ?? 0;
	heal(state, guard, NEST.heal + NEST.healEach * space);
}

/** Plays one step of a monster. */
export function playGuard(state: State, guard: Guard): void {
	tick(guard);
	landBlow(state, guard);
	if ((state.world.step + guard.seq) % THINKS_EVERY === 0) think(state, guard);
	let foe = guard.intent === "fight" ? findFigure(state, guard.foe) : undefined;
	let inReach = foe !== undefined && !isGuard(foe) && canReach(state, guard, foe);
	let moved = false;
	if (!foe || !inReach || isCrowded(state, guard, foe)) {
		let { walk: stroll, run } = SPECIES[guard.species];
		moved = walk(state, guard, guard.intent === "guard" ? stroll : run);
	}
	if (foe && inReach && !moved) swing(guard, foe);
	if (guard.intent === "rest") mendAtNest(state, guard);
	if (guard.lock === 0) show(guard, moved ? "walk" : "stand");
}
