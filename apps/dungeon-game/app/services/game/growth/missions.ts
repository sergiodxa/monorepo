/**
 * The mission each god asks for before a new level: when it is offered, where it happens and what waits
 * there. The plan of its floor comes whole from the seed, so it is the same however often it is asked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";
import type { Result } from "@sdxc/result";

import { createRandom } from "@sdxc/random";
import { failure, success } from "@sdxc/result";

import type { Attributes } from "../progress";
import type { FoeSpecies, GodId, Room, Side, Vector } from "../types";

import { ATTRIBUTES } from "../progress";

import type { GrowthProgress, MissionState } from "./types";

import { CHAMPION, FEATS, MISSION_FLOORS, MISSION_SCORE, ORDEAL, PREY } from "./balance";
import { firstFloorOf, levelOf } from "./layers";

/** Why something about a level could not be done. */
export type GrowthReason = "godless" | "locked" | "taken" | "not-won";

/** A step of the character's growth that did not happen, with the reason. */
export class GrowthError extends Error {
	/** What stood in the way. */
	readonly reason: GrowthReason;

	/** @param reason - What stood in the way. */
	constructor(reason: GrowthReason) {
		super(`The character could not grow: ${reason}`);
		this.name = "GrowthError";
		this.reason = reason;
	}
}

/** The mission of each god. */
export const MISSIONS = {
	tyr: "champion",
	neith: "prey",
	kagutsuchi: "ordeal",
} as const satisfies Record<GodId, string>;

/** A kind of mission. */
export type MissionKind = (typeof MISSIONS)[GodId];

/** How many foes have to fall to win each kind. */
export const MISSION_FOES: Readonly<Record<MissionKind, number>> = {
	champion: 1,
	prey: 1,
	ordeal: ORDEAL.foes,
};

/** Where the character stands with their god's mission, for the statue and the menus. */
export interface MissionStatus {
	/** `locked` lacks something, `offered` can be accepted or left for later. */
	state: "godless" | "locked" | "offered" | "taken" | "won";
	/** Whether one attribute of the current layer reached a D. */
	hasScore: boolean;
	/** The times the god's feat was done, up to the ones it takes. */
	feats: number;
	needed: number;
}

/** Reads where the mission stands. */
export function missionStatus(
	growth: GrowthProgress,
	attributes: Attributes,
	god: GodId | null,
): MissionStatus {
	let hasScore = ATTRIBUTES.some((name) => attributes[name] >= MISSION_SCORE);
	if (god === null) return { state: "godless", hasScore, feats: 0, needed: 0 };
	let needed = FEATS[god];
	let feats = Math.min(needed, growth.record.feats[god]);
	let offer = hasScore && feats >= needed ? ("offered" as const) : ("locked" as const);
	let { state } = growth.mission;
	return {
		state: state === "open" ? offer : state,
		hasScore,
		feats,
		needed,
	};
}

/**
 * The floor of a mission: the deepest one reached, kept inside the level's own stratum and away from its
 * city, its boss and the safe zones.
 */
export function missionFloor(level: number, deepest: number): number {
	let first = firstFloorOf(level);
	let floor = Math.min(first + MISSION_FLOORS.to, Math.max(first + MISSION_FLOORS.from, deepest));
	return floor % 5 === 0 ? floor - 1 : floor;
}

/**
 * Accepts the mission the god offers, which then waits on its floor for as long as it takes. Fails with
 * `godless`, `locked`, or `taken` when it was already accepted or won.
 */
export function takeMission(
	growth: GrowthProgress,
	{ attributes, deepest, god }: { attributes: Attributes; deepest: number; god: GodId | null },
): Result<GrowthProgress, GrowthError> {
	let { state } = missionStatus(growth, attributes, god);
	if (god === null) return failure(new GrowthError("godless"));
	if (state === "locked") return failure(new GrowthError("locked"));
	if (state !== "offered") return failure(new GrowthError("taken"));
	let { tries } = growth.mission;
	let floor = missionFloor(levelOf(growth), deepest);
	return success({ ...growth, mission: { state: "taken", tries, god, floor } });
}

/** A foe of a mission, measured against a plain one of its species on the same floor. */
export interface MissionFoe extends Vector {
	species: FoeSpecies;
	isStrong: boolean;
	/** Drawn in the colors of a rare one, so the prey can be told apart. */
	isRare: boolean;
	/** What multiplies the power, the protection and the life the floor gives it. */
	might: number;
	protection: number;
	life: number;
}

/** Tracks in a room, and the door they lead to. */
export interface Track extends Vector {
	room: number;
	leads: Side;
}

/** A place where the mission's foes wait, with the tracks that lead to it. */
export interface MissionStage {
	room: number;
	foes: MissionFoe[];
	/** Empty for any mission but the prey's. */
	tracks: Track[];
}

/** Everything a mission puts on its floor. */
export interface MissionPlan {
	kind: MissionKind;
	floor: number;
	/** Where it happens; the prey has another one for each time it gets away. */
	stages: MissionStage[];
}

