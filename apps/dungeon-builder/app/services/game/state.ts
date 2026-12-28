/**
 * Everything the simulation remembers. The world is the part a player sees; the figures and the groups in it
 * carry a few more fields, which decide what they do next.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type {
	Adventurer,
	Anima,
	Belongings,
	ClassId,
	Floor,
	GameEvent,
	Group,
	Monster,
	Point,
	Tally,
	Tile,
} from "./types";

import { ARRIVAL, CORE, FLOOR, WORD } from "./balance";
import { layOut } from "./depth";
import { Paths } from "./paths";
import { STEPS_PER_SECOND } from "./types";

/** What moving and fighting need to know about any figure. */
export interface Body {
	/** The number in its id, which spreads decisions over different steps. */
	seq: number;
	/** The point it walks to, always in its own tile or in one beside it. */
	toX: number;
	toY: number;
	/** The tile it wants to reach, if any, and how many steps before it is close enough. */
	goal: number | null;
	near: number;
	/** Steps until it can strike again. */
	cooldown: number;
	/** Steps until the blow under way lands, and who it is for. */
	windup: number;
	aim: string | null;
	/** Steps its pose is kept for, whatever it does. */
	lock: number;
	/** Who it is fighting. */
	foe: string | null;
}

/** A monster with what it has in mind. */
export interface Guard extends Monster, Body {
	/** The tile it was summoned on, where it goes back to. */
	post: number;
	/** The nest it heals at, or null when none is close. */
	home: number | null;
	/** Steps until it strolls again. */
	stroll: number;
	/** Steps until the nest heals it again. */
	mending: number;
}

/** Something that takes an adventurer a while to do, standing next to it. */
export interface Job {
	kind: "steal" | "disarm" | "revive" | "drain";
	tile: number;
	/** The belongings or the ánima it is about. */
	about: string | null;
}

/** An adventurer with what they have in mind. */
export interface Visitor extends Adventurer, Body {
	kills: number;
	job: Job | null;
	/** Steps spent on the job. */
	worked: number;
	/** Steps until a cleric can heal, and until they can bring somebody back. */
	mend: number;
	rite: number;
	/** They took all the éter they can hold. */
	sated: boolean;
}

/** A group with what it knows and wants. */
export interface Band extends Group {
	/** How many came in. */
	size: number;
	since: number;
	/** The tiles they have seen. */
	seen: Uint8Array;
	/** Where they are going, and why. */
	goal: {
		kind: "chest" | "belongings" | "core" | "look";
		tile: number;
		about: string | null;
	} | null;
	/** Who takes the treasure they are going for. */
	taker: string | null;
	/** The trap ahead a thief is dealing with, and until which step the others wait. */
	trap: number | null;
	trapUntil: number;
	/** Traps they gave up on. */
	ignored: number[];
	/** How much wounds scare them; 1 is usual. */
	nerve: number;
	/** How directly they head for the core; below zero they look into every corner first. */
	aim: number;
	escaped: number;
	killed: number;
	gold: number;
	drained: number;
}

/** Somebody who can still be brought back. */
export interface Fallen {
	visitor: Visitor;
	band: Band;
	tile: number;
	left: string[];
}

/** Somebody who got out alive and may return. */
export interface Rival {
	name: string;
	class: ClassId;
	level: number;
	kills: number;
	escapes: number;
	/** The step from which they are ready to come back. */
	ready: number;
}

/** The world as the rules write it. */
export interface Live {
	width: number;
	height: number;
	step: number;
	ether: number;
	capacity: number;
	open: boolean;
	entrance: Point;
	core: Point;
	floors: Floor[];
	tiles: Tile[];
	monsters: Guard[];
	adventurers: Visitor[];
	groups: Band[];
	animas: Anima[];
	belongings: Belongings[];
	tally: Tally;
}

