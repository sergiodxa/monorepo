/**
 * What the portals do: they put the character further ahead or in the place of a foe, and keep two doors
 * open that carry whoever goes through, and whatever flies.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, Vector } from "../../../types";
import type { Aimed, Circle, Craft, Release } from "../../craft";
import type { SpellField, SpellWorld, SpellZone } from "../../field";
import type { Crafts } from "../crafts";

import { directionTo } from "../../../combat";
import { isBeaten, isDodging, isUnseen, swayOf } from "../../../foes/state";
import { isGreat } from "../../../foes/stray";
import { move } from "../../../movement";
import { slow } from "../../../weapons/effects";
import { pointAhead } from "../../aim";
import { aimedOf, calling, landingOf, openZone, turned } from "../../craft";

import { ARRIVES, BLINK, DOORS, SWAP } from "./balance";
import { distanceFrom, isOpen, settle, strideAhead } from "./spots";

/** The turns the far door tries, in order, when there is no room for it where it was aimed. */
const TURNS = [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, Math.PI] as const;

/** How far over the feet what flies goes through a door. */
const HAND = 4;

/** Who has gone through each pair of doors and still stands in one, who has to step out to go back. */
const INSIDE = new WeakMap<SpellZone["next"], Set<object>>();

/** Whether a portal can touch a foe now. */
function isWithin(foe: Foe): boolean {
	return !isBeaten(foe) && !isUnseen(foe) && !isDodging(foe);
}

/** Whether a portal can take a foe somewhere else, which no boss, nobody who fights alone and nothing rooted lets it. */
function isMovable(foe: Foe): boolean {
	return !isGreat(foe) && foe.isDummy !== true && swayOf(foe) > 0;
}

/** Where a blink comes out: as far as it goes, or as the player chose. */
function blinkOf({ effects, hero, room, target: { direction, far = 1 } }: Aimed): Vector {
	let most = effects.has("reach") ? BLINK.further : BLINK.reach;
	return strideAhead(room, hero, direction, most * (0.35 + 0.65 * far));
}

/** Takes the character ahead and wounds whoever is on the way, and around the end once it has learned to. */
const STEP: Craft = {
	shapes: (aimed) => ({ circles: [{ ...blinkOf(aimed), radius: BLINK.wide }], foes: [] }),
	release: (release) => {
		let { cast, field, target, world } = release;
		let from = { x: world.hero.x, y: world.hero.y };
		let to = blinkOf(aimedOf(release));
		let struck = new Set<number>();
		world.place(to, ARRIVES);
		world.emit({ kind: "explosion", spell: cast.spell, ...to, to: from, radius: BLINK.wide });
		for (let foe of world.room.foes.slice()) {
			if (distanceFrom(foe, from, to) > BLINK.wide) continue;
			struck.add(foe.id);
			field.strike(world, cast, foe, { direction: target.direction });
		}
		if (!cast.effects.has("explode")) return;
		let { bite, radius, share } = BLINK.burst;
		field.burst(world, cast, to, { power: cast.power * share, radius, struck, bite });
	},
};

/** Changes the places of the character and a foe, unless either would be left where nobody can stand. */
function change(world: SpellWorld, foe: Foe): void {
	let { hero, room } = world;
	let [there, here] = [
		{ x: foe.x, y: foe.y },
		{ x: hero.x, y: hero.y },
	];
	let spot = settle(room, here, there);
	if (!isMovable(foe) || spot === null || !isOpen(room, there, here)) return;
	Object.assign(foe, spot);
	world.place(there, ARRIVES);
}

