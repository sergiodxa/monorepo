/**
 * What the spells of metal do as they leave: a nail that flies, chains that catch a foe and haul it to the
 * character, and a magnet that draws whoever is around and closes on them. The floor decides how far anybody can
 * be moved, and whoever fights alone stays where they are.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, Vector } from "../../../types";
import type { Aimed, Circle, Craft, Release, ZoneRules } from "../../craft";
import type { SpellField, SpellWorld, SpellZone } from "../../field";
import type { Crafts } from "../crafts";

import { directionTo } from "../../../combat";
import { dummyAt, stopsSpell } from "../../../floor";
import { isBoss } from "../../../foes/bosses";
import { isLone } from "../../../foes/guardian";
import { isBeaten, isDodging, isUnseen, swayOf } from "../../../foes/state";
import { move } from "../../../movement";
import { aimedOf, calling, landingOf, openZone, throwBolts, turned } from "../../craft";

import { CLAMP, HOOK, MAGNET } from "./balance";

/** The size of a foe for a hook, in pixels. */
const BODY = 7;

/** How far from the hand a hook starts, so its chain has a way from the first moment. */
const STARTS = 8;

/** The share of a pull a foe gives in to: nothing for whoever fights alone, and less for the heavy ones. */
function givesIn(foe: Foe): number {
	return isBoss(foe.species) || isLone(foe.species) ? 0 : swayOf(foe);
}

/** Moves a foe toward a place by a step and never past `near`, as far as the floor lets it. */
function pull(
	{ room }: SpellWorld,
	foe: Foe,
	to: Vector,
	{ far, near }: { far: number; near: number },
): void {
	let left = Math.hypot(foe.x - to.x, foe.y - to.y) - near;
	let by = Math.min(left, far * givesIn(foe));
	if (by <= 0) return;
	let way = directionTo(foe, to);
	move(room, foe, { x: way.x * by, y: way.y * by }, { foe: true });
}

/** How far the chains of a spell go. */
function reachOf({ effects }: Pick<Aimed, "effects">): number {
	return effects.has("reach") ? HOOK.further : HOOK.reach;
}

/** Throws a chain, or a fan of them that catches a foe each. */
function throwChains(release: Release): void {
	let { cast, target, world } = release;
	let { x, y } = world.hero;
	let count = cast.effects.has("multiply") ? HOOK.count : 1;
	for (let index = 0; index < count; index++) {
		let way = turned(target.direction, (index - (count - 1) / 2) * HOOK.spread);
		let half = { x: (way.x * STARTS) / 2, y: (way.y * STARTS) / 2 };
		openZone(release, {
			kind: "hook",
			x: x + half.x,
			y: y + half.y,
			half,
			radius: HOOK.radius,
			length: reachOf(cast) / HOOK.speed + HOOK.hauls,
			every: 0,
		});
	}
}

/** The end of a chain where its hook is. */
export function hookOf({ half, x, y }: SpellZone): Vector {
	return { x: x + half.x, y: y + half.y };
}

/** Stretches a chain from the character to where its hook is now. */
function stretch(zone: SpellZone, from: Vector, to: Vector): void {
	zone.half = { x: (to.x - from.x) / 2, y: (to.y - from.y) / 2 };
	zone.x = from.x + zone.half.x;
	zone.y = from.y + zone.half.y;
}

/** Lets a chain go, which only takes a moment to be gone. */
function loosen(zone: SpellZone): void {
	zone.length = zone.time + HOOK.fades;
}

/** Whether a chain is on its way out, with nobody caught and nothing met yet. */
function isFlying({ length, next, time }: SpellZone): boolean {
	return next.size === 0 && length - time > HOOK.fades;
}

/** The foe a hook meets where it is, leaving out those the same cast already caught. */
function metBy({ room }: SpellWorld, { cast }: SpellZone, at: Vector): Foe | undefined {
	return room.foes.find(
		(foe) =>
			foe.isDummy !== true &&
			!cast.reached.has(foe.id) &&
			!isBeaten(foe) &&
			!isUnseen(foe) &&
			!isDodging(foe) &&
			Math.hypot(foe.x - at.x, foe.y - at.y) < HOOK.radius + BODY,
	);
}

/** Hurts the foe a hook has met, and holds on to it unless its shield stopped the hook or nothing moves it. */
function hook(
	world: SpellWorld,
	zone: SpellZone,
	field: SpellField,
	{ direction, foe }: { direction: Vector; foe: Foe },
): void {
	let { cast } = zone;
	world.emit({ kind: "impact", spell: cast.spell, x: foe.x, y: foe.y - 4 });
	let holds = cast.effects.has("stun") ? HOOK.stun : HOOK.holds;
	let passed = field.strike(world, cast, foe, { direction, away: { x: 0, y: 0 }, stagger: holds });
	if (!passed || givesIn(foe) === 0 || !world.room.foes.includes(foe)) {
		loosen(zone);
		return;
	}
	zone.next.set(foe.id, Infinity);
	zone.length = zone.time + HOOK.hauls;
}

