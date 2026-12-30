/**
 * Who waits in the rooms of the dungeon: the groups of the caves, what each kind of room gathers, and
 * where each foe of a group is placed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Trait } from "../foes/traits";
import type { Foe, FoeSpecies, Vector } from "../types";

import { DEPTH, TRAITS } from "../balance";
import { createFoe } from "../foes/create";
import { mindOf } from "../foes/mind";
import { pickTraits, traitsOn } from "../foes/traits";

import type { Cast, Party, RoomKind, RoomWorld, Stratum } from "./types";

import { BOSS, ROOMS, RULES } from "./balance";
import { BESIDE, TILE, isDeep } from "./geometry";

/** The space kept around each spot already taken, in pixels. */
const SPACING = 40;

/** The tries after which a spot in front of a door is good enough, and twice as many for any free one. */
const PATIENCE = 3000;

/**
 * A free spot to stand on, away from every door so nobody waits on top of one. The space around the
 * spots already taken shrinks with each try, so a crowded room always finds one.
 */
export function findSpot(
	tiles: ReadonlyArray<string>,
	taken: ReadonlyArray<Vector>,
	random: SeededRandom,
): Vector {
	for (let tries = 0; ; tries++) {
		let column = random.int(3, tiles[0]!.length - 4);
		let row = random.int(4, tiles.length - 3);
		let spot = { x: column * TILE + 8, y: row * TILE + 12 };
		let nearMiddle = Math.abs(column - 9.5) < 2 && (row < 6 || row > 8);
		let space = SPACING - Math.floor(tries / 40);
		let crowded = taken.some((other) => Math.hypot(other.x - spot.x, other.y - spot.y) < space);
		let isBlocked = nearMiddle && tries < PATIENCE;
		if (tiles[row]![column] === "." && !isBlocked && !crowded) return spot;
		if (tries < PATIENCE * 2) continue;
		let free = tiles.flatMap((line, y) =>
			Array.from(line).flatMap((sign, x) => (sign === "." && y > 2 ? [{ x, y }] : [])),
		);
		let { x, y } = random.pick(free);
		return { x: x * TILE + 8, y: y * TILE + 12 };
	}
}

/** The groups, so each floor down brings a new way of being attacked. */
const PARTIES: ReadonlyArray<Party> = [
	{ from: 1, species: ["skeleton"] },
	{ from: 1, species: ["skeleton", "skeleton"] },
	{ from: 1, species: ["skeleton", "archer"] },
	{ from: 2, species: ["bat", "bat", "bat"] },
	{ from: 3, species: ["guard"] },
	{ from: 3, species: ["skeleton", "bat", "bat"] },
	{ from: 4, species: ["guard", "archer"] },
	{ from: 4, species: ["skeleton", "archer", "archer"] },
	{ from: 5, species: ["bat", "bat", "bat", "bat"] },
	{ from: 5, species: ["guard", "skeleton", "skeleton"] },
	{ from: 7, species: ["guard", "guard", "archer"] },
	{ from: 7, species: ["guard", "bat", "bat", "archer"] },
];

/** How many of the latest groups a floor chooses from, so the first ones fade away. */
const PARTIES_AT_ONCE = 7;

/** The groups a floor chooses from. */
function partiesOf(floor: number): ReadonlyArray<Party> {
	return PARTIES.filter((party) => party.from <= floor).slice(-PARTIES_AT_ONCE);
}

/** The species that can wait on a floor, each once. */
export function speciesAt(floor: number): FoeSpecies[] {
	return [...new Set(partiesOf(floor).flatMap(({ species }) => species))];
}

/** The inhabitants of the caves, who fill any stratum nobody else was given for. */
export const CAVE_CAST: Cast = { partiesOf: (_, floor) => partiesOf(floor) };

/** How a group of a charted floor is placed: `last` is the room of the stairs down. */
interface Placing {
	floor: number;
	last: boolean;
	random: SeededRandom;
	tiles: string[];
}

