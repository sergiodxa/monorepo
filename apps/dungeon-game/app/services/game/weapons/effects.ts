/**
 * What a hit does to a foe besides its wound: stun, push, pierce, burn, slow, poison and soak. A weapon, an
 * arrow, a spell and a piece of gear all call the same functions, so an effect always means one thing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DamageType } from "../damage";
import type { EffectId, Foe, Property, Vector } from "../types";

import { isBoss } from "../foes/bosses";

/** What the effects that last do while they last. */
export const AILMENTS = {
	/** What a slowed foe's time is multiplied by: it walks, signals and rests at this pace. */
	slow: 0.55,
	/** The life and the stamina poison takes each second, past any armor. */
	poison: { life: 0.14, stamina: 16 },
	/** What lightning and ice are multiplied by on a soaked foe, and on a boss, whose long fight adds up more of them. */
	soak: { common: 1.25, boss: 1.15 },
	/** The longest any of them can last, however many times it is given. */
	most: 8,
} as const;

/** The effects that go with a hit, each missing one being none. */
export interface HitEffects {
	/** Seconds left open besides the plain hit's. */
	stun?: number;
	/** The extra push, as a share of the plain hit's. */
	push?: number;
	/** The share of armor ignored, from 0 to 1. */
	pierce?: number;
	/** Seconds on fire. */
	burn?: number;
	/** Seconds slowed. */
	slow?: number;
	/** Seconds poisoned. */
	poison?: number;
	/** Seconds soaked. */
	soak?: number;
	/** Pixels the character is pulled toward whoever hit them; below zero, pushed away. */
	drag?: number;
}

/** The effects a hit carries on its own, in the order they are added up. */
const ON_HIT = ["stun", "push", "pierce", "burn", "slow", "poison"] as const;

/** The types of damage that go through water, and hurt a soaked foe more. */
const THROUGH_WATER: ReadonlySet<DamageType> = new Set(["lightning", "ice"] as const);

/** Seconds of slowness for a whole share of speed lost, which is how items measure it. */
const SLOWED_FOR = 8;

/** How much of an effect some properties give together. */
export function amountOf(properties: ReadonlyArray<Property>, effect: EffectId): number {
	return properties.reduce((sum, one) => (one.effect === effect ? sum + one.amount : sum), 0);
}

/** Adds up the effects of two hits that land as one. */
export function joinEffects(one: HitEffects = {}, other: HitEffects = {}): HitEffects {
	let sum: HitEffects = {};
	for (let effect of ON_HIT) {
		let amount = (one[effect] ?? 0) + (other[effect] ?? 0);
		if (amount > 0) sum[effect] = effect === "pierce" ? Math.min(1, amount) : amount;
	}
	let soaked = (one.soak ?? 0) + (other.soak ?? 0);
	if (soaked > 0) sum.soak = soaked;
	return sum;
}

/** Adds up what a move does and what the properties of a weapon add to it. */
export function effectsOfHit(
	move: Partial<Record<EffectId, number>> = {},
	properties: ReadonlyArray<Property> = [],
): HitEffects {
	let sum: HitEffects = {};
	for (let effect of ON_HIT) {
		let amount = (move[effect] ?? 0) + amountOf(properties, effect);
		sum[effect] = effect === "slow" ? amount * SLOWED_FOR : amount;
	}
	return joinEffects(sum);
}

/**
 * Leaves a foe open for some seconds. An opening already longer stays as it is, so a quick hit never
 * cuts one short.
 */
export function stun(foe: Foe, seconds: number): void {
	let { action } = foe;
	let open = action.kind === "stagger" ? action.length - action.time : 0;
	let push = action.kind === "stagger" ? action.push : { x: 0, y: 0 };
	foe.action = { kind: "stagger", time: 0, length: Math.max(open, seconds), push };
}

/** Pushes a foe along a direction, which also breaks what it was doing for a moment. */
export function push(foe: Foe, direction: Vector, speed: number): void {
	stun(foe, 0.2);
	if (foe.action.kind !== "stagger") return;
	foe.action.push = { x: direction.x * speed, y: direction.y * speed };
}

/** The longer of what is left and what is given, never past the most an effect lasts. */
function lasting(left: number, seconds: number): number {
	return Math.min(AILMENTS.most, Math.max(left, seconds));
}

/** Whether a foe is soaked: lightning and ice hurt it more, and it cannot catch fire until it dries. */
export function isSoaked({ soaked }: Pick<Foe, "soaked">): boolean {
	return soaked > 0;
}

/** Soaks a foe for some seconds, which puts out the fire on it. */
export function soak(foe: Foe, seconds: number): void {
	foe.soaked = lasting(foe.soaked, seconds);
	if (isSoaked(foe)) foe.burning = 0;
}

/** What a hit with a type of damage is multiplied by for the water on a foe. */
export function throughWater(
	foe: Pick<Foe, "soaked" | "species">,
	damage: DamageType | undefined,
): number {
	if (!isSoaked(foe) || damage === undefined || !THROUGH_WATER.has(damage)) return 1;
	return isBoss(foe.species) ? AILMENTS.soak.boss : AILMENTS.soak.common;
}

/** Sets a foe on fire for some seconds, unless it is soaked; the engine burns it from then on. */
export function burn(foe: Foe, seconds: number): void {
	if (isSoaked(foe)) return;
	foe.burning = lasting(foe.burning, seconds);
}

/** Slows everything a foe does for some seconds. */
export function slow(foe: Foe, seconds: number): void {
	foe.slowed = lasting(foe.slowed, seconds);
}

/** Poisons a foe for some seconds. */
export function poison(foe: Foe, seconds: number): void {
	foe.poisoned = lasting(foe.poisoned, seconds);
}

/** Gives a foe what stays with it after a hit: water, fire, slowness and poison. */
export function leave(foe: Foe, effects: HitEffects): void {
	if (effects.soak !== undefined) soak(foe, effects.soak);
	if (effects.burn !== undefined) burn(foe, effects.burn);
	if (effects.slow !== undefined) slow(foe, effects.slow);
	if (effects.poison !== undefined) poison(foe, effects.poison);
}

/** Leaves silk around a foe that has just been thrown off balance, for as long as it stays so. */
export function wrap(foe: Foe, again = 0): void {
	foe.wrapped = { isHeld: foe.action.kind === "stagger", again };
}

/** Takes the silk off a foe that moves again, and forgets it once it can be wrapped anew. */
function unwrap(foe: Foe, seconds: number): void {
	let { wrapped } = foe;
	if (wrapped === undefined) return;
	wrapped.again -= seconds;
	wrapped.isHeld &&= foe.action.kind === "stagger";
	if (wrapped.again <= 0 && !wrapped.isHeld) delete foe.wrapped;
}

/** How much of a step a foe lives through, which is less while it is slowed. */
export function paceOf(foe: Foe): number {
	return foe.slowed > 0 ? AILMENTS.slow : 1;
}

/** Runs the slow, the water, the poison and the silk of a foe for a step. The caller removes one left without life. */
export function stepAilments(foe: Foe, seconds: number): void {
	unwrap(foe, seconds);
	foe.slowed = Math.max(0, foe.slowed - seconds);
	foe.soaked = Math.max(0, foe.soaked - seconds);
	if (foe.poisoned <= 0) return;
	foe.poisoned = Math.max(0, foe.poisoned - seconds);
	foe.life = Math.max(0, foe.life - AILMENTS.poison.life * seconds);
	foe.stamina = Math.max(0, foe.stamina - AILMENTS.poison.stamina * seconds);
}
