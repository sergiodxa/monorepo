/**
 * The shapes the engine works with: the character, the foes, the rooms and what the player pressed.
 * Positions are art pixels inside the current room, measured at a figure's feet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Attributes } from "./progress";

/** A point or a direction. */
export interface Vector {
	x: number;
	y: number;
}

/** Where a figure faces. */
export type Facing = "down" | "up" | "left" | "right";

/** What the player is holding down in one step, already free of any device. */
export interface Controls {
	/** The direction to move, at most one unit long. */
	move: Vector;
	attack: boolean;
	block: boolean;
	/** Dodges, or uses what is nearby when no foe is awake. */
	dodge: boolean;
	run: boolean;
	item: boolean;
	/** Chooses the belt's other item. */
	swap?: boolean;
}

/** What wears down as it stops hits. */
export interface Protection {
	/** The strongest hit it stops when whole; zero stops nothing. */
	protection: number;
	/** From 1, whole, to 0, broken. */
	condition: number;
	/** Multiplies how fast it wears; a missing value is the plain rate. */
	wear?: number;
}

/** What the character is doing. `time` counts up from the start of the action. */
export type HeroAction =
	| { kind: "free" }
	| { kind: "swing"; time: number; step: number; struck: Set<number> }
	| { kind: "charge"; time: number }
	| { kind: "spin"; time: number; struck: Set<number> }
	| { kind: "dodge"; time: number; direction: Vector; evaded: boolean }
	| { kind: "drink"; time: number }
	| { kind: "recall"; time: number }
	| { kind: "stagger"; time: number; length: number }
	| { kind: "fallen"; time: number };

/** The character during a trip. */
export interface Hero extends Vector {
	facing: Facing;
	action: HeroAction;
	stamina: number;
	/** Time left before stamina starts to return. */
	breath: number;
	/** What the armor worn stops now, read from the gear. */
	readonly armor: Protection;
	/** The condition of the shield carried, read from the gear; zero without one. */
	readonly shield: number;
	/** How long the shield has been up, or null while it is down. */
	guard: number | null;
	wounds: number;
	/** The potions left on the belt. */
	readonly potions: number;
	/** Time left safe from hits after taking one. */
	safe: number;
	/** The chain's next hit and the time left to press it. */
	chain: { step: number; time: number };
	/** Hits connected in a row and the time left to land another. */
	combo: { hits: number; time: number };
	/** A press waiting for the current action to end. */
	buffer: { press: "attack" | "dodge"; time: number } | null;
	/** Pixels walked, which pace the steps of the animation. */
	walked: number;
	/** Whether the character is moving in this step. */
	moving: boolean;
}

/** The species met so far. */
export type FoeSpecies = "skeleton" | "archer" | "bat" | "guard";

/** What a foe is doing. `time` counts up from the start of the action. */
export type FoeAction =
	| { kind: "idle"; time: number }
	| { kind: "hunt"; time: number }
	| { kind: "windup"; time: number; aim: Vector }
	| { kind: "charge"; time: number; aim: Vector; struck: boolean }
	| { kind: "rest"; time: number; length: number }
	| { kind: "stagger"; time: number; length: number; push: Vector };

/** A monster in a room. */
export interface Foe extends Vector {
	id: number;
	species: FoeSpecies;
	/** Another color, more power and one more wound. */
	strong: boolean;
	/** Another color and a much larger crystal. */
	rare: boolean;
	/** Multiplies the power of its attacks, more on deeper floors. */
	might: number;
	facing: Facing;
	/** Its shield's condition, from 1, whole, to 0, gone for good; null for a species without one. */
	shield: number | null;
	/** The condition its shield loses for each point of power it stops. */
	shieldWear: number;
	/** How long it has been looking the wrong way, for the species that turns slowly. */
	turning: number;
	action: FoeAction;
	stamina: number;
	armor: Protection;
	/** Wounds left before it falls. */
	life: number;
	/** Seconds left on fire; zero for one that is not burning. */
	burning: number;
	/** Seconds left of the sign that it has noticed the character; zero while it shows none. */
	noticed: number;
	/** Whether a hit it never saw coming woke it, until it turns to the character and shows its sign. */
	surprised: boolean;
	walked: number;
}

