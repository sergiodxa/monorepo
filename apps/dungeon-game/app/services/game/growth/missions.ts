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

import { SPECIES } from "../foes/species";
import { ATTRIBUTES } from "../progress";
import { monsterOf } from "../styles/monsters";
import { isSolid } from "../world/geometry";
import { withoutHall } from "../world/halls";

import type { FeatName, GrowthProgress, MissionState, Trip } from "./types";

import {
	ANVIL,
	BOUT,
	BREEZE,
	CHAMPION,
	CLUSTER,
	CROSSROADS,
	ESCAPADE,
	FIELD,
	FLOOD,
	GIANT,
	MISSION_FLOORS,
	MISSION_SCORE,
	ORDEAL,
	OMEN,
	PACK,
	PREY,
	PROXY,
	REAPING,
	SCRIPT,
	SIEGE,
	THEFT,
	VIGIL,
} from "./balance";
import { amountOf, featAsked } from "./feats";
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
	athena: "siege",
	thor: "giant",
	hermes: "theft",
	pollux: "bout",
	skadi: "crossing",
	illapa: "cluster",
	hecate: "crossroads",
	shu: "breeze",
	pachamama: "field",
	amaterasu: "vigil",
	morrigan: "omen",
	hades: "proxy",
	ogun: "reaping",
	cernunnos: "pack",
	odin: "script",
	loki: "escapade",
	hephaestus: "anvil",
	poseidon: "flood",
} as const satisfies Record<GodId, string>;

/** The missions only the character's own hands and spells can win, which an ally would spoil by helping. */
const ALONE: ReadonlySet<string> = new Set(["bout", "cluster", "reaping", "script"]);

/** Whether a foe is one the allies leave to the character while the mission it is part of goes on. */
export function isLeftToHero(
	{ progress: { god }, trip }: { progress: { god: GodId | null }; trip: Pick<Trip, "attempt"> },
	foe: { isMission?: boolean },
): boolean {
	return (
		foe.isMission === true && trip.attempt !== null && god !== null && ALONE.has(MISSIONS[god])
	);
}

/** The missions the character has to reach somebody unnoticed in, which an ally would spoil by starting a fight. */
const QUIET: ReadonlySet<string> = new Set(["prey", "theft"]);

/** Whether a room holds those the character has to reach unnoticed, so the allies wait for the fight to start. */
export function isKeptQuiet(
	god: GodId | null,
	{ foes }: { foes: ReadonlyArray<{ isMission?: boolean }> },
): boolean {
	return (
		god !== null && QUIET.has(MISSIONS[god]) && foes.some(({ isMission }) => isMission === true)
	);
}

/** Whether a foe is one the allies have to beat with no help from the character. */
export function isLeftToAllies(god: GodId | null, foe: { isMission?: boolean }): boolean {
	return foe.isMission === true && god !== null && MISSIONS[god] === "proxy";
}

/** A kind of mission. */
export type MissionKind = (typeof MISSIONS)[GodId];

/** The missions that go from one end of their floor to the other, and so wait in no room of it. */
const CROSSINGS = ["crossing", "escapade"] as const satisfies ReadonlyArray<MissionKind>;

/** A kind of mission that waits in some room. */
type StagedKind = Exclude<MissionKind, (typeof CROSSINGS)[number]>;

/** Whether a kind of mission is to go from the way in to the stairs down. */
function isAcross(kind: MissionKind): kind is (typeof CROSSINGS)[number] {
	return CROSSINGS.some((one) => one === kind);
}

/** Whether a god's mission is to go from the way in to the stairs down, with every door open. */
export function isCrossing(god: GodId): boolean {
	return isAcross(MISSIONS[god]);
}

/** How many foes have to fall to win each kind; 1 for the ones won some other way. */
export const MISSION_FOES: Readonly<Record<MissionKind, number>> = {
	champion: 1,
	prey: 1,
	ordeal: ORDEAL.foes,
	siege: SIEGE.waves.reduce((sum, foes) => sum + foes, 0),
	giant: 1,
	theft: 1,
	bout: BOUT.foes,
	crossing: 1,
	cluster: CLUSTER.foes,
	crossroads: CROSSROADS.foes,
	breeze: BREEZE.foes,
	field: FIELD.waves.reduce((sum, foes) => sum + foes, 0),
	vigil: VIGIL.foes,
	omen: 1,
	proxy: PROXY.foes,
	reaping: REAPING.foes,
	pack: PACK.foes,
	script: SCRIPT.foes,
	escapade: ESCAPADE.foes,
	anvil: 1,
	flood: FLOOD.foes,
};

