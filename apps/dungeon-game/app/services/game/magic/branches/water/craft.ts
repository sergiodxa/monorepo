/**
 * What water does: a jet that pushes, columns that burst from the floor, and a wave that crosses the room and
 * takes along whoever it meets, until a wall stops them both.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, Vector } from "../../../types";
import type { Aimed, Circle, Craft } from "../../craft";
import type { Current, SpellField, SpellWorld, SpellZone } from "../../field";
import type { Crafts } from "../crafts";

import { isDoorway, isSpellClear, isWall, stopsSpell } from "../../../floor";
import { isBeaten, isUnseen, swayOf } from "../../../foes/state";
import { move } from "../../../movement";
import { nearestTo } from "../../aim";
import { aimedOf, calling, landingOf, openZone, throwBolts } from "../../craft";
import { SPELLBOOK } from "../../spells";

import { CRASH, GEYSER, TIDE } from "./balance";

/** How high over a foe's feet its middle is, where a wall is looked for. */
const WAIST = 3;

/** Where the columns burst: under the foe aimed at, and then under the ones nearest to it. */
function geysersOf(aimed: Aimed): Circle[] {
	let { effects, room } = aimed;
	let radius = effects.has("reach") ? GEYSER.wider : GEYSER.radius;
	let first = landingOf(aimed, GEYSER.ahead);
	let others = effects.has("multiply")
		? nearestTo(first, room.foes)
				.filter((foe) => {
					let far = Math.hypot(foe.x - first.x, foe.y - first.y);
					return far > radius && far <= GEYSER.apart && !isUnseen(foe) && !isBeaten(foe);
				})
				.slice(0, GEYSER.count - 1)
		: [];
	return [first, ...others].map(({ x, y }) => ({ x, y, radius }));
}

/** Floor that bubbles for a moment and bursts, which hits each foe once however many columns reach it. */
const BURSTS: Craft = {
	shapes: (aimed) => ({ circles: geysersOf(aimed) }),
	release: (release) => {
		let { cast, field } = release;
		let struck = new Set<number>();
		for (let circle of geysersOf(aimedOf(release))) {
			field.falls.push({ kind: "geyser", cast, ...circle, time: 0, length: GEYSER.warns, struck });
		}
	},
};

/** Where each swell of a wave rises, in a row across its way; what a wall hides from the character stays out. */
function swellsOf({ effects, hero, room, target }: Aimed): Circle[] {
	let { direction } = target;
	let count = effects.has("reach") ? TIDE.more : TIDE.count;
	return Array.from({ length: count }, (_, index) => {
		let side = (index - (count - 1) / 2) * TIDE.apart;
		return {
			x: hero.x + direction.x * TIDE.ahead - direction.y * side,
			y: hero.y + direction.y * TIDE.ahead + direction.x * side,
			radius: TIDE.radius,
		};
	}).filter((swell) => !stopsSpell(room, swell.x, swell.y) && isSpellClear(room, hero, swell));
}

/** The wave as the aim shows it: the row it rises in, and as far as it can go. */
function rowOf({ effects, hero, target: { direction } }: Aimed): Vector & {
	half: Vector;
	radius: number;
} {
	let half = (((effects.has("reach") ? TIDE.more : TIDE.count) - 1) / 2) * TIDE.apart;
	return {
		x: hero.x + direction.x * TIDE.ahead,
		y: hero.y + direction.y * TIDE.ahead,
		half: { x: -direction.y * half, y: direction.x * half },
		radius: TIDE.radius,
	};
}

/** A wave that crosses the room, and a second one behind it once the spell has learned to. */
const WAVES: Craft = {
	shapes: (aimed) => ({
		wall: rowOf(aimed),
		foes: [],
		reach: SPELLBOOK["tidal-wave"].numbers.range,
	}),
	release: (release) => {
		let { cast, target } = release;
		let velocity = { x: target.direction.x * TIDE.speed, y: target.direction.y * TIDE.speed };
		for (let wave = 0; wave < (cast.effects.has("multiply") ? 2 : 1); wave++) {
			let current: Current = { velocity, taken: new Map(), crashed: new Set() };
			let next = new Map<number, number>();
			for (let swell of swellsOf(aimedOf(release))) {
				let zone = { kind: "swell", ...swell, time: -wave * TIDE.again, every: Infinity } as const;
				openZone(
					{ ...release, cast: { ...cast, lasts: 1 } },
					{ ...zone, length: TIDE.time, current, next },
				);
			}
		}
	},
};

/** Whether a swell has met something it breaks on: whatever stops a spell, or a doorway. */
function breaks({ room }: SpellWorld, { x, y }: SpellZone, { velocity }: Current): boolean {
	let ahead = { x: x + (velocity.x / TIDE.speed) * 8, y: y + (velocity.y / TIDE.speed) * 8 };
	return stopsSpell(room, ahead.x, ahead.y) || isDoorway(room, ahead.x, ahead.y);
}

/** Whether a wall is right ahead of a foe that a wave has just failed to move. */
function isAgainstWall({ room }: SpellWorld, foe: Foe, { velocity }: Current): boolean {
	let x = foe.x + (velocity.x / TIDE.speed) * CRASH.near;
	let y = foe.y - WAIST + (velocity.y / TIDE.speed) * CRASH.near;
	return isWall(room, x, y);
}

/** Throws a foe against the wall its wave took it to, once for each wave. */
function crash(
	world: SpellWorld,
	{ bite, cast, power }: SpellZone,
	foe: Foe,
	field: SpellField,
): void {
	world.emit({ kind: "impact", spell: cast.spell, x: foe.x, y: foe.y - WAIST });
	field.strike(world, cast, foe, { power: power * CRASH.power, bite: bite * CRASH.bite });
}

/**
 * Moves a swell and whoever it has taken, as much as their weight gives in. Each foe goes with a single swell of
 * its wave, and one it carries whole has no feet on the floor to act from.
 */
function sweep(world: SpellWorld, zone: SpellZone, seconds: number, field: SpellField): void {
	let { current } = zone;
	if (current === undefined || zone.time < 0) return;
	let { crashed, taken, velocity } = current;
	if (breaks(world, zone, current)) zone.length = zone.time;
	else {
		zone.x += velocity.x * seconds;
		zone.y += velocity.y * seconds;
	}
	for (let foe of world.room.foes.slice()) {
		let sways = swayOf(foe);
		let isNear = Math.hypot(foe.x - zone.x, foe.y - zone.y) <= zone.radius;
		if (sways === 0 || !isNear || foe.isDummy === true || isUnseen(foe) || isBeaten(foe)) continue;
		if ((taken.get(foe.id) ?? zone) !== zone) continue;
		taken.set(foe.id, zone);
		let far = seconds * sways;
		let met = move(world.room, foe, { x: velocity.x * far, y: velocity.y * far }, { foe: true });
		if (sways >= CRASH.sways && foe.action.kind === "stagger") {
			foe.action.length = Math.max(foe.action.length, foe.action.time + CRASH.adrift);
		}
		if (!met || sways < CRASH.sways || crashed.has(foe.id)) continue;
		if (!isAgainstWall(world, foe, current)) continue;
		crashed.add(foe.id);
		crash(world, zone, foe, field);
	}
}

/** What the branch of water does. */
export const WATER: Crafts<"water"> = {
	spells: {
		"water-jet": { release: (release) => throwBolts(release) },
		geyser: BURSTS,
		"tidal-wave": WAVES,
		cyclops: calling("cyclops"),
	},
	zones: { swell: { tend: sweep } },
	falls: { geyser: {} },
};
