/**
 * A game as data that can be stored and opened again, going on exactly where it was. What comes back from
 * storage is checked twice: the shape of each field, and that the parts agree with each other.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { restoreRandom } from "@sdxc/random";
import { failure, success } from "@sdxc/result";
import { ValidationError } from "@sdxc/validate";
import * as s from "remix/data-schema";

import type { Band, Fallen, State } from "./state";
import type { Floor, Point } from "./types";

import { FLOOR } from "./balance";
import { layOut, rowsFor, stairsOf } from "./depth";
import { refreshFloor } from "./floor";
import { isWalkable } from "./paths";
import { GROUND, SAVE_VERSION, SAVED_GAME } from "./saved-shape";
import { createState, tileOf } from "./state";

/** A whole game as plain JSON. Only this module reads inside it; everybody else stores it as it is. */
export type SavedGame = s.InferOutput<typeof SAVED_GAME>;

/**
 * Writes down a game between two steps, as a copy that later steps leave alone. Events nobody has taken yet
 * stay with the game being played.
 */
export function saveState(seed: string, state: State): SavedGame {
	let { world, random } = state;
	let inside = new Set<Band>(world.groups);
	return structuredClone({
		version: SAVE_VERSION,
		seed,
		random: {
			arrivals: random.arrivals.state(),
			groups: random.groups.state(),
			monsters: random.monsters.state(),
			blows: random.blows.state(),
		},
		step: world.step,
		counter: state.counter,
		ether: world.ether,
		capacity: world.capacity,
		open: world.open,
		floors: world.floors,
		ground: world.tiles.map((tile) => GROUND[tile.ground]).join(""),
		pieces: world.tiles.flatMap(({ piece }, tile) => {
			if (!piece) return [];
			let { id, gold, rearm, brood } = piece;
			return [
				{ tile, id, gold, rearm, brood: brood && { living: brood.living, next: brood.next } },
			];
		}),
		monsters: world.monsters,
		adventurers: world.adventurers,
		groups: world.groups.map((band) => ({ ...band, seen: band.seen.join("") })),
		animas: world.animas,
		belongings: world.belongings,
		fallen: [...state.fallen]
			.filter(([, { band }]) => inside.has(band))
			.map(([anima, { visitor, band, tile, left }]) => ({
				anima,
				group: band.id,
				visitor,
				tile,
				left,
			})),
		rivals: state.rivals,
		tally: world.tally,
		pressure: state.pressure,
		threshold: state.threshold,
		word: state.word,
		mourning: state.mourning,
		starved: state.starved,
		spring: state.spring,
		convert: state.convert,
	});
}

/** The number in an id. */
function numberOf(id: string): number {
	return Number(id.slice(1));
}

/** Finds what is wrong with the numbers of a saved game: ids given twice, or not given yet. */
function checkIds(saved: SavedGame): string | null {
	let named = [
		...saved.monsters,
		...saved.adventurers,
		...saved.fallen.map((one) => one.visitor),
		...saved.groups,
		...saved.animas,
		...saved.belongings,
	];
	let numbers = named.map((one) => numberOf(one.id));
	if (new Set(numbers).size !== numbers.length) return "Two things share an id";
	if (numbers.some((number) => number > saved.counter)) return "An id was never given";
	let figures = [
		...saved.monsters,
		...saved.adventurers,
		...saved.fallen.map((one) => one.visitor),
	];
	if (figures.some((one) => one.seq !== numberOf(one.id))) return "A figure has the id of another";
	return null;
}

/** Finds what is wrong with who came with whom. */
function checkGroups(saved: SavedGame): string | null {
	let members = saved.groups.flatMap((group) => group.members.map((id) => `${group.id} ${id}`));
	let inside = new Set(saved.adventurers.map((one) => `${one.group} ${one.id}`));
	if (members.length !== inside.size || members.some((one) => !inside.has(one)))
		return "The groups and the adventurers do not match";
	let groups = new Set(saved.groups.map((group) => group.id));
	let animas = new Set(saved.animas.map((anima) => anima.id));
	let isLost = saved.fallen.some(
		(one) => !groups.has(one.group) || one.visitor.group !== one.group || !animas.has(one.anima),
	);
	if (isLost) return "Somebody fell without a group or an ánima";
	return null;
}

/** Finds what is wrong with where things are, once the floor is built. */
function checkPlaces(saved: SavedGame, state: State): string | null {
	let { tiles, floors } = state.world;
	let isOpen = (at: Point) => isWalkable(tiles[tileOf(state, at)]);
	for (let place of floors.flatMap((floor) => [floor.arrival, floor.exit])) {
		let tile = tiles[tileOf(state, place)];
		if (tile?.ground !== "floor" || tile.piece)
			return "The entrance, some stairs or the core are covered";
	}
	if (new Set(saved.pieces.map((piece) => piece.tile)).size !== saved.pieces.length)
		return "Two pieces share a tile";
	if (saved.pieces.some((piece) => tiles[piece.tile]?.ground !== "floor"))
		return "A piece is inside the rock";
	let figures = [...saved.monsters, ...saved.adventurers];
	if (figures.some((one) => !isOpen(one) || !isOpen({ x: one.toX, y: one.toY })))
		return "A figure is inside the rock";
	if (figures.some((one) => Math.hypot(one.toX - one.x, one.toY - one.y) > 2))
		return "A figure walks too far at once";
	if ([...saved.belongings, ...saved.animas].some((one) => !isOpen(one)))
		return "Something lies inside the rock";
	return null;
}