/** Where the character stands with their god's mission, for the statue and the menus. */
export interface MissionStatus {
	/** `locked` lacks something, `offered` can be accepted or left for later. */
	state: "godless" | "locked" | "offered" | "taken" | "won";
	/** Whether one attribute of the current layer reached a D. */
	hasScore: boolean;
	/** The feat the god asks for on this level, or null without a god. */
	feat: FeatName | null;
	/** The times it was done, up to the ones it takes. */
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
	if (god === null) return { state: "godless", hasScore, feat: null, feats: 0, needed: 0 };
	let feat = featAsked(growth, god);
	let needed = amountOf(god, feat);
	let feats = Math.min(needed, growth.record.feats[god]);
	let offer = hasScore && feats >= needed ? ("offered" as const) : ("locked" as const);
	let { state } = growth.mission;
	return {
		state: state === "open" ? offer : state,
		hasScore,
		feat,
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
	/** Whether it is drawn far larger than any other. */
	isGiant?: boolean;
	/** Whether it carries no shield, for a group that has to fall at once. */
	isBare?: boolean;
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
	/** What has to be stolen from the foes, and where it lies. */
	prize?: Vector;
	/** The middle of the ground to defend. */
	field?: Vector;
}

/** Everything a mission puts on its floor. */
export interface MissionPlan {
	kind: MissionKind;
	floor: number;
	/**
	 * Where it happens, one after another: the prey has one for each time it gets away, and a siege one for
	 * each wave, after the empty ground when there is one to defend. A crossing has none, since it happens on the whole floor.
	 */
	stages: MissionStage[];
}

/** Species that walk, hide nowhere and carry no shield, from every stratum. */
const UPRIGHT = [
	"skeleton",
	"goblin",
	"drowned",
	"imp",
	"wight",
	"ice-wolf",
	"wolf",
	"hunter",
] as const;

/**
 * The species that make a good duel or a good hunt, from every stratum. They are plain names, matched
 * against the ones that live on the floor, so a mission works with whoever is there. The ones a single
 * swing has to reach all walk up to the character.
 */
const CASTING: Readonly<Partial<Record<MissionKind, ReadonlyArray<string>>>> = {
	giant: ["golem", "treant", "wight", "crab", "guard", "drowned", "skeleton"],
	theft: [...UPRIGHT],
	cluster: [...UPRIGHT],
	crossroads: [...UPRIGHT],
	reaping: ["skeleton", "goblin", "drowned", "imp", "ice-wolf", "wolf", "treant", "spider"],
	breeze: [...UPRIGHT],
	field: [...UPRIGHT],
	proxy: [...UPRIGHT],
	pack: [...UPRIGHT],
	script: [...UPRIGHT],
	flood: [...UPRIGHT],
	omen: ["guard", "treant", "golem", "crab", "wight", "skeleton"],
	anvil: ["guard", "golem", "crab", "treant", "wight", "drowned", "skeleton"],
	champion: ["guard", "treant", "drowned", "golem", "wight", "skeleton"],
	prey: ["ice-wolf", "wolf", "spider", "crab", "salamander", "bat", "skeleton"],
};

/** The species that got up after dying, from every stratum where some did. */
const UNDEAD: ReadonlySet<FoeSpecies> = new Set<FoeSpecies>([
	"skeleton",
	"archer",
	"drowned",
	"smith-shade",
	"fallen",
	"wight",
]);

/** Who fills a room of undead where none lives, as in the forest. */
const RESTLESS: ReadonlyArray<FoeSpecies> = ["skeleton", "archer"];

/** The undead of a floor, or the ones who come from the caves when it has none. */
function undeadOf(species: ReadonlyArray<FoeSpecies>): ReadonlyArray<FoeSpecies> {
	let own = species.filter((one) => UNDEAD.has(one) || monsterOf(one)?.isUndead === true);
	return own.length > 0 ? own : RESTLESS;
}

/** Whether a monster of a style says it is good for a kind of mission. */
function fits(species: FoeSpecies, kind: MissionKind): boolean {
	let missions = monsterOf(species)?.missions ?? [];
	let isForUpright = CASTING[kind]?.includes(UPRIGHT[0]) === true && missions.includes("upright");
	return missions.includes(kind) || isForUpright;
}

/** Whether a species waits in plain sight, so whoever looks for it in a room finds it. */
function isInSight(species: FoeSpecies): boolean {
	let { hides, role } = SPECIES[species];
	return hides !== true && role !== "ambusher";
}

/**
 * The species of a mission's foe: a fitting one, or each of the floor's in turn when any will do, those in plain sight
 * before any that hides.
 */
function cast(kind: MissionKind, species: ReadonlyArray<FoeSpecies>, index: number): FoeSpecies {
	let seen = species.filter(isInSight);
	let folk = seen.length > 0 ? seen : species;
	let any = folk[index % folk.length] ?? "skeleton";
	let fitting = CASTING[kind]?.find((name) => species.some((one) => one === name));
	return species.find((one) => one === fitting) ?? species.find((one) => fits(one, kind)) ?? any;
}

/** The space that leaves every free tile of a room a spot, in pixels. */
const TILE_GAP = 1;

/** The size of a tile, and the space between two foes that wait together, in pixels. */
const GRID = { tile: 16, space: 40 } as const;

/** The middle of a room, a little toward the viewer. */
function middleOf({ tiles }: Room): Vector {
	return { x: (tiles[0]!.length * GRID.tile) / 2, y: (tiles.length * GRID.tile) / 2 + 20 };
}

/**
 * Free spots around a point of a room, its middle at first, the closest first, each with space around it. They are
 * all on ground to stand on, since whoever waits in deep water or lava could never leave it.
 */
function spotsIn(
	room: Room,
	count: number,
	apart: number = GRID.space,
	middle: Vector = middleOf(room),
): Vector[] {
	let { tiles } = room;
	let free = tiles.flatMap((row, y) =>
		row.split("").flatMap((tile, x) => {
			let isInside = x >= 3 && x < row.length - 3 && y >= 4 && y < tiles.length - 2;
			let spot = { x: x * GRID.tile + 8, y: y * GRID.tile + 12 };
			return tile === "." && isInside && !isSolid(room, spot.x, spot.y) ? [spot] : [];
		}),
	);
	let distance = (spot: Vector) => Math.hypot(spot.x - middle.x, spot.y - middle.y);
	free.sort((a, b) => distance(a) - distance(b));
	for (let space = apart; ; space -= 4) {
		let taken: Vector[] = [];
		for (let spot of free) {
			let isCrowded = taken.some((one) => Math.hypot(one.x - spot.x, one.y - spot.y) < space);
			if (taken.length < count && !isCrowded) taken.push(spot);
		}
		if (taken.length === count || count === Infinity || space <= 0) return taken;
	}
}

/**
 * Spots for a group that waits close together. Where rock takes the middle of the room they gather beside the
 * first of them, so one blow can still reach them all.
 */
function closeSpotsIn(room: Room, count: number, apart: number): Vector[] {
	let spots = spotsIn(room, count, apart);
	let widest = Math.max(
		...spots.flatMap((a) => spots.map((b) => Math.hypot(a.x - b.x, a.y - b.y))),
	);
	return widest > apart * (count - 1) ? spotsIn(room, count, apart, spots[0]) : spots;
}

/** How far from the character a new wave comes in, in pixels. */
const FAR = 76;

/** Spots of a room for some foes to come in at, away from the character; the furthest ones when none is far. */
export function spotsAwayFrom(room: Room, { x, y }: Vector, count: number): Vector[] {
	let away = (spot: Vector) => Math.hypot(spot.x - x, spot.y - y);
	let free = spotsIn(room, Infinity, TILE_GAP).sort((a, b) => away(a) - away(b));
	let far = free.filter((spot) => away(spot) >= FAR);
	let from = far.length >= count ? far : free.slice(-count * 3);
	let chosen: Vector[] = [];
	for (let space = GRID.space; chosen.length < count && space >= 0; space -= 8) {
		chosen = [];
		for (let spot of from) {
			let isApart = chosen.every((one) => Math.hypot(one.x - spot.x, one.y - spot.y) >= space);
			if (chosen.length < count && isApart) chosen.push(spot);
		}
	}
	return chosen;
}

/**
 * The rooms a mission can use, in a new order for each try. The hidden ones go first: past the rooms
 * beside the way in, and with a single door.
 */
function hidingPlaces(rooms: ReadonlyArray<Room>, random: SeededRandom): Room[] {
	let isEnd = (room: Room) => room.fixtures.some(({ kind }) => kind === "stairs-down");
	let others = withoutHall(rooms).filter(({ id }) => id !== 0);
	let free = others.filter((room) => !isEnd(room));
	let places = free.length > 0 ? free : others;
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

/** What the foes of each mission multiply. */
const STATS: Readonly<
	Record<StagedKind, { readonly life: number; readonly might: number; readonly protection: number }>
> = {
	champion: CHAMPION,
	prey: PREY,
	ordeal: ORDEAL,
	siege: SIEGE,
	giant: GIANT,
	theft: THEFT,
	bout: BOUT,
	cluster: CLUSTER,
	crossroads: CROSSROADS,
	breeze: BREEZE,
	field: FIELD,
	vigil: VIGIL,
	omen: OMEN,
	proxy: PROXY,
	reaping: REAPING,
	pack: PACK,
	script: SCRIPT,
	anvil: ANVIL,
	flood: FLOOD,
};

/** The missions whose first foe is a strong one. */
const STRONG_FIRST: ReadonlySet<MissionKind> = new Set<MissionKind>([
	"champion",
	"anvil",
	"omen",
	"prey",
	"ordeal",
	"giant",
	"bout",
]);

/** The groups that wait close together and without shields, by the space between two of them, in pixels. */
const CROWDED: Readonly<Partial<Record<MissionKind, number>>> = {
	cluster: CLUSTER.space,
	reaping: REAPING.space,
};

/** The foes of a mission at some places of a room. */
function foesAt(
	kind: StagedKind,
	spots: ReadonlyArray<Vector>,
	species: ReadonlyArray<FoeSpecies>,
): MissionFoe[] {
	let { life, might, protection } = STATS[kind];
	return spots.map((spot, index) => ({
		...spot,
		species: cast(kind, species, index),
		isStrong: index === 0 && STRONG_FIRST.has(kind),
		isRare: kind === "prey",
		...(kind === "giant" ? { isGiant: true } : {}),
		...(kind in CROWDED ? { isBare: true } : {}),
		might,
		protection,
		life,
	}));
}

/** The foes of each wave, in the missions that bring some. */
export const WAVES = { siege: SIEGE.waves, field: FIELD.waves } as const;

/** The waves of a mission, each of them all over the room, and the last one behind a strong foe. */
function wavesIn(
	kind: keyof typeof WAVES,
	room: Room,
	species: ReadonlyArray<FoeSpecies>,
): MissionStage[] {
	let waves = WAVES[kind];
	let spots = spotsIn(room, Math.max(...waves), GRID.space * 2);
	return waves.map((count, wave) => {
		let foes = foesAt(kind, spots.slice(0, count), species);
		let isLast = wave === waves.length - 1;
		return {
			room: room.id,
			tracks: [],
			foes: foes.map((foe, index) => ({ ...foe, isStrong: isLast && index === 0 })),
		};
	});
}

/** The ground to defend, empty until the character steps on it, and then the waves that come for it. */
function fieldIn(room: Room, species: ReadonlyArray<FoeSpecies>): MissionStage[] {
	let [field] = spotsIn(room, 1);
	return [
		{ room: room.id, foes: [], tracks: [], field: field! },
		...wavesIn("field", room, species),
	];
}

/** The prize in the middle of a room, and its guards around it. */
function guardedIn(room: Room, species: ReadonlyArray<FoeSpecies>): MissionStage {
	let [prize] = spotsIn(room, 1);
	let away = (spot: Vector) => Math.hypot(spot.x - prize!.x, spot.y - prize!.y);
	let around = spotsIn(room, Infinity, TILE_GAP).filter((spot) => away(spot) >= THEFT.around);
	let spots: Vector[] = [];
	for (let space = THEFT.around * 1.5; spots.length < THEFT.guards && space > 0; space -= 4) {
		spots = [];
		for (let spot of around) {
			let isApart = spots.every(({ x, y }) => Math.hypot(x - spot.x, y - spot.y) >= space);
			if (spots.length < THEFT.guards && isApart) spots.push(spot);
		}
	}
	return { room: room.id, foes: foesAt("theft", spots, species), tracks: [], prize: prize! };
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
	if (isAcross(kind)) return { kind, floor, stages: [] };
	let places = hidingPlaces(rooms, random).slice(0, kind === "prey" ? PREY.dens : 1);
	if (kind === "siege") return { kind, floor, stages: wavesIn(kind, places[0]!, species) };
	if (kind === "field") return { kind, floor, stages: fieldIn(places[0]!, species) };
	if (kind === "theft") return { kind, floor, stages: [guardedIn(places[0]!, species)] };
	let folk = kind === "vigil" ? undeadOf(species) : species;
	let apart = CROWDED[kind];
	let from = 0;
	let stages = places.map((room): MissionStage => {
		let tracks = kind === "prey" ? tracksBetween(rooms, from, room.id) : [];
		from = room.id;
		let count = MISSION_FOES[kind];
		let spots = apart === undefined ? spotsIn(room, count) : closeSpotsIn(room, count, apart);
		return { room: room.id, foes: foesAt(kind, spots, folk), tracks };
	});
	return { kind, floor, stages };
}
