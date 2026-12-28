/**
 * What energy does: an orb that flies after its foe, a beam that goes on while its button is held, and a burst as
 * strong as the mana that is left.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Room, Vector } from "../../../types";
import type { Aimed, Circle, Craft, Release } from "../../craft";
import type { Cast, SpellZone } from "../../field";
import type { Crafts } from "../crafts";

import { stopsSpell } from "../../../floor";
import { pointAhead } from "../../aim";
import { aimedOf, calling, openZone, throwBolts, turned } from "../../craft";
import { SPELLBOOK } from "../../spells";

import { BEAM, OVERFLOW, SURGE } from "./balance";

/** One straight part of a beam, between its two ends. */
interface Stretch {
	from: Vector;
	to: Vector;
}

/** The way something straight goes on after it meets a wall at the end of its path. */
function reflected(room: Room, at: Vector, way: Vector): Vector {
	let next = { x: at.x + way.x * 4, y: at.y + way.y * 4 };
	let isAcross = stopsSpell(room, next.x, at.y);
	let isAlong = stopsSpell(room, at.x, next.y);
	let isCorner = isAcross === isAlong;
	return {
		x: isAcross || isCorner ? -way.x : way.x,
		y: isAlong || isCorner ? -way.y : way.y,
	};
}

/** The path of a beam: up to the first thing solid, and a little further off it once it bounces. */
function pathOf({ effects, hero, room, spell }: Omit<Aimed, "target">, way: Vector): Stretch[] {
	let { range } = SPELLBOOK[spell].numbers;
	let to = pointAhead(room, hero, way, range);
	let far = Math.hypot(to.x - hero.x, to.y - hero.y);
	let from = pointAhead(room, hero, way, Math.min(far, BEAM.from));
	if (!effects.has("bounce") || far > range - 8) return [{ from, to }];
	return [
		{ from, to },
		{ from: to, to: pointAhead(room, to, reflected(room, to, way), BEAM.bounce) },
	];
}

/** The middle of a stretch, and from there to its end. */
function lineOf({ from, to }: Stretch): Pick<SpellZone, "half" | "x" | "y"> {
	let half = { x: (to.x - from.x) / 2, y: (to.y - from.y) / 2 };
	return { x: from.x + half.x, y: from.y + half.y, half };
}

/** The parts of the beam a cast keeps in the room, from the one that leaves the character. */
function partsOf({ cast, field }: Release): SpellZone[] {
	return field.zones.filter((zone) => zone.cast === cast);
}

/** The way each beam goes now, which turns toward where the player points. */
const WAYS = new WeakMap<Cast, Vector>();

/** Turns a way toward another by as much as it can in a step. */
function turnedTo(way: Vector, to: Vector, most: number): Vector {
	let off = Math.atan2(way.x * to.y - way.y * to.x, way.x * to.x + way.y * to.y);
	return Math.abs(off) <= most ? to : turned(way, Math.sign(off) * most);
}

/** Lays the beam along its path, with a rhythm all of its parts share, so nobody is hit twice by the same one. */
function lay(release: Release, way: Vector): void {
	let { cast } = release;
	let parts = partsOf(release);
	let {
		length = SPELLBOOK[cast.spell].held!.least,
		next = new Map<number, number>(),
		time = 0,
	} = parts[0] ?? {};
	WAYS.set(cast, way);
	release.field.zones = release.field.zones.filter((zone) => !parts.includes(zone));
	for (let stretch of pathOf(aimedOf(release), way)) {
		openZone(release, {
			kind: "energy-beam",
			...lineOf(stretch),
			radius: cast.effects.has("reach") ? BEAM.wider : BEAM.radius,
			length: Math.max(length, time + BEAM.fades),
			every: BEAM.every,
			next,
			time,
		});
	}
}

/** A line of light that goes on while its button is held, and follows the aim. */
const LINE_OF_LIGHT: Craft = {
	release: (release) => lay(release, release.target.direction),
	sustain: (release, seconds) => {
		let { direction } = release.target;
		let way = WAYS.get(release.cast) ?? direction;
		lay(release, turnedTo(way, direction, BEAM.turns * seconds));
	},
};

/** What an overflow covers around the character. */
function burstOf({ effects, hero }: Aimed): Circle {
	let radius = effects.has("reach") ? OVERFLOW.wider : OVERFLOW.radius;
	return { x: hero.x, y: hero.y, radius };
}

/** Lets out a burst as strong as the share of the bar that is left, and a second one once it multiplies. */
function overflow(release: Release): void {
	let { cast, field, world } = release;
	let circle = burstOf(aimedOf(release));
	let { empty, full } = OVERFLOW;
	let strength = empty + (full - empty) * (cast.brim ?? 0);
	let power = cast.power * strength;
	let bite = SPELLBOOK[cast.spell].numbers.bite * strength;
	world.emit({ kind: "explosion", spell: cast.spell, ...circle });
	field.burst(world, cast, circle, { power, bite, radius: circle.radius });
	if (!cast.effects.has("multiply")) return;
	let wave = { ...cast, power: power * SURGE.share };
	field.falls.push({ kind: "surge", cast: wave, ...circle, time: 0, length: SURGE.after });
}

/** A burst around the character. */
const BURST_OF_MANA: Craft = {
	shapes: (aimed) => ({ circles: [burstOf(aimed)], foes: [], reach: 0 }),
	release: overflow,
};

/** What the branch of energy does. */
export const ENERGY: Crafts<"energy"> = {
	spells: {
		"energy-orb": { release: (release) => throwBolts(release) },
		"energy-beam": LINE_OF_LIGHT,
		overflow: BURST_OF_MANA,
		"energy-spirit": calling("energy-spirit"),
	},
	zones: { "energy-beam": {} },
	falls: { surge: {} },
};
