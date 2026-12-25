/**
 * What every spell is made with: the aim it receives, the shape it shows, and the ways to land on a foe
 * or fly to one, which the spells of each branch put together.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, Room, Vector } from "../types";

import type { Target } from "./aim";
import type { Cast, SpellField, SpellWorld, SpellZone } from "./field";
import type { SpellEffect, SpellId } from "./spells";

import { pointAhead } from "./aim";
import { BOLTS, BOUNCE, SPELL_NUMBERS } from "./balance";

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

/** Leaves a round place that hits whoever is inside with all the power of the cast, unless it says other. */
export function openZone(
	{ cast, field }: Pick<Release, "cast" | "field">,
	zone: Pick<SpellZone, "every" | "kind" | "length" | "radius" | "x" | "y"> & Partial<SpellZone>,
): void {
	field.zones.push({
		cast,
		half: { x: 0, y: 0 },
		time: 0,
		power: cast.power,
		bite: SPELL_NUMBERS[cast.spell].bite,
		chase: 0,
		next: new Map(),
		...zone,
	});
}

/** Throws one bolt, or a fan of them that hits each foe once. */
export function throwBolts(release: Release, spell: keyof typeof BOLTS): void {
	let { cast, field, target, world } = release;
	let { count, radius, speed, spread } = BOLTS[spell];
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
			left: SPELL_NUMBERS[spell].range,
			struck,
			bounces: cast.effects.has("bounce") ? BOUNCE.times : 0,
		});
	}
}