/** Changes places with the foe aimed at and leaves it dazed, with what the spell has learned to do on the way. */
function swap({ cast, field, target, world }: Release): void {
	let { hero, room } = world;
	let { foe } = target;
	if (foe === null || !isWithin(foe)) {
		let end = pointAhead(room, hero, target.direction, BLINK.reach);
		world.emit({ kind: "impact", spell: cast.spell, ...end });
		return;
	}
	let to = { x: foe.x, y: foe.y };
	change(world, foe);
	let { x, y } = foe;
	world.emit({ kind: "explosion", spell: cast.spell, x, y, to, radius: SWAP.burst.radius });
	let daze = cast.effects.has("endure") ? SWAP.longer : SWAP.daze;
	field.strike(world, cast, foe, {
		direction: directionTo(hero, foe),
		stagger: isGreat(foe) ? SWAP.brief : daze,
	});
	if (!cast.effects.has("explode")) return;
	let { bite, radius, share } = SWAP.burst;
	field.burst(
		world,
		cast,
		{ x, y },
		{ power: cast.power * share, radius, struck: new Set([foe.id]), bite },
	);
}

/** The free spots around the character at a distance, the ones closest to a direction first. */
function spotsAt({ hero, room }: Aimed, way: Vector, distance: number): Vector[] {
	return TURNS.map((turn) => pointAhead(room, hero, turned(way, turn), distance))
		.map((aim) => settle(room, aim, hero))
		.filter((spot) => spot !== null);
}

/**
 * The two doors, or none without room for both: the first ahead of the character and the other where it is
 * aimed. A foe too close to fit one on each side gets the far door, and the near one opens to a side.
 */
function doorsOf(aimed: Aimed): readonly [Circle, Circle] | null {
	let { hero, room, target } = aimed;
	let { ahead, apart, near, radius } = DOORS;
	let aim = settle(room, landingOf(aimed, ahead), hero);
	let fars = [...(aim === null ? [] : [aim]), ...spotsAt(aimed, target.direction, ahead)];
	let nears = spotsAt(aimed, target.direction, near);
	for (let far of fars) {
		let first = nears.find(({ x, y }) => Math.hypot(x - far.x, y - far.y) >= apart);
		if (first === undefined) continue;
		return [
			{ ...first, radius },
			{ ...far, radius },
		];
	}
	return null;
}

/** The two ends of a pair of doors, the one by the character first. */
export function endsOf({ half, x, y }: Pick<SpellZone, "half" | "x" | "y">): [Vector, Vector] {
	return [
		{ x: x - half.x, y: y - half.y },
		{ x: x + half.x, y: y + half.y },
	];
}

/** The door somebody is in, by its number, or -1 out of both. */
function doorAt(ends: ReadonlyArray<Vector>, { x, y }: Vector): number {
	return ends.findIndex((end) => Math.hypot(end.x - x, end.y - y) <= DOORS.radius);
}

/** Opens the two doors, and shuts the ones that were open. Friends already standing in one have to step out first. */
function open(release: Release): void {
	let { cast, field, world } = release;
	let doors = doorsOf(aimedOf(release));
	if (doors === null) return;
	field.zones = field.zones.filter(({ kind }) => kind !== "doors");
	let [first, second] = doors;
	let next: SpellZone["next"] = new Map();
	let friends = [world.hero, ...world.travelers];
	INSIDE.set(next, new Set(friends.filter((one) => doorAt(doors, one) >= 0)));
	openZone(release, {
		kind: "doors",
		x: (first.x + second.x) / 2,
		y: (first.y + second.y) / 2,
		half: { x: (second.x - first.x) / 2, y: (second.y - first.y) / 2 },
		radius: DOORS.radius,
		length: cast.effects.has("endure") ? DOORS.longer : DOORS.time,
		every: 0,
		next,
	});
	let { spell } = cast;
	let { radius } = DOORS;
	world.emit({ kind: "explosion", spell, x: first.x, y: first.y, radius });
	world.emit({
		kind: "explosion",
		spell,
		x: second.x,
		y: second.y,
		to: { x: first.x, y: first.y },
		radius,
	});
}

/** What a door needs to carry somebody. */
interface Passage {
	world: SpellWorld;
	zone: SpellZone;
	field: SpellField;
	ends: readonly [Vector, Vector];
	inside: Set<object>;
}

