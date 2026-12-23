/**
 * How a hit resolves, for the character and for foes alike: dodged, blocked, stopped by armor, or a
 * wound. Each step only sees what the one before it let through.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Facing, Protection, Vector } from "./types";

import { BLOCK_COST, PARRY, WEAR } from "./balance";

/** The direction each facing looks at. */
export const FACINGS: Readonly<Record<Facing, Vector>> = {
	down: { x: 0, y: 1 },
	up: { x: 0, y: -1 },
	left: { x: -1, y: 0 },
	right: { x: 1, y: 0 },
};

/** The facing closest to a direction; a perfect diagonal keeps to the side. */
export function facingOf(direction: Vector): Facing {
	if (Math.abs(direction.x) >= Math.abs(direction.y)) return direction.x < 0 ? "left" : "right";
	return direction.y < 0 ? "up" : "down";
}

/** The direction from one point to another, one unit long; the same point gives a step down. */
export function directionTo(from: Vector, to: Vector): Vector {
	let x = to.x - from.x;
	let y = to.y - from.y;
	let length = Math.hypot(x, y);
	return length === 0 ? { x: 0, y: 1 } : { x: x / length, y: y / length };
}

/** An attack on its way. */
export interface Hit {
	power: number;
	/** The way the attack travels, which decides whether a shield is in front of it. */
	direction: Vector;
	/** Whether it lands before the target knows about it, so armor does not stop it. */
	surprise?: boolean;
}

/** A raised shield. */
export interface Guard {
	facing: Facing;
	/** How long it has been up. */
	time: number;
	condition: number;
	/** Multiplies how fast it wears and what a block costs; missing values are the plain ones. */
	wear?: number;
	cost?: number;
}

/** Everything that stands between a hit and a wound. */
export interface Defense {
	dodging: boolean;
	guard: Guard | null;
	stamina: number;
	/** Multiplies the stamina a block costs. */
	cost: number;
	armor: Protection;
}

/** What became of a hit, and what is left of the defense after it. */
export interface Outcome {
	result: "dodged" | "parried" | "blocked" | "stopped" | "wounded";
	/** Whether a shield was in the way without the stamina to hold it. */
	broken: boolean;
	stamina: number;
	shield: number;
	armor: number;
}

/** The narrowest angle a shield covers, as the cosine between its front and the attack. */
const SHIELD_FRONT = 0.35;

/** Whether a shield is up, whole, and in front of the attack. */
function covers(guard: Guard, direction: Vector): boolean {
	let front = FACINGS[guard.facing];
	let facingIt = -(front.x * direction.x + front.y * direction.y);
	return guard.condition > 0 && facingIt > SHIELD_FRONT;
}

/** The strongest hit armor stops right now, which falls as it wears. */
export function armorLimit(armor: Protection): number {
	return armor.protection * armor.condition;
}

/** Resolves a hit in order, leaving the defense it was given untouched. */
export function resolveHit(defense: Defense, hit: Hit): Outcome {
	let outcome: Outcome = {
		result: "wounded",
		broken: false,
		stamina: defense.stamina,
		shield: defense.guard?.condition ?? 0,
		armor: defense.armor.condition,
	};
	if (defense.dodging) return { ...outcome, result: "dodged" };

	let { guard } = defense;
	if (guard !== null && covers(guard, hit.direction)) {
		if (guard.time <= PARRY.window) return { ...outcome, result: "parried" };
		let cost = hit.power * BLOCK_COST * defense.cost * (guard.cost ?? 1);
		outcome.shield = Math.max(0, guard.condition - hit.power * WEAR.shield * (guard.wear ?? 1));
		if (defense.stamina >= cost) {
			return { ...outcome, result: "blocked", stamina: defense.stamina - cost };
		}
		outcome.stamina = 0;
		outcome.broken = true;
	}

	let stops = hit.surprise !== true && armorLimit(defense.armor) >= hit.power;
	let worn = hit.power * (stops ? WEAR.armor : WEAR.through) * (defense.armor.wear ?? 1);
	outcome.armor = Math.max(0, defense.armor.condition - worn);
	if (stops) {
		return { ...outcome, result: "stopped" };
	}
	return outcome;
}

/** Whether a target is within reach of a blade and inside the arc it covers. */
export function inArc(
	from: Vector,
	target: Vector,
	{ facing, reach, arc }: { facing: Facing; reach: number; arc: number },
): boolean {
	let x = target.x - from.x;
	let y = target.y - from.y;
	let distance = Math.hypot(x, y);
	if (distance > reach) return false;
	if (distance < 8 || arc >= Math.PI) return true;
	let front = FACINGS[facing];
	return (x * front.x + y * front.y) / distance >= Math.cos(arc);
}