/** Sends a hook ahead for a step, until it meets a foe or something solid, or its chain ends. */
function fly(world: SpellWorld, zone: SpellZone, seconds: number, field: SpellField): void {
	let { hero, room } = world;
	let direction = directionTo({ x: 0, y: 0 }, zone.half);
	let from = hookOf(zone);
	let far = HOOK.speed * seconds;
	let at = { x: from.x + direction.x * far, y: from.y + direction.y * far };
	let foe = metBy(world, zone, at);
	if (foe !== undefined) {
		stretch(zone, hero, foe);
		hook(world, zone, field, { direction, foe });
		return;
	}
	let dummy = dummyAt(room, at.x, at.y);
	if (dummy !== undefined) field.strike(world, zone.cast, dummy, { away: direction });
	if (stopsSpell(room, at.x, at.y)) {
		world.emit({ kind: "impact", spell: zone.cast.spell, x: from.x, y: from.y - 4 });
		loosen(zone);
		return;
	}
	stretch(zone, hero, at);
	if (Math.hypot(at.x - hero.x, at.y - hero.y) >= reachOf(zone.cast)) loosen(zone);
}

/** Hauls the foe a chain has caught to the character, and lets it go once it is beside them. */
function haul(world: SpellWorld, zone: SpellZone, seconds: number): void {
	let { hero, room } = world;
	let foe = room.foes.find(({ id }) => zone.next.has(id));
	if (foe === undefined || isBeaten(foe) || isUnseen(foe)) {
		zone.next.clear();
		loosen(zone);
		return;
	}
	pull(world, foe, hero, { far: HOOK.pulls * seconds, near: HOOK.near });
	stretch(zone, hero, foe);
	if (Math.hypot(foe.x - hero.x, foe.y - hero.y) <= HOOK.near + 0.5) {
		zone.next.clear();
		loosen(zone);
	}
}

/** What a chain does all the time: its hook flies, and then it hauls whoever it caught. */
const HOOKS: ZoneRules = {
	isQuiet: true,
	tend(world, zone, seconds, field) {
		if (isFlying(zone)) fly(world, zone, seconds, field);
		else if (zone.next.size > 0) haul(world, zone, seconds);
	},
};

/** What a magnet draws, from where it opens. */
function magnetOf(aimed: Aimed): Circle {
	let radius = aimed.effects.has("reach") ? MAGNET.wider : MAGNET.radius;
	return { ...landingOf(aimed, MAGNET.ahead), radius };
}

/** Draws the foes inside to the middle for a step. */
function draw(world: SpellWorld, zone: SpellZone, seconds: number): void {
	for (let foe of world.room.foes) {
		if (Math.hypot(foe.x - zone.x, foe.y - zone.y) > zone.radius || isUnseen(foe)) continue;
		pull(world, foe, zone, { far: MAGNET.pulls * seconds, near: MAGNET.eye });
	}
}

/** Closes a magnet on whoever is at its middle, and answers how far it reached. */
function close(world: SpellWorld, { cast, power, x, y }: SpellZone, field: SpellField): void {
	let radius = cast.effects.has("reach") ? CLAMP.wider : CLAMP.radius;
	world.emit({ kind: "explosion", spell: cast.spell, x, y, radius });
	field.burst(world, cast, { x, y }, { power, radius, away: { x: 0, y: 0 } });
}

/** Closes a magnet for the first time, and opens it again once its spell has learned to. */
function closeFirst(world: SpellWorld, zone: SpellZone, field: SpellField): void {
	close(world, zone, field);
	let { cast, power, radius, x, y } = zone;
	if (!cast.effects.has("multiply")) return;
	let again = { kind: "clamp", x, y, radius, length: CLAMP.after, every: 0 } as const;
	openZone({ cast, field }, { ...again, power: power * CLAMP.share });
}

/** A magnet on the foe aimed at, or ahead. */
const DRAWING: Craft = {
	shapes: (aimed) => ({ circles: [magnetOf(aimed)] }),
	release: (release) =>
		openZone(release, {
			kind: "magnet",
			...magnetOf(aimedOf(release)),
			length: MAGNET.time,
			every: 0,
		}),
};

/** What the branch of metal does. */
export const METAL: Crafts<"metal"> = {
	spells: {
		nail: { release: (release) => throwBolts(release) },
		chains: { shapes: (aimed) => ({ reach: reachOf(aimed) }), release: throwChains },
		magnet: DRAWING,
		"iron-beast": calling("iron-beast"),
	},
	zones: {
		hook: HOOKS,
		magnet: { isQuiet: true, tend: draw, end: closeFirst },
		clamp: { isQuiet: true, tend: draw, end: close },
	},
	falls: {},
};
