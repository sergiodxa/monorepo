/**
 * What fire does: a ball that flies, a wall across the way the character aims, rocks that fall from the sky
 * and leave the floor burning, and a being of fire who goes first into a fight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Vector } from "../../../types";
import type { Aimed, Circle, Landing, Release } from "../../craft";
import type { SpellZone } from "../../field";
import type { Crafts } from "../crafts";

import { directionTo } from "../../../combat";
import { pointAhead } from "../../aim";
import { LEFTOVER } from "../../balance";
import { aimedOf, calling, landingOf, throwBolts, turned } from "../../craft";
import { SPELLBOOK } from "../../spells";

import { METEOR, WALL } from "./balance";

/** Where a wall rises: across the way the character aims, on the foe aimed at or close to them. */
function wallOf(aimed: Aimed): NonNullable<Landing["wall"]> {
	let { direction } = aimed.target;
	let half = aimed.effects.has("reach") ? WALL.longer : WALL.half;
	return {
		...landingOf(aimed, WALL.ahead),
		half: { x: -direction.y * half, y: direction.x * half },
		radius: WALL.thick,
	};
}

/** What each meteor covers, in the order they fall: the first, and then one at each side. */
function meteorsOf(aimed: Aimed): Circle[] {
	let { effects, room, target } = aimed;
	let center = landingOf(aimed, METEOR.ahead);
	return Array.from({ length: effects.has("multiply") ? METEOR.count : 1 }, (_, index) => {
		let side = turned(target.direction, index % 2 === 0 ? Math.PI / 2 : -Math.PI / 2);
		let at = index === 0 ? center : pointAhead(room, center, side, METEOR.apart);
		return { ...at, radius: METEOR.radius };
	});
}

/** Raises a wall of flames. */
function raiseWall(release: Release): void {
	let { cast, field } = release;
	field.zones.push({
		kind: "wall",
		cast,
		...wallOf(aimedOf(release)),
		time: 0,
		length: WALL.time,
		every: WALL.every,
		power: cast.power,
		bite: SPELLBOOK[cast.spell].numbers.bite,
		chase: 0,
		next: new Map(),
	});
}

/** Calls one meteor, or one and then two more at its sides. */
function callMeteors(release: Release): void {
	let { cast, field } = release;
	for (let [index, circle] of meteorsOf(aimedOf(release)).entries()) {
		let length = METEOR.fall + index * METEOR.between;
		field.falls.push({ kind: "meteor", cast, ...circle, time: 0, length });
	}
}

/** The way a wall pushes a foe: straight back to its side, or away from the character from its middle. */
function awayFrom(zone: SpellZone, foe: Vector): Vector {
	let { half } = zone;
	if (half.x === 0 && half.y === 0) return directionTo(zone, foe);
	let length = Math.hypot(half.x, half.y);
	let normal = { x: half.y / length, y: -half.x / length };
	let side = (foe.x - zone.x) * normal.x + (foe.y - zone.y) * normal.y < -1 ? -1 : 1;
	return { x: normal.x * side, y: normal.y * side };
}

/** What the branch of fire does. */
export const FIRE: Crafts<"fire"> = {
	spells: {
		fireball: { release: (release) => throwBolts(release) },
		"wall-of-flames": { shapes: (aimed) => ({ wall: wallOf(aimed) }), release: raiseWall },
		meteor: { shapes: (aimed) => ({ circles: meteorsOf(aimed) }), release: callMeteors },
		"fire-elemental": calling("fire-elemental"),
	},
	zones: {
		wall: { push: (zone, foe) => (zone.cast.effects.has("push") ? awayFrom(zone, foe) : null) },
		fire: {},
	},
	falls: { meteor: { leaves: { kind: "fire", ...LEFTOVER } } },
};