/** An arrow in flight. */
export interface Arrow extends Vector {
	velocity: Vector;
	power: number;
	/** Whether a well-timed block sent it back at the foes. */
	returned: boolean;
}

/** A crystal on the floor, by the index of its size. */
export interface Crystal extends Vector {
	size: number;
	time: number;
}

/** Something the character can use when it is close and no foe is awake. */
export interface Fixture extends Vector {
	kind:
		| "bed"
		| "statue"
		| "stairs-down"
		| "stairs-up"
		| "bag"
		| "passage"
		| "campfire"
		| "embers"
		| "door"
		| "dungeon"
		| "counter"
		| "altar";
	/** The god an altar of the church is for. */
	god?: GodId;
	/** The building a door or a counter belongs to; a door seen from inside leads to the street. */
	building?: BuildingId;
}

/** The buildings of the town. */
export type BuildingId =
	| "home"
	| "guild"
	| "smith"
	| "shop"
	| "church"
	| "house-1"
	| "house-2"
	| "house-3"
	| "house-4"
	| "house-5";

/** The buildings that trade, each with a keeper behind a counter. */
export type TradeId = "guild" | "smith" | "shop";

/** The buildings of the town the character can go inside of, besides their home. */
export type InteriorId = TradeId | "church";

/** The keeper of a building that trades, who stays behind the counter and faces down. */
export interface Keeper extends Vector {
	id: `keeper-${TradeId}`;
}

/** A building's solid base, in tiles. Its roof is drawn above, and the character walks behind it. */
export interface Building {
	/** The building it is, or the way down to the dungeon. */
	id: BuildingId | "dungeon";
	column: number;
	row: number;
	columns: number;
	rows: number;
	/** The column of its door, in the last row of the base. */
	door: number;
}

/** What stands in the streets. */
export type PropKind =
	| "well"
	| "lamp"
	| "bench"
	| "crate"
	| "barrel"
	| "stall"
	| "sign"
	| "notice-board"
	| "brazier"
	| "column"
	| "statue"
	| "scarecrow"
	| "apple-tree"
	| "clothesline";

/** Something solid in the streets, by the tile of its left end. */
export interface Prop {
	kind: PropKind;
	column: number;
	row: number;
}

/** Everyone who walks the town's streets. */
export type PersonId =
	| "neighbor-1"
	| "neighbor-2"
	| "neighbor-3"
	| "neighbor-4"
	| "neighbor-5"
	| "neighbor-6"
	| "adventurer-1"
	| "adventurer-2"
	| "adventurer-3";

/** Someone in the town, who strolls around their own corner of it. */
export interface Person extends Vector {
	id: PersonId;
	facing: Facing;
	moving: boolean;
	walked: number;
	/** Whether they have stopped to speak with the character. */
	talking: boolean;
	/** The place they never wander far from. */
	post: Vector;
	/** Where they are walking to, or null while they stand. */
	goal: Vector | null;
	/** Time left before they do something else. */
	pause: number;
}

/** What someone is saying: `line` counts from 0 up to the last of the lines each person has. */
export interface Speech {
	person: PersonId;
	line: number;
}

/** The sides a room can open on. */
export type Side = "up" | "down" | "left" | "right";

/** One screen of the dungeon, the character's own room, or the whole town. */
export interface Room {
	id: number;
	/** Its place on the floor's grid. */
	at: Vector;
	/** Rows of tiles: `#` wall, `o` pillar, `x` floor under furniture, `.` floor. */
	tiles: string[];
	/** The room each open side leads to. */
	doors: Partial<Record<Side, number>>;
	/** Steps from the entrance. */
	depth: number;
	foes: Foe[];
	fixtures: Fixture[];
	crystals: Crystal[];
	visited: boolean;
}

