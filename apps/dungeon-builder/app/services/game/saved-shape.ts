/**
 * The shape of a saved game, checked field by field. What the rules can work out again stays out of it: the
 * ways, the size of the rooms and the lists of pieces.
 *
 * A field added later takes `s.defaulted`, so the games saved before it still open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { RANDOM_STATE_SCHEMA } from "@sdxc/random/schema";
import * as s from "remix/data-schema";
import * as checks from "remix/data-schema/checks";

import { FLOOR, LEVEL } from "./balance";

/** The version of the shape. It changes only when a game saved before cannot be understood any more. */
export const SAVE_VERSION = 1;

/** How each kind of ground is written, one letter for each tile. */
export const GROUND = { rock: "#", floor: "." } as const;

const WHOLE = s.number().refine(Number.isSafeInteger, "Expected a whole number");
const COUNT = WHOLE.pipe(checks.min(0));
const LEVELS = WHOLE.pipe(checks.min(1), checks.max(LEVEL.highest));
/** A tile, somewhere in as many floors as the game has. */
const TILE = COUNT;
const SHARE = s.number().pipe(checks.min(0), checks.max(1));
const CLASS = s.enum_(["warrior", "mage", "thief", "cleric"] as const);

/** A place across a floor. */
const ACROSS = s
	.number()
	.refine((value) => value >= 0 && value < FLOOR.size, "Expected a place on the floor");

/** A place along all the floors. */
const ALONG = s.number().pipe(checks.min(0));

/** The place of a tile. */
const CORNER = s.object({ x: COUNT.pipe(checks.max(FLOOR.size - 1)), y: COUNT });

/** An id made of a letter and the number it was given. */
function idOf(letter: string): s.Schema<unknown, string> {
	let shape = new RegExp(`^${letter}[1-9]\\d{0,14}$`);
	return s
		.string()
		.refine((value) => shape.test(value), `Expected an id that starts with ${letter}`);
}

/** The tiles a group has seen, a 1 for each. */
const SEEN = s.string().refine((value) => /^[01]*$/.test(value), "Expected the tiles seen");

const FIGURE = {
	x: ACROSS,
	y: ALONG,
	direction: s.enum_(["x+", "x-", "y+", "y-"] as const),
	pose: s.enum_(["stand", "walk", "attack", "hurt", "work"] as const),
	poseSteps: COUNT,
	health: COUNT,
	maxHealth: COUNT.pipe(checks.min(1)),
	level: LEVELS,
	held: COUNT,
	seq: COUNT,
	toX: ACROSS,
	toY: ALONG,
	goal: s.nullable(TILE),
	near: COUNT,
	cooldown: COUNT,
	windup: COUNT,
	aim: s.nullable(s.string()),
	lock: COUNT,
	foe: s.nullable(s.string()),
	kills: COUNT,
};

const MONSTER = s.object({
	...FIGURE,
	id: idOf("m"),
	species: s.enum_(["goblin", "skeleton", "troll"] as const),
	nest: s.defaulted(s.nullable(CORNER), null),
	raised: s.defaulted(s.boolean(), false),
	intent: s.enum_(["guard", "fight", "rest"] as const),
	post: TILE,
	home: s.nullable(TILE),
	stroll: WHOLE,
	mending: WHOLE,
});

const JOB = s.object({
	kind: s.enum_(["steal", "disarm", "revive", "drain"] as const),
	tile: TILE,
	about: s.nullable(s.string()),
});

const ADVENTURER = s.object({
	...FIGURE,
	id: idOf("a"),
	class: CLASS,
	name: s.string(),
	group: idOf("g"),
	gold: COUNT,
	drained: COUNT,
	escapes: COUNT,
	intent: s.enum_(["explore", "fight", "steal", "disarm", "revive", "drain", "flee"] as const),
	job: s.nullable(JOB),
	worked: COUNT,
	mend: COUNT,
	rite: COUNT,
	sated: s.boolean(),
});

const GROUP = s.object({
	id: idOf("g"),
	members: s.array(s.string()),
	courage: SHARE,
	fleeing: s.boolean(),
	size: COUNT.pipe(checks.min(1)),
	since: COUNT,
	seen: SEEN,
	goal: s.nullable(
		s.object({
			kind: s.enum_(["chest", "belongings", "core", "look"] as const),
			tile: TILE,
			about: s.nullable(s.string()),
		}),
	),
	taker: s.nullable(s.string()),
	trap: s.nullable(TILE),
	trapUntil: COUNT,
	ignored: s.array(TILE),
	nerve: s.number().pipe(checks.min(0)),
	aim: s.number(),
	escaped: COUNT,
	killed: COUNT,
	gold: COUNT,
	drained: COUNT,
});

const PIECE = s.object({
	tile: TILE,
	id: s.enum_(["chest", "nest", "spikes", "sticky"] as const),
	gold: COUNT,
	rearm: COUNT,
	brood: s.defaulted(s.nullable(s.object({ living: COUNT, next: s.nullable(COUNT) })), null),
});

/** Every field of a saved game. Fields it does not know are dropped. */
export const SAVED_GAME = s.object({
	version: s.literal(SAVE_VERSION),
	seed: s.string(),
	random: s.object({
		arrivals: RANDOM_STATE_SCHEMA,
		groups: RANDOM_STATE_SCHEMA,
		monsters: RANDOM_STATE_SCHEMA,
		blows: RANDOM_STATE_SCHEMA,
	}),
	step: COUNT,
	counter: COUNT,
	ether: COUNT,
	capacity: COUNT,
	open: s.boolean(),
	ground: s.string().refine((value) => /^[#.]*$/.test(value), "Expected rock and floor"),
	/** Empty in the games saved while there was a single floor. */
	floors: s.defaulted(
		s.array(
			s.object({
				top: COUNT,
				size: COUNT,
				arrival: CORNER,
				exit: CORNER,
				joined: s.boolean(),
			}),
		),
		[],
	),
	pieces: s.array(PIECE),
	monsters: s.array(MONSTER),
	adventurers: s.array(ADVENTURER),
	groups: s.array(GROUP),
	animas: s.array(
		s.object({
			id: idOf("s"),
			name: s.string(),
			class: CLASS,
			ether: COUNT,
			waiting: s.boolean(),
			x: ACROSS,
			y: ALONG,
		}),
	),
	belongings: s.array(
		s.object({
			id: idOf("b"),
			kind: s.enum_(["gold", "gear"] as const),
			worth: COUNT,
			x: ACROSS,
			y: ALONG,
		}),
	),
	/** Those a companion can still bring back, with the ánima and the group they belong to. */
	fallen: s.array(
		s.object({
			anima: idOf("s"),
			group: idOf("g"),
			visitor: ADVENTURER,
			tile: TILE,
			left: s.array(s.string()),
		}),
	),
	rivals: s.array(
		s.object({
			name: s.string(),
			class: CLASS,
			level: LEVELS,
			kills: COUNT,
			escapes: COUNT,
			ready: COUNT,
		}),
	),
	tally: s.object({
		groups: COUNT,
		killed: COUNT,
		escaped: COUNT,
		stolen: COUNT,
		drained: COUNT,
		lost: COUNT,
	}),
	pressure: s.number().pipe(checks.min(0)),
	threshold: s.number().pipe(checks.min(0)),
	word: SHARE,
	mourning: s.defaulted(s.number().pipe(checks.min(0)), 0),
	starved: s.boolean(),
	spring: COUNT,
	convert: COUNT,
});
