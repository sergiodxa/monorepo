/**
 * The numbers that decide how the dungeon plays, gathered in one place so playtesting changes them here.
 * Times are seconds, distances are tiles along the dug way, speeds are tiles each second, and éter and gold
 * are whole amounts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ClassId, PieceId, SpeciesId } from "./types";

/** The floor: its side in tiles, and where people come in and the core stands. */
export const FLOOR = { size: 24, entrance: { x: 0, y: 12 }, core: { x: 18, y: 12 } } as const;

/**
 * The floors below the first: the rows of rock between two, more than any blow or spell reaches, and where
 * the stairs and the core go on each, from its own corner. They swap sides from one floor to the next.
 */
export const DEEPER = {
	gap: 6,
	ends: {
		odd: { arrival: { x: 22, y: 12 }, exit: { x: 4, y: 12 } },
		even: { arrival: { x: 1, y: 12 }, exit: { x: 19, y: 12 } },
	},
	/** Éter the second floor costs, and what each one after it adds. */
	cost: 150,
	costEach: 100,
	/** What each joined floor below the first adds: éter the core holds, and shares of the spring and of an ánima. */
	capacity: 200,
	spring: 0.12,
	anima: 0.4,
	/** Levels each joined floor below the first adds to those who come, and seconds more before they tire. */
	level: 1.6,
	tires: 45,
} as const;

/** The core: the éter it starts with, the most it holds, and the seconds between two gifts of the spring. */
export const CORE = { start: 200, capacity: 500, spring: 3.5 } as const;

/** Éter each dug tile costs. Filling one back is free. */
export const DIG_COST = 1;

/** Share of the cost given back for a piece the player takes away. */
export const REMOVE_SHARE = 0.5;

/** Éter each piece costs. */
export const PIECE_COST: Readonly<Record<PieceId, number>> = {
	chest: 15,
	nest: 20,
	spikes: 8,
	sticky: 6,
};

/**
 * A chest: the gold a new one holds, how far its gold is noticed from, and what each tile of its room
 * adds to that distance and to its share of the bait.
 */
export const CHEST = { gold: 50, scent: 4, scentEach: 0.4, farthest: 14, baitEach: 0.04 } as const;

/**
 * A nest: health it gives each second, how far around it is defended, how far from it a monster may have
 * its post, and what each tile of its room adds to the first two.
 */
export const NEST = {
	heal: 5,
	healEach: 0.12,
	defend: 3,
	defendEach: 0.15,
	farthest: 5,
	joins: 10,
} as const;

/** Goblins a nest raises for free: seconds each takes, and the tiles of its room, the nest's own included, each needs. */
export const BROOD = { every: 45, tiles: 4 } as const;

/** The largest room a chest or a nest makes use of, in tiles. */
export const LARGEST_ROOM = 25;

/** Spikes: the damage, how much more a mage takes, and the seconds until they are ready again. */
export const SPIKES = { damage: 52, mage: 1.4, rearm: 9 } as const;

/** The sticky floor: seconds it holds for, how much longer a warrior stays, and seconds to be ready again. */
export const STICKY = { hold: 3.5, warrior: 1.6, rearm: 11 } as const;

/** A thief with a trap: seconds of work, seconds it stays harmless after, and how far ahead it is seen. */
export const DISARM = { work: 2.5, harmless: 40, sees: 3, patience: 9 } as const;

/** What a blow is made of, which some species suffer more from. */
export type Harm = "physical" | "magic" | "holy";

/** What decides a fight for a figure at level 1. */
export interface Fighter {
	health: number;
	damage: number;
	/** Seconds between two blows. */
	every: number;
	/** How far a blow reaches, in tiles in a straight line. */
	reach: number;
	/** Speed while it goes about its business. */
	walk: number;
	/** Speed when it chases or runs for its life. */
	run: number;
}

/** A monster of the catalog. */
export interface SpeciesStats extends Fighter {
	cost: number;
	weakTo: Harm;
	/** How many times the damage of its weakness counts. */
	weakness: number;
	/** Share of its health below which it goes back to its nest. */
	retreats: number;
}

export const SPECIES: Readonly<Record<SpeciesId, SpeciesStats>> = {
	goblin: {
		cost: 10,
		health: 165,
		damage: 5,
		every: 1.1,
		reach: 1.15,
		walk: 0.8,
		run: 1.4,
		weakTo: "physical",
		weakness: 1.2,
		retreats: 0.35,
	},
	skeleton: {
		cost: 18,
		health: 310,
		damage: 7,
		every: 1.4,
		reach: 1.15,
		walk: 0.6,
		run: 1.1,
		weakTo: "holy",
		weakness: 2.5,
		retreats: 0.25,
	},
	troll: {
		cost: 45,
		health: 640,
		damage: 17,
		every: 2.3,
		reach: 1.3,
		walk: 0.5,
		run: 0.85,
		weakTo: "physical",
		weakness: 1.2,
		retreats: 0.2,
	},
};

/** An adventurer of a class. */
export interface ClassStats extends Fighter {
	harm: Harm;
	/** Gold they can carry from chests. */
	purse: number;
	/** Place in the line: the lowest goes first. */
	rank: number;
}

