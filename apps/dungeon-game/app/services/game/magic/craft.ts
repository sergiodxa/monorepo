/**
 * What every spell is made with: the aim it receives, the shape it shows, and the ways to land on a foe
 * or fly to one, which the spells of each branch put together.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyKind } from "../allies/kinds/index";
import type { Foe, Room, Vector } from "../types";

import { isBlocked } from "../movement";

import type { Target } from "./aim";
import type { Cast, SpellField, SpellWorld, SpellZone } from "./field";
import type { SpellEffect, SpellId } from "./spells";

import { pointAhead } from "./aim";
import { BOUNCE, RISING } from "./balance";
import { SPELLBOOK } from "./spells";

/** How far above the character's feet a spell leaves. */
const HAND = 4;

/** A cast on its way out. */
export interface Release {
	field: SpellField;
	world: SpellWorld;
	cast: Cast;
	target: Target;
}

/** A spell about to leave, with the foe or the way it is aimed at. */
export interface Aimed {
	room: Room;
	hero: Readonly<Vector>;
	target: Target;
	spell: SpellId;
	effects: ReadonlySet<SpellEffect>;
}

/** A round place a spell will cover. */
export interface Circle extends Vector {
	radius: number;
}

/** Where a spell will go: the way it leaves, the foes it is for, and what it covers of the floor. */
export interface Landing {
	/** The way it leaves. */
	direction: Vector;
	/** How far it goes that way before it lands, meets a foe or ends; zero for one that falls all around. */
	distance: number;
	foes: ReadonlyArray<Foe>;
	circles: ReadonlyArray<Circle>;
	/** A wall across the way: its middle, half of its length to one end, and half of its thickness. */
	wall: (Vector & { half: Vector; radius: number }) | null;
}

/** What a spell shows of where it would go, besides the way it leaves. */
export type Shapes = Partial<Pick<Landing, "circles" | "foes" | "wall">> & {
	/** How far it goes that way without a foe or a place to land on; zero for one that falls all around. */
	reach?: number;
};

/** What a spell is besides its numbers: the shape it is aimed with, and what it puts in the room. */
export interface Craft {
	/** What the aim shows. One that only flies ahead leaves it out, and shows its range. */
	shapes?: (aimed: Aimed) => Shapes;
	/** Lets it out; `restore` gives mana back, for the ones that recover it. */
	release: (release: Release, restore: (mana: number) => void) => void;
	/** Keeps the same cast going for a step to where it is aimed now, for one that lasts while its button is down. */
	sustain?: (release: Release, seconds: number) => void;
}

/** What a kind of place does besides hitting whoever is inside. */
export interface ZoneRules {
	/** What it does all the time; answers the mana it gives back, when it gives any. */
	tend?: (world: SpellWorld, zone: SpellZone, seconds: number, field: SpellField) => number | void;
	/** The way it pushes a foe, or null to leave it where it is. */
	push?: (zone: SpellZone, foe: Vector) => Vector | null;
	/** Whether its first touch stuns a foe, once its spell stuns. */
	stuns?: boolean;
	/** Seconds every one of its hits leaves a foe open, for one that opens them more than a repeated hit. */
	opens?: number;
	/** Whether it touches nobody while it lasts, for one that only acts through the rest of its rules. */
	isQuiet?: boolean;
	/** What it does as it ends. */
	end?: (world: SpellWorld, zone: SpellZone, field: SpellField) => void;
}

/** What a kind of thing about to land does after its blow. */
export interface FallRules {
	/** The place it leaves on the floor once its spell has an area, with shares of its power and its bite. */
	leaves?: Pick<SpellZone, "bite" | "every" | "kind" | "power" | "radius"> & { time: number };
}

/** Turns a direction by an angle. */
export function turned({ x, y }: Vector, angle: number): Vector {
	let [cos, sin] = [Math.cos(angle), Math.sin(angle)];
	return { x: x * cos - y * sin, y: x * sin + y * cos };
}

/** What a cast on its way out is aimed at. */
export function aimedOf({ cast, target, world }: Release): Aimed {
	return { room: world.room, hero: world.hero, target, spell: cast.spell, effects: cast.effects };
}

/** Where a spell that lands somewhere lands: on the foe aimed at, or some way ahead. */
export function landingOf({ hero, room, target }: Aimed, ahead: number): Vector {
	if (target.foe !== null) return { x: target.foe.x, y: target.foe.y };
	return pointAhead(room, hero, target.direction, ahead);
}

/**
 * Leaves a round place that hits whoever is inside with all the power of the cast, unless it says other.
 * Its time grows with the cast's.
 */
export function openZone(
	{ cast, field }: Pick<Release, "cast" | "field">,
	zone: Pick<SpellZone, "every" | "kind" | "length" | "radius" | "x" | "y"> & Partial<SpellZone>,
): void {
	field.zones.push({
		cast,
		half: { x: 0, y: 0 },
		time: 0,
		power: cast.power,
		bite: SPELLBOOK[cast.spell].numbers.bite,
		chase: 0,
		next: new Map(),
		...zone,
		length: zone.length * (cast.lasts ?? 1),
	});
}

/** Throws one bolt, or a fan of them that hits each foe once. */
export function throwBolts(release: Release): void {
	let { cast, field, target, world } = release;
	let { bolt, numbers } = SPELLBOOK[cast.spell];
	let { count, radius, speed, spread } = bolt!;
	let struck = new Set<number>();
	let bolts = cast.effects.has("multiply") ? count : 1;
	for (let index = 0; index < bolts; index++) {
		let way = turned(target.direction, (index - (bolts - 1) / 2) * spread);
		field.bolts.push({
			cast,
			x: world.hero.x,
			y: world.hero.y - HAND,
			velocity: { x: way.x * speed, y: way.y * speed },
			radius,
			left: numbers.range,
			struck,
			bounces: cast.effects.has("bounce") ? BOUNCE.times : 0,
		});
	}
}

/** Where an ally rises: short of the foe aimed at, or a few steps ahead, on ground somebody can stand on. */
function risingOf({ hero, room, target: { direction, foe } }: Aimed): Circle {
	let { ahead, radius, short } = RISING;
	let most = foe === null ? ahead : Math.hypot(foe.x - hero.x, foe.y - hero.y) - short;
	for (let far = Math.max(short, most); far > 0; far -= 6) {
		let spot = pointAhead(room, hero, direction, far);
		if (!isBlocked({ room }, spot)) return { ...spot, radius };
	}
	return { x: hero.x, y: hero.y, radius };
}

/** A spell that calls an ally, which rises where the aim shows. */
export function calling(ally: AllyKind): Craft {
	return {
		shapes: (aimed) => ({ circles: [risingOf(aimed)], foes: [] }),
		release: (release) => release.world.call(ally, risingOf(aimedOf(release)), release.cast),
	};
}