/** The foes of a room: small groups next to the entrance, and a strong leader at the far end. */
export function populate(depth: number, { floor, last, random, tiles }: Placing): Foe[] {
	if (depth === 0) return [];
	let known = partiesOf(floor);
	let small = known.filter((party) => party.species.length <= 2);
	let { species } = random.pick(depth === 1 && small.length > 0 ? small : known);
	let taken: Vector[] = last ? Object.values(BESIDE) : [];
	return species.map((name, index) => {
		let spot = findSpot(tiles, taken, random);
		taken.push(spot);
		let chance = 0.1 + floor * DEPTH.strong;
		let strong = last ? index === 0 : depth >= 2 && random.bool(chance);
		return createFoe(index + 1, name, spot, { floor, strong, rare: random.bool(0.06) });
	});
}

/** The kinds of ground where anything can be left or wait. */
export const SAFE_GROUND = '.~"in';

/** The kinds of room where foes wait. */
const FIGHTS: ReadonlySet<RoomKind> = new Set<RoomKind>([
	"combat",
	"hazard",
	"nest",
	"champion",
	"stairs",
	"boss",
]);

/** Whether foes wait in a kind of room. */
export function isFight(kind: RoomKind): boolean {
	return FIGHTS.has(kind);
}

/** Who a room of a floor is filled with. */
interface Filling {
	floor: number;
	/** Steps from the entrance. */
	depth: number;
	cast: Cast;
	stratum: Stratum;
	random: SeededRandom;
	tiles: ReadonlyArray<string>;
	world: RoomWorld;
	/** The number of the room, which tells the champions of a floor apart. */
	id: number;
	/** Spots that stay free. */
	taken: ReadonlyArray<Vector>;
}

/** The species that wait in a room, by what the room is for. */
function gather({ cast, depth, floor, random, stratum, world }: Filling): FoeSpecies[] {
	let { boss, kind } = world;
	if (kind === "nest" && cast.nestOf !== undefined) {
		return cast.nestOf(stratum, floor, random).slice(0, ROOMS.nest.most);
	}
	if (kind === "champion" && cast.championOf !== undefined) {
		return cast.championOf(stratum, floor, random).slice(0, 1);
	}
	if (boss !== null && cast.bossPartyOf !== undefined) {
		return cast.bossPartyOf(boss.stratum).slice(1, 1 + BOSS.minions);
	}
	let parties = cast.partiesOf(stratum, floor);
	let small = parties.filter(({ species }) => species.length <= 2);
	let group = [...random.pick(depth === 1 && small.length > 0 ? small : parties).species];
	if (kind === "champion") return group.slice(0, 1);
	if (boss !== null) return group.slice(0, BOSS.minions);
	if (kind !== "nest") return group;
	while (group.length < ROOMS.nest.foes) group.push(...random.pick(parties).species);
	return group.slice(0, ROOMS.nest.most);
}

/**
 * The foes of a room on the day the stream was opened for. A leader waits by the stairs unless a boss
 * does, a champion that protects others has company, and some hide in the undergrowth.
 */