/** Finds what is wrong with the size of the grid and with everything that points to a tile of it. */
function checkGrid(saved: SavedGame): string | null {
	let floors = floorsOf(saved);
	let tiles = rowsFor(floors.length) * FLOOR.size;
	if (saved.ground.length !== tiles) return "The floor is not whole";
	if (saved.groups.some((group) => group.seen.length !== tiles)) return "A group saw another place";
	for (let [index, floor] of floors.entries()) {
		let isInside = [floor.arrival, floor.exit].every(
			(place) => place.y >= floor.top && place.y < floor.top + floor.size,
		);
		let { top, size } = layOut(index);
		if (!isInside || floor.top !== top || floor.size !== size) return "A floor is out of its place";
	}
	let figures = [
		...saved.monsters,
		...saved.adventurers,
		...saved.fallen.map((one) => one.visitor),
	];
	let pointed = [
		...saved.pieces.map((piece) => piece.tile),
		...saved.fallen.map((one) => one.tile),
		...figures.map((one) => one.goal ?? 0),
		...saved.monsters.flatMap((one) => [one.post, one.home ?? 0]),
		...saved.monsters.map((one) => (one.nest ? one.nest.y * FLOOR.size + one.nest.x : 0)),
		...saved.adventurers.map((one) => one.job?.tile ?? 0),
		...saved.groups.flatMap((one) => [one.goal?.tile ?? 0, one.trap ?? 0, ...one.ignored]),
	];
	return pointed.every((tile) => tile < tiles) ? null : "Something points out of the dungeon";
}

/** Finds a floor that says it is joined and is not, or the other way round. */
function checkJoined(saved: SavedGame, state: State): string | null {
	let { floors, open } = state.world;
	let isTrue = floorsOf(saved).every((floor, index) => floors[index]?.joined === floor.joined);
	return isTrue && open === saved.open ? null : "The way to the core is not as it says";
}

/** The floors of a saved game; one from before there were several has the first, joined if it was open. */
function floorsOf(saved: SavedGame): Floor[] {
	return saved.floors.length > 0 ? saved.floors : [{ ...layOut(0), joined: saved.open }];
}

/** Finds the first thing about a saved game that the rules could never have left like that. */
function findFault(saved: SavedGame, state: State): string | null {
	if (saved.ether > saved.capacity) return "The core holds more than it can";
	let figures = [...saved.monsters, ...saved.adventurers];
	if (figures.some((one) => one.health === 0 || one.health > one.maxHealth))
		return "A figure has health it cannot have";
	return (
		checkIds(saved) ?? checkGroups(saved) ?? checkPlaces(saved, state) ?? checkJoined(saved, state)
	);
}

/** Builds the tiles again, and measures from them what was left out. */
function restoreFloor(state: State, saved: SavedGame): void {
	let { world } = state;
	let { tiles } = world;
	world.floors = floorsOf(saved).map((floor) => ({ ...floor, joined: false }));
	world.height = rowsFor(world.floors.length);
	while (tiles.length < saved.ground.length) tiles.push({ ground: "rock", piece: null });
	world.entrance = { ...(world.floors.at(0)?.arrival ?? world.entrance) };
	world.core = { ...(world.floors.at(-1)?.exit ?? world.core) };
	state.entrance = tileOf(state, world.entrance);
	state.core = tileOf(state, world.core);
	state.paths.grow(stairsOf(world.floors));
	for (let [index, tile] of tiles.entries())
		tile.ground = saved.ground[index] === GROUND.floor ? "floor" : "rock";
	for (let { tile: index, id, gold, rearm } of saved.pieces) {
		let tile = tiles[index];
		if (tile) tile.piece = { id, gold, rearm, space: 0, brood: null };
	}
	refreshFloor(state);
	world.capacity = saved.capacity;
	for (let { tile, brood } of saved.pieces) {
		let kept = tiles[tile]?.piece?.brood;
		if (kept && brood) Object.assign(kept, brood);
	}
}

/** Puts everything a checked game says back into the memory of the rules. */
function restoreState(saved: SavedGame): State {
	let state = createState(saved.seed);
	let groups = saved.groups.map((group): Band => ({
		...group,
		seen: Uint8Array.from(group.seen, Number),
	}));
	let fallen = new Map<string, Fallen>();
	for (let { anima, group, ...one } of saved.fallen) {
		let band = groups.find((each) => each.id === group);
		if (band) fallen.set(anima, { ...one, band });
	}
	let { step, ether, monsters, adventurers, animas, belongings, tally } = saved;
	Object.assign(state.world, {
		step,
		ether,
		monsters,
		adventurers,
		groups,
		animas,
		belongings,
		tally,
	} satisfies Partial<State["world"]>);
	restoreFloor(state, saved);
	let { counter, rivals, pressure, threshold, word, mourning, starved, spring, convert } = saved;
	return {
		...state,
		events: [],
		random: {
			arrivals: restoreRandom(saved.random.arrivals),
			groups: restoreRandom(saved.random.groups),
			monsters: restoreRandom(saved.random.monsters),
			blows: restoreRandom(saved.random.blows),
		},
		fallen,
		counter,
		rivals,
		pressure,
		threshold,
		word,
		mourning,
		starved,
		spring,
		convert,
	};
}

/** Reads a game back, or says what is wrong with it. */
export function loadState(data: unknown): Result<{ seed: string; state: State }, Error> {
	let parsed = s.parseSafe(SAVED_GAME, data);
	if (!parsed.success) return failure(new ValidationError(parsed.issues));
	let misplaced = checkGrid(parsed.value);
	if (misplaced) return failure(new ValidationError([{ message: misplaced }]));
	let state = restoreState(parsed.value);
	let fault = findFault(parsed.value, state);
	if (fault) return failure(new ValidationError([{ message: fault }]));
	return success({ seed: parsed.value.seed, state });
}
