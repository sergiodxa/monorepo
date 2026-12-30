/**
 * Every species of the five strata as data: its role, how it moves between attacks, what it resists and
 * the attacks it has. Numbers are those of floor 1, since depth multiplies them and any stratum can
 * come first. The bosses and the fallen adventurers have files of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FoeStats } from "../balance";
import type { DamageType } from "../damage";
import type { FoeSpecies } from "../types";

import { ARROW, FOES, SHIELD_BEARER } from "../balance";
import { KING_SPECIES } from "../kings/kings";
import { LORD_SPECIES } from "../lords/lords";
import { eachMonster } from "../styles/monsters";
import { HEAD_FIGHTS } from "../tiamat/heads";

import type { Move } from "./moves";

import { FALLEN } from "./adventurer";
import { BOSSES } from "./bosses";
import { GUARDIAN } from "./guardian";
import { WANDERER_SPECIES } from "./wanderers";

/** The strata, by the ids their drawings use. */
export type StratumId = "caves" | "forest" | "ruins" | "forge" | "frozen";

/** What a foe does in a fight, and so how it is answered. */
export type Role =
	| "rusher"
	| "shooter"
	| "armored"
	| "swarm"
	| "ambusher"
	| "caller"
	| "wanderer"
	| "guardian"
	| "boss"
	| "king"
	| "lord";

/**
 * How a foe moves between attacks: straight at the character, fluttering, keeping a distance, circling
 * behind them, along their row, hiding behind others, holding court behind the ones it calls, or measuring them as another adventurer would.
 */
export type Manner =
	| "approach"
	| "flutter"
	| "distance"
	| "circle"
	| "sidle"
	| "timid"
	| "court"
	| "duel"
	| "still";

/** What changes from one phase of a fight to the next. */
export interface Phase {
	manner: Manner;
	speed: number;
	moves: ReadonlyArray<Move>;
	/** The attack the phase opens with. */
	opens?: string;
}

/**
 * How a foe outlives its first fall: it splits into small ones, unless one type of damage finishes it, or it turns
 * to ashes and rises from them whole, unless they are struck before its seconds are over. With a `crowd` in the room
 * already, one that would split falls whole.
 */
export type Falls =
	| { kind: "split"; into: number; unless: DamageType; crowd?: number }
	| { kind: "rise"; after: number };

/** A species. */
export interface Species {
	role: Role;
	stratum: StratumId;
	speed: number;
	sight: number;
	power: number;
	protection: number;
	/** Wounds it takes to fall; a strong one takes one more. */
	life: number;
	/** How long its shield, bark or plate lasts, against a guard's; a missing one has none. */
	shield?: number;
	/** Seconds it takes to turn around, with its shield and without it. */
	turn?: { shielded: number; bare: number };
	/** Seconds before it attacks, and what is added for one or two of every three, so a group spreads. */
	patience: { base: number; each: number };
	manner: Manner;
	/** The distances one that shoots stays between. */
	keeps?: { near: number; far: number };
	/** Whether it goes on backing away while it recovers. */
	backs?: boolean;
	/**
	 * How far beyond its feet a hit of the character still lands, in pixels, so one drawn small is easy to aim at. How
	 * it touches, walks and is pushed stays as small as its drawing.
	 */
	grace?: number;
	/** Whether it waits hidden. */
	hides?: boolean;
	/** Whether no hit short of a stun stops an attack it has begun. */
	commits?: boolean;
	/** Whether a hit only makes it lose its footing by breaking its shield or stunning it for long, as one with a name. */
	stands?: boolean;
	/** What it does when it runs out of life for the first time, instead of falling. */
	falls?: Falls;
	moves: ReadonlyArray<Move>;
	/** The phases of a boss, one for each wound. */
	phases?: ReadonlyArray<Phase>;
}

/** What most species share. */
const PLAIN = { life: 1, sight: 124, patience: { base: 0.25, each: 0 } } as const;

/** The attack of a species whose numbers are all in the balance: a run, or an arrow. */
function plainMove({ charge, cost, range, rest, windup }: FoeStats): Move {
	let base = { windup, rest, cost, range: { from: 0, to: range } };
	if (charge !== null) return { id: "charge", kind: "run", ...base, ...charge };
	return { id: "shot", kind: "shoot", shot: "arrow", speed: ARROW.speed, ...base };
}