export const CLASSES: Readonly<Record<ClassId, ClassStats>> = {
	warrior: {
		health: 290,
		damage: 6,
		every: 1.1,
		reach: 1.15,
		walk: 0.7,
		run: 1.55,
		harm: "physical",
		purse: 20,
		rank: 0,
	},
	thief: {
		health: 185,
		damage: 5,
		every: 1,
		reach: 1.15,
		walk: 0.8,
		run: 1.8,
		harm: "physical",
		purse: 60,
		rank: 1,
	},
	cleric: {
		health: 190,
		damage: 4,
		every: 1.4,
		reach: 2.5,
		walk: 0.7,
		run: 1.6,
		harm: "holy",
		purse: 15,
		rank: 2,
	},
	mage: {
		health: 140,
		damage: 10,
		every: 1.8,
		reach: 3.2,
		walk: 0.7,
		run: 1.6,
		harm: "magic",
		purse: 15,
		rank: 3,
	},
};

/** What each level above the first adds, as a share of level 1, and the highest there is. */
export const LEVEL = { health: 0.16, damage: 0.12, highest: 10, heals: 0.25 } as const;

/** A blow: seconds from the start of the swing until it lands, how long the swing shows, and its luck. */
export const BLOW = { lands: 0.2, shows: 0.4, least: 0.85, most: 1.15, slack: 0.7 } as const;

/** Seconds a wound shows. */
export const HURT_SHOWS = 0.22;

/** Monsters: how far they notice, how far they chase, and seconds between two strolls around their post. */
export const WATCH = { notice: 4, leash: 8, strollLeast: 3, strollMost: 9 } as const;

/** Share of its cost a dead monster gives back, what each level adds, and the most it can be. */
export const RETURN = { share: 0.5, level: 0.1, most: 0.9 } as const;

/** What a drained core does to monsters: the damage they keep, until the core holds this much again. */
export const STARVED = { damage: 0.5, until: 10 } as const;

/** A cleric: health given each time, what a level adds, seconds between, how far, and below which share. */
export const MEND = { amount: 21, level: 2, every: 3, reach: 3, below: 0.75, shows: 0.5 } as const;

/** Bringing a companion back: seconds of work, how far a cleric goes, the health they rise with, and the rest after. */
export const REVIVE = { work: 3, reach: 10, health: 0.4, every: 25 } as const;

/** Taking treasure: seconds for a thief, for anybody else, and to pick up belongings from the floor. */
export const STEAL = { thief: 2.5, other: 4.5, pickUp: 1 } as const;

/** Draining: éter each time, seconds between, the most one takes at level 1, what a level adds, and a mage's share. */
export const DRAIN = { sip: 1, every: 0.6, most: 11, level: 2, mage: 1.5 } as const;

/** An ánima: éter at level 0, what each level adds, a mage's extra, the interest on drained éter, and its speed. */
export const ANIMA = { base: 11, level: 5, mage: 5, interest: 1.25, speed: 1.1 } as const;

/** Seconds the core takes to turn one ánima into éter. */
export const CONVERT_EVERY = 5;

/** What the dead leave: gold their gear is worth at level 0, what a level adds, and the éter each gold melts into. */
export const BELONGINGS = { base: 6, level: 5, melts: 0.2 } as const;

/** Seconds a group stays at the door, looking around before it goes in. */
export const GATHERS = 4;

/** A group on its way: how far it sees, how far belongings and the core call it, and how far it may stretch. */
export const EXPLORE = {
	sees: 3,
	belongings: 6,
	core: 5,
	stretch: 4,
	notices: 3,
	helps: 14,
} as const;

/**
 * Courage: how much a rookie minds wounds, the least anybody does, how each level steadies them, how a
 * full purse makes them careful, what treasure in sight adds, and the seconds after which they tire and until they are done.
 */
export const COURAGE = {
	nerves: 1.4,
	least: 1.15,
	level: 0.06,
	fullPurse: 0.5,
	treasure: 0.12,
	tires: 90,
	done: 50,
} as const;

/**
 * Arrivals: seconds between groups without bait, the span of luck, the first one after opening, and how
 * many groups fit at once.
 */
export const ARRIVAL = {
	every: 80,
	least: 0.65,
	most: 1.4,
	firstLeast: 12,
	firstMost: 25,
	together: 3,
} as const;

/** Bait: what each thing is worth, and the amount that doubles how often groups come. */
export const BAIT = {
	gold: 1,
	belongings: 1.2,
	ether: 0.15,
	monsters: 0.5,
	doubles: 160,
	most: 2.4,
} as const;

/** The word of who got out: how fast it is forgotten, and how much its lack or its spread moves arrivals. */
export const WORD = { start: 0.6, keeps: 0.75, least: 0.6, spread: 0.7 } as const;

/**
 * How difficulty rises: the levels and the people each past group adds, what each point of bait from
 * monsters adds to both, how many come at first, and the span of luck of a level.
 */
export const RISE = {
	level: 0.05,
	people: 0.06,
	lairLevel: 0.015,
	lairPeople: 0.012,
	first: 2,
	luck: 0.5,
} as const;

/** Rivals: the chance that a place is theirs, the seconds they rest outside, and how many are remembered. */
export const RIVALS = { chance: 0.25, rest: 60, remembered: 12 } as const;
