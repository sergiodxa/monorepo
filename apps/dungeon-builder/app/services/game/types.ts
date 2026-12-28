/**
 * The contract of the simulation: what the world shows, the orders a player gives and the events a step
 * leaves behind. The art, the screen and the tests read these types and nothing else of the rules.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** How many steps make one second at normal speed. */
export const STEPS_PER_SECOND = 60;

/** A place on the floor. A tile covers one unit from its integer corner, so its center is at `+ 0.5`. */
export interface Point {
	x: number;
	y: number;
}

/** Where a figure looks: +x is down-right on screen, +y is down-left. */
export type Direction = "x+" | "x-" | "y+" | "y-";

export type SpeciesId = "goblin" | "skeleton" | "troll";
export type ClassId = "warrior" | "mage" | "thief" | "cleric";
export type FigureId = SpeciesId | ClassId;

/** What stands on a dug tile. A chest makes a treasure room and a nest makes a lair. */
export type PieceId = "chest" | "nest" | "spikes" | "sticky";

/** What a figure is seen doing; `poseSteps` counts from the moment it began. */
export type Pose = "stand" | "walk" | "attack" | "hurt" | "work";

/** The goblins a nest raises for free, as many as its room has space for. */
export interface Brood {
	/** Goblins raised here and alive. */
	living: number;
	/** The most it keeps. */
	most: number;
	/** Steps until the next one; null when it is full. */
	next: number | null;
}

export interface Piece {
	id: PieceId;
	/** Gold inside a chest; zero for every other piece. */
	gold: number;
	/** Steps until a trap can go off again; zero when it is ready. */
	rearm: number;
	/** The open floor closer to this chest or nest than to any other, which is its room; zero for a trap. */
	space: number;
	/** What a nest raises; null for every other piece. */
	brood: Brood | null;
}

export interface Tile {
	ground: "rock" | "floor";
	piece: Piece | null;
}

interface Figure extends Point {
	id: string;
	direction: Direction;
	pose: Pose;
	poseSteps: number;
	health: number;
	maxHealth: number;
	level: number;
	/** Steps left stuck on a sticky floor. */
	held: number;
}

export interface Monster extends Figure {
	species: SpeciesId;
	kills: number;
	/** The tile of the nest that raised it; null when it was summoned or its nest is gone. */
	nest: Point | null;
	/** A nest raised it for free, so its death gives nothing back, whatever became of the nest. */
	raised: boolean;
	/** `rest` is healing at a nest. */
	intent: "guard" | "fight" | "rest";
}

export interface Adventurer extends Figure {
	class: ClassId;
	name: string;
	/** The group they came in with. */
	group: string;
	/** Gold taken from the dungeon in this visit. */
	gold: number;
	/** Éter drained from the core, which their ánima gives back. */
	drained: number;
	/** How many times they escaped before; above zero they are a rival who came back. */
	escapes: number;
	intent: "explore" | "fight" | "steal" | "disarm" | "revive" | "drain" | "flee";
}

/** People who came in together and decide together when to leave. */
export interface Group {
	id: string;
	members: string[];
	/** From 1, whole, down to 0, when they run. */
	courage: number;
	/** They are on their way out: running at zero courage, or walking out content above it. */
	fleeing: boolean;
}

/** The soul of a dead adventurer on its way to the core. */
export interface Anima extends Point {
	id: string;
	name: string;
	class: ClassId;
	ether: number;
	/** It arrived, and waits for the core to turn it into éter. */
	waiting: boolean;
}

/** What a dead adventurer left on the floor. It attracts others until it is stored or melted. */
export interface Belongings extends Point {
	id: string;
	kind: "gold" | "gear";
	/** Gold it adds to a chest. */
	worth: number;
}

/** One floor of the dungeon. All of them lie in the same grid, one after another along y, with rock between them. */
export interface Floor {
	/** Its first row. */
	top: number;
	/** Its side, in tiles. */
	size: number;
	/** Where people come in: the entrance of the dungeon, or the stairs from the floor above. */
	arrival: Point;
	/** Where people go on: the stairs down, or the core on the last floor. */
	exit: Point;
	/** The way from one to the other is dug. It never closes again. */
	joined: boolean;
}