/** The first four species, whose numbers are in the balance with everything else the caves need. */
function known(
	species: keyof typeof FOES & FoeSpecies,
): Pick<Species, "stratum" | "life" | "speed" | "sight" | "power" | "protection" | "moves"> {
	let { power, protection, sight, speed } = FOES[species];
	return {
		stratum: "caves",
		life: 1,
		speed,
		sight,
		power,
		protection,
		moves: [plainMove(FOES[species])],
	};
}

/** Every species but the bosses and the fallen. */
const COMMON = {
	skeleton: { ...PLAIN, role: "rusher", manner: "approach", ...known("skeleton") },
	archer: {
		...PLAIN,
		role: "shooter",
		manner: "distance",
		keeps: { near: ARROW.near, far: ARROW.far },
		...known("archer"),
	},
	bat: {
		...PLAIN,
		role: "swarm",
		manner: "flutter",
		grace: 5,
		...known("bat"),
		patience: { base: 0.5, each: 0.35 },
	},
	guard: {
		...PLAIN,
		role: "armored",
		manner: "approach",
		...known("guard"),
		shield: 1,
		turn: { shielded: SHIELD_BEARER.turn, bare: SHIELD_BEARER.bareTurn },
	},
	wolf: {
		...PLAIN,
		role: "rusher",
		stratum: "caves",
		manner: "circle",
		speed: 82,
		sight: 140,
		power: 1.5,
		protection: 0.8,
		patience: { base: 0.7, each: 0.5 },
		moves: [
			{
				id: "bite",
				kind: "run",
				windup: 0.42,
				rest: 0.85,
				cost: 36,
				range: { from: 0, to: 84 },
				time: 0.38,
				speed: 245,
			},
		],
	},
	goblin: {
		...PLAIN,
		role: "caller",
		stratum: "caves",
		manner: "timid",
		speed: 64,
		power: 1.1,
		protection: 0.6,
		moves: [
			{
				id: "call",
				kind: "call",
				windup: 0.5,
				rest: 0.4,
				cost: 20,
				range: { from: 60, to: 400 },
				blind: true,
				time: 0.6,
				brings: ["goblin", "goblin-archer"],
				most: 1,
				crowd: 6,
				when: "alone",
			},
			{
				id: "stab",
				kind: "run",
				windup: 0.42,
				rest: 0.8,
				cost: 30,
				range: { from: 0, to: 40 },
				time: 0.22,
				speed: 180,
			},
		],
	},
	"goblin-archer": {
		...PLAIN,
		role: "shooter",
		stratum: "caves",
		manner: "distance",
		speed: 50,
		sight: 150,
		power: 1,
		protection: 0.5,
		keeps: { near: 78, far: 124 },
		backs: true,
		moves: [
			{
				id: "shot",
				kind: "shoot",
				shot: "arrow",
				windup: 0.6,
				rest: 0.95,
				cost: 30,
				range: { from: 0, to: 150 },
				speed: 130,
			},
		],
	},
	spider: {
		...PLAIN,
		role: "ambusher",
		stratum: "forest",
		manner: "approach",
		speed: 60,
		power: 1.3,
		protection: 1,
		hides: true,
		moves: [
			{
				id: "leap",
				kind: "run",
				windup: 0.42,
				rest: 0.9,
				cost: 34,
				range: { from: 0, to: 74 },
				time: 0.32,
				speed: 245,
				effects: { poison: 4 },
			},
			{
				id: "web",
				kind: "shoot",
				shot: "web",
				windup: 0.6,
				rest: 0.7,
				cost: 24,
				range: { from: 74, to: 150 },
				speed: 120,
				power: 0.5,
				cooldown: 4,
				effects: { slow: 2 },
			},
		],
	},
	treant: {
		...PLAIN,
		role: "armored",
		stratum: "forest",
		manner: "approach",
		speed: 27,
		power: 2.1,
		protection: 1.9,
		shield: 1.3,
		turn: { shielded: 0.8, bare: 0.35 },
		moves: [
			{
				id: "branch",
				kind: "sweep",
				windup: 0.62,
				rest: 1.05,
				cost: 34,
				range: { from: 0, to: 40 },
				reach: 38,
				arc: 1.1,
				time: 0.2,
			},
			{
				id: "roots",
				kind: "slam",
				mark: "roots",
				at: "hero",
				windup: 0.85,
				rest: 1,
				cost: 40,
				range: { from: 40, to: 150 },
				radius: 15,
				count: 2,
				gap: 0.45,
				shape: "chase",
				power: 0.8,
				cooldown: 3,
			},
		],
	},
	sprite: {
		...PLAIN,
		role: "caller",
		stratum: "forest",
		manner: "distance",
		speed: 72,
		sight: 140,
		power: 0.9,
		protection: 0,
		keeps: { near: 84, far: 130 },
		moves: [
			{
				id: "song",
				kind: "call",
				windup: 0.55,
				rest: 0.8,
				cost: 34,
				range: { from: 0, to: 400 },
				blind: true,
				time: 0.7,
				rouses: 6,
				cooldown: 7,
				when: "together",
			},
			{
				id: "spark",
				kind: "shoot",
				shot: "bolt",
				windup: 0.6,
				rest: 1.1,
				cost: 34,
				range: { from: 0, to: 140 },
				speed: 105,
			},
		],
	},
	wasp: {
		...PLAIN,
		role: "swarm",
		stratum: "forest",
		manner: "flutter",
		grace: 7,
		speed: 88,
		sight: 120,
		power: 1,
		protection: 0,
		patience: { base: 0.6, each: 0.4 },
		moves: [
			{
				id: "sting",
				kind: "run",
				windup: 0.42,
				rest: 0.9,
				cost: 40,
				range: { from: 0, to: 58 },
				time: 0.34,
				speed: 210,
				effects: { poison: 2.5 },
			},
			{
				id: "swoop",
				kind: "run",
				follow: true,
				windup: 0.7,
				rest: 1.3,
				cost: 30,
				range: { from: 0, to: 150 },
				time: 0.6,
				speed: 230,
				effects: { poison: 1.5 },
			},
		],
	},
	hunter: {
		...PLAIN,
		role: "shooter",
		stratum: "forest",
		manner: "distance",
		speed: 44,
		sight: 190,
		power: 1.5,
		protection: 0.8,
		keeps: { near: 92, far: 150 },
		moves: [
			{
				id: "shot",
				kind: "shoot",
				shot: "arrow",
				windup: 0.9,
				rest: 1,
				cost: 34,
				range: { from: 0, to: 190 },
				speed: 195,
			},
		],
	},
	eel: {
		...PLAIN,
		role: "ambusher",
		stratum: "ruins",
		manner: "approach",
		speed: 34,
		sight: 110,
		power: 1.5,
		protection: 0.8,
		hides: true,
		moves: [
			{
				id: "bite",
				kind: "sweep",
				windup: 0.42,
				rest: 1,
				cost: 28,
				range: { from: 0, to: 30 },
				reach: 32,
				arc: 0.8,
				time: 0.16,
			},
			{
				id: "dive",
				kind: "dive",
				mark: "bite",
				windup: 0.4,
				rest: 1.1,
				cost: 36,
				range: { from: 30, to: 220 },
				blind: true,
				time: 0.95,
				radius: 15,
			},
		],
	},
	drowned: {
		...PLAIN,
		role: "armored",
		stratum: "ruins",
		manner: "approach",
		speed: 35,
		power: 2,
		protection: 1.7,
		shield: 1.1,
		turn: { shielded: 0.7, bare: 0.2 },
		moves: [
			{
				id: "anchor",
				kind: "sweep",
				windup: 0.66,
				rest: 1,
				cost: 32,
				range: { from: 0, to: 48 },
				reach: 34,
				arc: 1.2,
				time: 0.24,
				step: 90,
			},
		],
	},
	crab: {
		...PLAIN,
		role: "rusher",
		stratum: "ruins",
		manner: "sidle",
		speed: 62,
		power: 1.6,
		protection: 2.1,
		moves: [
			{
				id: "pinch",
				kind: "run",
				windup: 0.4,
				rest: 0.9,
				cost: 36,
				range: { from: 0, to: 120 },
				time: 0.6,
				speed: 215,
				straight: true,
			},
		],
	},
	siren: {
		...PLAIN,
		role: "caller",
		stratum: "ruins",
		manner: "distance",
		speed: 48,
		sight: 160,
		power: 1,
		protection: 0.6,
		keeps: { near: 86, far: 136 },
		moves: [
			{
				id: "song",
				kind: "call",
				windup: 0.6,
				rest: 1,
				cost: 38,
				range: { from: 0, to: 400 },
				blind: true,
				time: 0.8,
				brings: ["jelly", "jelly"],
				most: 1,
				crowd: 5,
				rouses: 5,
				cooldown: 9,
			},
			{
				id: "wail",
				kind: "shoot",
				shot: "bolt",
				windup: 0.7,
				rest: 1.2,
				cost: 36,
				range: { from: 0, to: 150 },
				speed: 95,
				count: 3,
				spread: 0.4,
				power: 0.9,
				effects: { slow: 1.5 },
			},
		],
	},
	jelly: {
		...PLAIN,
		role: "swarm",
		stratum: "ruins",
		manner: "flutter",
		speed: 40,
		sight: 110,
		power: 1.3,
		protection: 0,
		patience: { base: 0.3, each: 0.3 },
		moves: [
			{
				id: "shock",
				kind: "slam",
				mark: "shock",
				at: "self",
				windup: 0.75,
				rest: 1.1,
				cost: 40,
				range: { from: 0, to: 30 },
				radius: 27,
			},
		],
	},
	golem: {
		...PLAIN,
		role: "armored",
		stratum: "forge",
		manner: "approach",
		speed: 25,
		power: 2.4,
		protection: 2.4,
		shield: 1.6,
		turn: { shielded: 0.95, bare: 0.4 },
		moves: [
			{
				id: "slam",
				kind: "slam",
				mark: "slam",
				at: "self",
				windup: 0.85,
				rest: 1.3,
				cost: 40,
				range: { from: 0, to: 36 },
				radius: 36,
			},
			{
				id: "throw",
				kind: "shoot",
				shot: "stone",
				windup: 0.9,
				rest: 1.1,
				cost: 34,
				range: { from: 70, to: 170 },
				speed: 150,
				power: 0.7,
				cooldown: 3,
			},
		],
	},
	salamander: {
		...PLAIN,
		role: "rusher",
		stratum: "forge",
		manner: "approach",
		speed: 60,
		power: 1.6,
		protection: 1.3,
		moves: [
			{
				id: "dash",
				kind: "run",
				windup: 0.45,
				rest: 0.85,
				cost: 38,
				range: { from: 0, to: 92 },
				time: 0.46,
				speed: 220,
				effects: { burn: 2 },
				trail: { kind: "fire", lasts: 1.1, radius: 8 },
			},
		],
	},
	imp: {
		...PLAIN,
		role: "swarm",
		stratum: "forge",
		manner: "flutter",
		speed: 72,
		sight: 130,
		power: 1,
		protection: 0,
		patience: { base: 0.7, each: 0.5 },
		moves: [
			{
				id: "fire",
				kind: "slam",
				mark: "fire",
				at: "hero",
				windup: 0.8,
				rest: 1.1,
				cost: 40,
				range: { from: 44, to: 130 },
				radius: 13,
				lasts: 0.9,
				effects: { burn: 1.5 },
			},
			{
				id: "claw",
				kind: "run",
				windup: 0.42,
				rest: 0.9,
				cost: 34,
				range: { from: 0, to: 44 },
				time: 0.26,
				speed: 190,
			},
		],
	},
	"smith-shade": {
		...PLAIN,
		role: "caller",
		stratum: "forge",
		manner: "timid",
		speed: 46,
		sight: 150,
		power: 1.8,
		protection: 1.2,
		moves: [
			{
				id: "mend",
				kind: "call",
				windup: 0.6,
				rest: 0.9,
				cost: 36,
				range: { from: 0, to: 400 },
				blind: true,
				time: 0.8,
				mends: 0.5,
				rouses: 4,
				cooldown: 6,
				when: "together",
			},
			{
				id: "hammer",
				kind: "sweep",
				windup: 0.6,
				rest: 1,
				cost: 34,
				range: { from: 0, to: 40 },
				reach: 32,
				arc: 1,
				time: 0.18,
				step: 70,
			},
		],
	},
	turret: {
		...PLAIN,
		role: "shooter",
		stratum: "forge",
		manner: "still",
		speed: 0,
		sight: 200,
		power: 1.1,
		protection: 2.3,
		turn: { shielded: 0.45, bare: 0.45 },
		moves: [
			{
				id: "burst",
				kind: "shoot",
				shot: "bolt",
				windup: 0.85,
				rest: 1.5,
				cost: 46,
				range: { from: 0, to: 220 },
				speed: 150,
				times: 3,
				gap: 0.2,
			},
		],
	},
	"ice-wolf": {
		...PLAIN,
		role: "rusher",
		stratum: "frozen",
		manner: "circle",
		speed: 84,
		sight: 150,
		power: 1.5,
		protection: 1.1,
		patience: { base: 0.7, each: 0.5 },
		moves: [
			{
				id: "bite",
				kind: "run",
				windup: 0.4,
				rest: 0.9,
				cost: 32,
				range: { from: 0, to: 84 },
				time: 0.32,
				speed: 245,
				effects: { slow: 1.5 },
				next: "snap",
			},
			{
				id: "snap",
				kind: "run",
				windup: 0.4,
				rest: 1.1,
				cost: 30,
				range: { from: 0, to: 84 },
				time: 0.3,
				speed: 245,
				effects: { slow: 1.5 },
				follow: true,
			},
		],
	},
	wisp: {
		...PLAIN,
		role: "swarm",
		stratum: "frozen",
		manner: "flutter",
		speed: 66,
		sight: 120,
		power: 1.1,
		protection: 0,
		patience: { base: 0.6, each: 0.4 },
		moves: [
			{
				id: "touch",
				kind: "run",
				windup: 0.45,
				rest: 0.95,
				cost: 40,
				range: { from: 0, to: 60 },
				time: 0.44,
				speed: 170,
				effects: { slow: 2 },
			},
		],
	},
	"frost-archer": {
		...PLAIN,
		role: "shooter",
		stratum: "frozen",
		manner: "distance",
		speed: 44,
		sight: 170,
		power: 1.2,
		protection: 1,
		keeps: { near: 76, far: 124 },
		moves: [
			{
				id: "volley",
				kind: "shoot",
				shot: "ice",
				windup: 0.8,
				rest: 1.1,
				cost: 36,
				range: { from: 0, to: 160 },
				speed: 140,
				count: 3,
				spread: 0.32,
				effects: { slow: 2 },
			},
		],
	},
	wight: {
		...PLAIN,
		role: "caller",
		stratum: "frozen",
		manner: "distance",
		speed: 38,
		sight: 160,
		power: 1.4,
		protection: 1.2,
		keeps: { near: 70, far: 120 },
		moves: [
			{
				id: "raise",
				kind: "call",
				windup: 0.7,
				rest: 1,
				cost: 40,
				range: { from: 0, to: 400 },
				blind: true,
				time: 0.9,
				brings: ["wisp", "wisp"],
				most: 2,
				crowd: 4,
				cooldown: 9,
			},
			{
				id: "grasp",
				kind: "slam",
				mark: "ice",
				at: "hero",
				windup: 0.85,
				rest: 1.2,
				cost: 38,
				range: { from: 0, to: 150 },
				radius: 17,
				effects: { slow: 2.5 },
			},
		],
	},
} satisfies Partial<Record<FoeSpecies, Species>>;

/** Every species of the game. */
export const SPECIES: Readonly<Record<FoeSpecies, Species>> = {
	...COMMON,
	fallen: FALLEN,
	...WANDERER_SPECIES,
	guardian: GUARDIAN,
	...BOSSES,
	...eachMonster("species"),
	...KING_SPECIES,
	...LORD_SPECIES,
	...HEAD_FIGHTS,
};