/** One game under way. */
export interface State {
	world: Live;
	paths: Paths;
	events: GameEvent[];
	/** Separate streams, so a longer fight does not change who comes next. */
	random: Record<"arrivals" | "groups" | "monsters" | "blows", SeededRandom>;
	/** The tiles of the entrance and the core. */
	entrance: number;
	core: number;
	/** Where each kind of piece is, kept up to date with the tiles. */
	chests: number[];
	nests: number[];
	traps: number[];
	/** The last number given to an id. */
	counter: number;
	/** By the id of their ánima. */
	fallen: Map<string, Fallen>;
	rivals: Rival[];
	/** How close the next group is, from 0 to the luck drawn for it. */
	pressure: number;
	threshold: number;
	/** From 0, nobody gets out to tell, to 1, somebody always does. */
	word: number;
	/** How many died lately, which calls clerics. */
	mourning: number;
	/** The core was drained to nothing and has not recovered. */
	starved: boolean;
	/** Steps until the spring gives, and until the core turns another ánima. */
	spring: number;
	convert: number;
}

/** Turns seconds into whole steps. */
export function steps(seconds: number): number {
	return Math.round(seconds * STEPS_PER_SECOND);
}

/** A floor of solid rock with nothing on it but its entrance and its core. */
export function createState(seed: string): State {
	let { size, entrance, core } = FLOOR;
	let tiles = Array.from({ length: size * size }, (): Tile => ({ ground: "rock", piece: null }));
	let entranceTile = entrance.y * size + entrance.x;
	let coreTile = core.y * size + core.x;
	tiles[entranceTile] = { ground: "floor", piece: null };
	tiles[coreTile] = { ground: "floor", piece: null };
	let random = createRandom(seed);
	let arrivals = random.derive("arrivals");
	return {
		world: {
			width: size,
			height: size,
			step: 0,
			ether: CORE.start,
			capacity: CORE.capacity,
			open: false,
			entrance: { ...entrance },
			core: { ...core },
			floors: [layOut(0)],
			tiles,
			monsters: [],
			adventurers: [],
			groups: [],
			animas: [],
			belongings: [],
			tally: { groups: 0, killed: 0, escaped: 0, stolen: 0, drained: 0, lost: 0 },
		},
		paths: new Paths(tiles, size),
		events: [],
		random: {
			arrivals,
			groups: random.derive("groups"),
			monsters: random.derive("monsters"),
			blows: random.derive("blows"),
		},
		entrance: entranceTile,
		core: coreTile,
		chests: [],
		nests: [],
		traps: [],
		counter: 0,
		fallen: new Map(),
		rivals: [],
		pressure: 0,
		threshold: arrivals.float(ARRIVAL.firstLeast, ARRIVAL.firstMost) / ARRIVAL.every,
		word: WORD.start,
		mourning: 0,
		starved: false,
		spring: steps(CORE.spring),
		convert: 0,
	};
}

/** The next number for an id. Ids count up, so the same game always gives the same ones. */
export function nextNumber(state: State): number {
	state.counter += 1;
	return state.counter;
}

/** The tile a point is in. */
export function tileOf(state: State, point: Point): number {
	return Math.floor(point.y) * state.world.width + Math.floor(point.x);
}

/** The middle of a tile. */
export function centerOf(state: State, tile: number): Point {
	return { x: (tile % state.world.width) + 0.5, y: Math.floor(tile / state.world.width) + 0.5 };
}

/** The group an adventurer came in with, as long as any of it is inside. */
export function bandOf(state: State, visitor: Visitor): Band | undefined {
	return state.world.groups.find((band) => band.id === visitor.group);
}

/** The members of a group who are alive and inside. */
export function membersOf(state: State, band: Band): Visitor[] {
	return state.world.adventurers.filter((visitor) => visitor.group === band.id);
}

/** Every figure on the floor. */
export function bodies(state: State): Array<Guard | Visitor> {
	return [...state.world.monsters, ...state.world.adventurers];
}

/** Whether a figure is a monster. */
export function isGuard(figure: Guard | Visitor): figure is Guard {
	return "species" in figure;
}

/** A fresh mind for a figure that stands on a point. */
export function createBody(seq: number, at: Point): Body {
	return {
		seq,
		toX: at.x,
		toY: at.y,
		goal: null,
		near: 0,
		cooldown: 0,
		windup: 0,
		aim: null,
		lock: 0,
		foe: null,
	};
}

/** Adds éter to the core, up to what it holds, and answers how much fit. */
export function gainEther(state: State, amount: number): number {
	let { world } = state;
	let fits = Math.min(amount, world.capacity - world.ether);
	world.ether += fits;
	return fits;
}