/** A bag left where the character fell. */
export interface DroppedBag extends Vector {
	floor: number;
	room: number;
	crystals: number;
}

/** A kind of gear; the character wears one piece of each. */
export type GearKind = "sword" | "armor" | "shield";

/** The materials each kind of gear is made of. */
export interface GearMaterials {
	sword: "iron" | "steel" | "orichalcum";
	armor: "leather" | "iron" | "steel";
	shield: "wood" | "iron" | "steel";
}

/** A piece of gear. */
export interface GearPiece<K extends GearKind = GearKind> {
	material: GearMaterials[K];
	/** From 1, whole, down to 0, when it breaks and is lost. */
	condition: number;
}

/** What the character wears; null for a piece that broke and was not replaced. */
export type Gear = { [K in GearKind]: GearPiece<K> | null };

/** Something the belt holds, used with the item button once chosen. */
export type BeltItem = "potion" | "stone";

/** The character's belt. */
export interface Belt {
	potions: number;
	stones: number;
	selected: BeltItem;
}

/** The gods the character can choose from, in the order their altars stand in the church. */
export const GODS = ["tyr", "neith", "kagutsuchi"] as const;

/** One of the gods. */
export type GodId = (typeof GODS)[number];

/** What a job of the Guild asks for: foes of a species, crystals brought out, or a floor reached. */
export type JobGoal =
	| { kind: "hunt"; species: FoeSpecies; count: number }
	| { kind: "crystals"; count: number }
	| { kind: "depth"; floor: number };

/** A job on the Guild's board. */
export interface Job {
	/** The same day, seed and place on the board always give the same one. */
	id: string;
	goal: JobGoal;
	/** The coins paid for it. */
	pay: number;
	/** The last day it can be handed in. */
	due: number;
}

/** What the character has to do with the Guild's jobs. */
export interface JobLog {
	/** The job taken, with how much of it is done; one at a time. */
	taken: (Job & { done: number }) | null;
	/** Today's jobs already taken, which the board no longer offers. */
	closed: string[];
	/** The deepest floor reached when the day began, which today's jobs fit all day long. */
	depth?: number;
}

/** What stays between trips. */
export interface Progress {
	/** The god chosen in the church, for the whole playthrough; null until then. */
	god: GodId | null;
	/** How the town sees the character, from 0 to 100. */
	reputation: number;
	jobs: JobLog;
	day: number;
	/** The hour, from 0 up to 24. */
	time: number;
	attributes: Attributes;
	/** Experience earned and still to be applied at the statue. */
	pending: Attributes;
	/** The value of the crystals kept at home. */
	crystals: number;
	coins: number;
	gear: Gear;
	belt: Belt;
	bags: DroppedBag[];
	/** The deepest floor reached. */
	deepest: number;
	/** The floors whose passage between both stairs is open. */
	passages: number[];
}

/** Something that happened in a step, for the page to draw and sound. */
export interface GameEvent extends Vector {
	kind:
		| "step"
		| "swing"
		| "spin"
		| "charged"
		| "dodge"
		| "hit"
		| "stopped"
		| "blocked"
		| "parried"
		| "broken"
		| "shattered"
		| "wounded"
		| "tired"
		| "shot"
		| "fell"
		| "crystal"
		| "drank"
		| "bag"
		| "slept"
		| "prayed"
		| "unmoved"
		| "travelled"
		| "arrived"
		| "opened"
		| "rested"
		| "fallen"
		| "rescued"
		| "door"
		| "closed"
		| "talked"
		| "counter"
		| "worn"
		| "lost"
		| "swapped"
		| "recalling"
		| "interrupted"
		| "recalled"
		| "chosen"
		| "job-ready"
		| "job-failed"
		| "noticed";
	/** The piece of gear that is about to break, or that broke. */
	piece?: GearKind;
}