/** Hurts whoever is around somebody that comes out of a door, once the spell has learned to. */
function comeOut({ field, world, zone: { cast } }: Passage, at: Vector, except?: Foe): void {
	world.emit({ kind: "impact", spell: cast.spell, x: at.x, y: at.y });
	if (!cast.effects.has("explode")) return;
	let { bite, radius, share } = DOORS.burst;
	let struck = new Set(except === undefined ? [] : [except.id]);
	field.burst(world, cast, at, { power: cast.power * share, radius, struck, bite });
}

/** The other end for somebody who has just stepped in a door, or null for anyone out of both or who has just come out. */
function exitOf({ ends, inside }: Passage, one: Vector): Vector | null {
	let door = doorAt(ends, one);
	if (door < 0) inside.delete(one);
	if (door < 0 || inside.has(one)) return null;
	inside.add(one);
	return ends[1 - door]!;
}

/** Takes the foes that step in a door to the other, hurt and dazed. One nothing can move is only hurt. */
function carryFoes(passage: Passage): void {
	let { field, world, zone } = passage;
	for (let foe of world.room.foes.slice()) {
		if (!isWithin(foe) || zone.time < (zone.next.get(foe.id) ?? 0)) {
			if (doorAt(passage.ends, foe) < 0) passage.inside.delete(foe);
			continue;
		}
		if (!isMovable(foe)) passage.inside.delete(foe);
		let exit = exitOf(passage, foe);
		if (exit === null) continue;
		let direction = directionTo(foe, exit);
		if (isMovable(foe)) Object.assign(foe, { x: exit.x, y: exit.y });
		zone.next.set(foe.id, zone.time + DOORS.again);
		let stagger = isGreat(foe) ? DOORS.brief : DOORS.daze;
		field.strike(world, zone.cast, foe, { direction, stagger });
		if (zone.cast.effects.has("slow")) slow(foe, DOORS.slows);
		comeOut(passage, foe, foe);
	}
}

/** Draws the foes near a door to it, each as much as it gives in, once the spell reaches further. */
function drawIn({ ends, inside, world, zone }: Passage, seconds: number): void {
	let { radius, speed } = DOORS.draws;
	for (let foe of world.room.foes) {
		if (!isWithin(foe) || !isMovable(foe) || inside.has(foe)) continue;
		if (zone.time < (zone.next.get(foe.id) ?? 0)) continue;
		let near = ends.find((end) => Math.hypot(end.x - foe.x, end.y - foe.y) <= radius);
		if (near === undefined) continue;
		let way = directionTo(foe, near);
		let far = speed * swayOf(foe) * seconds;
		move(world.room, foe, { x: way.x * far, y: way.y * far }, { foe: true });
	}
}

/** Carries everything that has got to a door in a step: the character, allies, whatever flies, and foes. */
function carry(world: SpellWorld, zone: SpellZone, seconds: number, field: SpellField): void {
	let inside = INSIDE.get(zone.next) ?? new Set();
	let passage: Passage = { world, zone, field, ends: endsOf(zone), inside };
	let out = exitOf(passage, world.hero);
	if (out !== null) {
		world.place(out, ARRIVES);
		comeOut(passage, out);
	}
	for (let one of [...world.travelers, ...field.bolts]) {
		let exit = exitOf(passage, one);
		if (exit === null) continue;
		let isFlying = "velocity" in one;
		Object.assign(one, { x: exit.x, y: exit.y - (isFlying ? HAND : 0) });
		if (!isFlying) comeOut(passage, exit);
	}
	if (zone.cast.effects.has("reach")) drawIn(passage, seconds);
	carryFoes(passage);
}

/** What the branch of portals does. */
export const PORTAL_CRAFTS: Crafts<"portals"> = {
	spells: {
		blink: STEP,
		swap: {
			shapes: ({ target }) => ({ foes: target.foe === null ? [] : [target.foe] }),
			release: swap,
		},
		"two-doors": {
			shapes: (aimed) => ({ circles: doorsOf(aimed) ?? [], foes: [] }),
			release: open,
		},
		"winged-messenger": calling("winged-messenger"),
	},
	zones: { doors: { isQuiet: true, tend: carry } },
	falls: {},
};