export function fill(filling: Filling): Foe[] {
	let { cast, depth, floor, random, stratum, taken, tiles, world } = filling;
	if (!isFight(world.kind)) return [];
	let { harshness, kind } = world;
	let free = maskOf(tiles, world.ground, SAFE_GROUND);
	let bushes = maskOf(tiles, world.ground, '"');
	let used = [...taken];
	/** Where a species waits: the ground it lives in when there is enough, or anywhere. */
	function homeOf(species: FoeSpecies): string[] {
		let habitat = cast.habitatOf?.(species) ?? ".";
		if (habitat === ".") return free;
		let home = maskOf(tiles, world.ground, habitat);
		return hasSpots(home) ? home : free;
	}
	let isLed = kind === "champion" || kind === "stairs" || (kind === "boss" && world.boss === null);
	let foes = gather(filling).map((name, index) => {
		let hides = hasSpots(bushes) && random.bool(RULES.ambush.least + RULES.ambush.more * harshness);
		let spot = findSpot(hides ? bushes : homeOf(name), used, random);
		used.push(spot);
		let chance = 0.1 + floor * DEPTH.strong;
		let strong = isLed ? index === 0 : depth >= 2 && random.bool(chance);
		let foe = createFoe(index + 1, name, spot, { floor, strong, rare: random.bool(0.06) });
		return foe;
	});
	let [champion] = foes;
	if (kind !== "champion" || champion === undefined) return foes;
	/** A stream of its own, so the rest of the floor stays as it is whatever its champion has. */
	let own = random.derive(`champion-${filling.id}`);
	crown(champion, pickTraits(own, champion.species, traitsOn(floor)));
	if (champion.traits?.includes("ward") !== true) return foes;
	let others = cast.partiesOf(stratum, floor).flatMap(({ species }) => species);
	for (let index = 0; index < TRAITS.ward.company; index++) {
		let name = own.pick(others);
		let spot = findSpot(homeOf(name), used, own);
		used.push(spot);
		foes.push(createFoe(foes.length + 1, name, spot, { floor }));
	}
	return foes;
}

/** Makes a champion of a foe: more wounds than any strong one, enough for its traits to be seen at work. */
export function crown(foe: Foe, traits: ReadonlyArray<Trait>): void {
	foe.life += traits.length > 0 ? TRAITS.wounds.traits : TRAITS.wounds.plain;
	mindOf(foe).whole = foe.life;
	if (traits.length > 0) foe.traits = traits;
}

/** The tile in the middle of a room, or the closest one with floor where its outline has rock there. */
function middleOf(tiles: ReadonlyArray<string>, ground: ReadonlyArray<string>): number {
	let columns = tiles[0]!.length;
	let middle = { x: columns / 2, y: tiles.length / 2 };
	if (tiles[middle.y]![middle.x] !== "#") return middle.y * columns + middle.x;
	let away = (at: number) =>
		Math.hypot((at % columns) - middle.x, Math.floor(at / columns) - middle.y);
	let signs = Array.from(ground.join(""));
	return Array.from(tiles.join(""))
		.flatMap((sign, at) => (sign === "." && isDry(signs[at]!) ? [at] : []))
		.reduce((best, at) => (away(at) < away(best) ? at : best));
}

/**
 * The tiles of a room where only some kinds of ground are left to stand on, among those
 * reached from its middle without stepping on a spike.
 */
export function maskOf(
	tiles: ReadonlyArray<string>,
	ground: ReadonlyArray<string>,
	allowed: string,
): string[] {
	let columns = tiles[0]!.length;
	let middle = middleOf(tiles, ground);
	let reached = new Set([middle]);
	for (let tile of reached) {
		for (let next of [tile - 1, tile + 1, tile - columns, tile + columns]) {
			let [column, row] = [next % columns, Math.floor(next / columns)];
			if (tiles[row]?.[column] === "." && isDry(ground[row]![column]!)) reached.add(next);
		}
	}
	return tiles.map((row, y) =>
		Array.from(row, (_, x) => {
			let isFree = reached.has(y * columns + x) && allowed.includes(ground[y]![x]!);
			return isFree ? "." : "x";
		}).join(""),
	);
}

/** Whether a kind of ground is walked on without being hurt or stopped. */
function isDry(ground: string): boolean {
	return ground !== "^" && !isDeep(ground);
}

/** The fewest tiles of a kind of ground a whole group finds room in. */
const ROOMY = 12;

/** Whether a masked room has enough free tiles away from its walls to look for a spot in them. */
export function hasSpots(tiles: ReadonlyArray<string>): boolean {
	let inner = tiles.slice(4, -2).map((row) => row.slice(3, -3));
	return inner.join("").replaceAll("x", "").length >= ROOMY;
}