/**
 * The species that make a good duel or a good hunt, from every stratum. They are plain names, matched
 * against the ones that live on the floor, so a mission works with whoever is there.
 */
const CASTING: Readonly<Record<"champion" | "prey", ReadonlyArray<string>>> = {
	champion: ["guard", "treant", "drowned", "golem", "wight", "skeleton"],
	prey: ["ice-wolf", "wolf", "spider", "crab", "salamander", "bat", "skeleton"],
};

/** The species of a mission's foe: a fitting one, or for an ordeal each of the floor's in turn. */
function cast(kind: MissionKind, species: ReadonlyArray<FoeSpecies>, index: number): FoeSpecies {
	let any = species[index % species.length] ?? "skeleton";
	if (kind === "ordeal") return any;
	let fitting = CASTING[kind].find((name) => species.some((one) => one === name));
	return species.find((one) => one === fitting) ?? any;
}

/** The size of a tile, and the space between two foes that wait together, in pixels. */
const GRID = { tile: 16, space: 40 } as const;

/** Free spots around the middle of a room, the closest first, each with space around it. */
function spotsIn({ tiles }: Room, count: number): Vector[] {
	let middle = { x: (tiles[0]!.length * GRID.tile) / 2, y: (tiles.length * GRID.tile) / 2 + 20 };
	let free = tiles.flatMap((row, y) =>
		row.split("").flatMap((tile, x) => {
			let isInside = x >= 3 && x < row.length - 3 && y >= 4 && y < tiles.length - 2;
			if (tile !== "." || !isInside) return [];
			return [{ x: x * GRID.tile + 8, y: y * GRID.tile + 12 }];
		}),
	);
	let distance = (spot: Vector) => Math.hypot(spot.x - middle.x, spot.y - middle.y);
	free.sort((a, b) => distance(a) - distance(b));
	for (let space = GRID.space; ; space -= 4) {
		let taken: Vector[] = [];
		for (let spot of free) {
			let isCrowded = taken.some((one) => Math.hypot(one.x - spot.x, one.y - spot.y) < space);
			if (taken.length < count && !isCrowded) taken.push(spot);
		}
		if (taken.length === count || space <= 0) return taken;
	}
}

/**
 * The rooms a mission can use, in a new order for each try. The hidden ones go first: past the rooms
 * beside the way in, and with a single door.
 */
function hidingPlaces(rooms: ReadonlyArray<Room>, random: SeededRandom): Room[] {
	let isEnd = (room: Room) => room.fixtures.some(({ kind }) => kind === "stairs-down");
	let free = rooms.filter((room) => room.id !== 0 && !isEnd(room));
	let places = free.length > 0 ? free : rooms.filter((room) => room.id !== 0);
	let score = (room: Room) =>
		(room.depth > 1 ? 2 : 0) + (Object.keys(room.doors).length === 1 ? 1 : 0);
	return random.shuffle(places).sort((a, b) => score(b) - score(a));
}

/** The tracks from one room to another, one in each room on the shortest way, each toward the next. */
export function tracksBetween(rooms: ReadonlyArray<Room>, from: number, to: number): Track[] {
	let ways = new Map<number, Track[]>([[from, []]]);
	for (let [id, way] of ways) {
		if (id === to) return way;
		let room = rooms[id]!;
		for (let [side, next] of Object.entries(room.doors) as [Side, number][]) {
			if (ways.has(next)) continue;
			ways.set(next, [...way, { room: id, leads: side, ...spotsIn(room, 1)[0]! }]);
		}
	}
	return [];
}

/** The foes of a mission in one of its rooms. */
function foesOf(kind: MissionKind, room: Room, species: ReadonlyArray<FoeSpecies>): MissionFoe[] {
	let stats = { champion: CHAMPION, prey: PREY, ordeal: ORDEAL }[kind];
	let { life, might, protection } = stats;
	return spotsIn(room, MISSION_FOES[kind]).map((spot, index) => ({
		...spot,
		species: cast(kind, species, index),
		isStrong: index === 0,
		isRare: kind === "prey",
		might,
		protection,
		life,
	}));
}

/**
 * What an accepted mission puts on its floor: replace the foes of each stage's room with the stage's own,
 * one stage at a time. Answers null for a mission that is not waiting on a floor.
 * @param species - The species that live on that floor.
 */
export function planMission(
	mission: MissionState,
	{
		rooms,
		seed,
		species,
	}: { rooms: ReadonlyArray<Room>; seed: number; species: ReadonlyArray<FoeSpecies> },
): MissionPlan | null {
	if (mission.state !== "taken") return null;
	let { floor, god, tries } = mission;
	let kind = MISSIONS[god];
	let random = createRandom(seed).derive(`mission-${floor}-${tries}`);
	let places = hidingPlaces(rooms, random).slice(0, kind === "prey" ? PREY.dens : 1);
	let from = 0;
	let stages = places.map((room): MissionStage => {
		let tracks = kind === "prey" ? tracksBetween(rooms, from, room.id) : [];
		from = room.id;
		return { room: room.id, foes: foesOf(kind, room, species), tracks };
	});
	return { kind, floor, stages };
}