/** Everything the player can see. It is live: read it after each step and never write to it. */
export interface World {
	readonly width: number;
	/** All the rows, with the rock between floors. */
	readonly height: number;
	/** Steps since the start. */
	readonly step: number;
	/** Éter in the core, which pays for everything and is what adventurers drain. */
	readonly ether: number;
	/** The most éter the core holds. */
	readonly capacity: number;
	/** The first floor is joined, so adventurers can come. It never closes again. */
	readonly open: boolean;
	readonly entrance: Point;
	/** The core, always on the last floor. */
	readonly core: Point;
	/** The top one first. */
	readonly floors: readonly Floor[];
	/** Row by row: the tile at `x, y` is `tiles[y * width + x]`. */
	readonly tiles: readonly Tile[];
	readonly monsters: readonly Monster[];
	readonly adventurers: readonly Adventurer[];
	readonly groups: readonly Group[];
	readonly animas: readonly Anima[];
	readonly belongings: readonly Belongings[];
	readonly tally: Tally;
}

/** The floor a point is on, as its place in `floors`. */
export function floorAt(world: Pick<World, "floors">, point: Point): number {
	return Math.max(
		0,
		world.floors.findLastIndex((floor) => floor.top <= point.y),
	);
}

/** What has happened since the start. */
export interface Tally {
	groups: number;
	/** Adventurers who died and were not brought back. */
	killed: number;
	escaped: number;
	/** Gold that left with those who escaped. */
	stolen: number;
	/** Éter that left with those who escaped. */
	drained: number;
	/** Monsters that died. */
	lost: number;
}

/** What a player asks for. Every tile is an integer place. */
export type Order =
	| { do: "dig"; x: number; y: number }
	| { do: "fill"; x: number; y: number }
	| { do: "place"; piece: PieceId; x: number; y: number }
	/** Takes the piece away and gives back part of its éter. */
	| { do: "remove"; x: number; y: number }
	| { do: "summon"; species: SpeciesId; x: number; y: number }
	/** Carries belongings to the chest nearest to them. */
	| { do: "store"; belongings: string }
	/** Turns belongings into a little éter. */
	| { do: "melt"; belongings: string }
	/** Turns the core into stairs, and moves it to a new floor of solid rock below. */
	| { do: "deepen" };

/** Why an order cannot be followed. */
export type Refusal =
	| "outside"
	| "too-dear"
	| "not-rock"
	| "not-floor"
	| "not-joined"
	| "occupied"
	| "blocks-the-way"
	| "nothing-there"
	| "no-chest"
	/** The last floor has no way to the core yet. */
	| "not-open"
	/** Somebody is draining the core, or about to. */
	| "core-in-danger";

/** What happened in a step, for the screen to show, sound and tell. */
export type GameEvent =
	/** The first floor is joined; the ones below say `joined`. */
	| { type: "opened" }
	/** The core moved to a new floor. */
	| { type: "deepened"; floor: number }
	/** The way to the core of a new floor is dug, so the floor starts to give. */
	| { type: "joined"; floor: number }
	/** A figure took the stairs, and is on the other side already. */
	| { type: "climbed"; figure: string; from: number; to: number }
	| { type: "entered"; group: string; classes: ClassId[]; rivals: string[] }
	| { type: "sprung"; piece: PieceId; at: Point; victim: string }
	| { type: "disarmed"; piece: PieceId; at: Point; by: string }
	| { type: "struck"; target: string; by: string | null; damage: number; at: Point }
	| { type: "healed"; target: string; amount: number; at: Point }
	| { type: "slain"; adventurer: Adventurer; at: Point }
	| { type: "revived"; adventurer: string; by: string; at: Point }
	| { type: "fell"; monster: Monster; ether: number; at: Point }
	/** A nest raised a goblin. */
	| { type: "born"; monster: string; at: Point }
	| { type: "leveled"; figure: string; level: number; at: Point }
	/** Gold taken from a chest, or belongings picked up from the floor. */
	| { type: "stole"; by: string; gold: number; from: "chest" | "floor"; at: Point }
	| { type: "fleeing"; group: string }
	| { type: "drained"; by: string; ether: number; at: Point }
	| { type: "converted"; ether: number }
	/** A group is gone: how many got out, how many died, and what they took. */
	| { type: "ended"; group: string; escaped: number; killed: number; gold: number; drained: number }
	| { type: "emptied" };
