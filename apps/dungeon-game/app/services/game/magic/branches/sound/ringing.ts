/**
 * How a blow rings inside a resonance. Every place that resonates keeps the blows it hears and passes them to the
 * others in it a step later; what it does meanwhile is heard by none, so a ring always ends in itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe } from "../../../types";
import type { SpellField, SpellWorld, SpellZone } from "../../field";

import { directionTo } from "../../../combat";
import { OPENING } from "../../balance";
import { SPELLBOOK } from "../../spells";

import { RESONANCE } from "./balance";

/** What a place has heard. */
interface Heard {
	/** The blows of the last step, each with the wounds it was worth. */
	blows: Array<{ foe: Foe; bite: number }>;
	/** How many it has passed on. */
	count: number;
	/** When a ring can stun each foe again, by its id. */
	stuns: Map<number, number>;
	/** Whether it is ringing right now, when no blow is heard. */
	isRinging: boolean;
}

const HEARD = new WeakMap<SpellZone, Heard>();

/** What a place has heard, starting with nothing. */
function heardBy(zone: SpellZone): Heard {
	let heard = HEARD.get(zone) ?? { blows: [], count: 0, stuns: new Map(), isRinging: false };
	HEARD.set(zone, heard);
	return heard;
}

/** Whether somebody stands inside a place. */
function isInside(zone: SpellZone, { x, y }: Foe): boolean {
	return Math.hypot(x - zone.x, y - zone.y) <= zone.radius;
}

/** Has the places that resonate hear a blow on a foe. */
export function hearBlow({ zones }: Pick<SpellField, "zones">, foe: Foe, bite: number): void {
	if (bite < RESONANCE.least) return;
	let places = zones.filter(({ kind }) => kind === "resonance");
	if (places.some((zone) => heardBy(zone).isRinging)) return;
	for (let zone of places) if (isInside(zone, foe)) heardBy(zone).blows.push({ foe, bite });
}

/** Does something in a place while no blow is heard. */
function ringing(zone: SpellZone, act: () => void): void {
	let heard = heardBy(zone);
	heard.isRinging = true;
	act();
	heard.isRinging = false;
}

/** Strikes with a ring a foe that did not receive the blow. */
function ringOn(
	world: SpellWorld,
	field: SpellField,
	{ at, bite, foe, zone }: { at: Foe; bite: number; foe: Foe; zone: SpellZone },
): void {
	let { stuns } = heardBy(zone);
	let { cast, time } = zone;
	let isStunning = cast.effects.has("stun") && time >= (stuns.get(foe.id) ?? 0);
	if (isStunning) stuns.set(foe.id, time + RESONANCE.stuns);
	let stagger = isStunning ? SPELLBOOK[cast.spell].stun! : OPENING.repeated;
	field.strike(world, cast, foe, { bite, away: directionTo(at, foe), stagger });
	world.emit({ kind: "impact", spell: cast.spell, x: foe.x, y: foe.y });
}

/** Passes the blows a place heard to the others inside it. */
export function passBlows(world: SpellWorld, zone: SpellZone, field: SpellField): void {
	let heard = heardBy(zone);
	let { blows } = heard;
	if (blows.length === 0) return;
	heard.blows = [];
	ringing(zone, () => {
		for (let { bite, foe } of blows) {
			if (zone.time < (zone.next.get(foe.id) ?? 0)) continue;
			zone.next.set(foe.id, zone.time + RESONANCE.every);
			heard.count++;
			let share = Math.min(RESONANCE.most, bite * RESONANCE.share);
			for (let other of world.room.foes.slice()) {
				if (other === foe || !isInside(zone, other)) continue;
				ringOn(world, field, { at: foe, bite: share, foe: other, zone });
			}
		}
	});
}

/** Lets out at once everything a place heard, once its spell has it burst. */
export function burstOut(world: SpellWorld, zone: SpellZone, field: SpellField): void {
	let { cast, radius, x, y } = zone;
	let { count } = heardBy(zone);
	if (!cast.effects.has("explode") || count === 0) return;
	let { each, least, most } = RESONANCE.burst;
	world.emit({ kind: "explosion", spell: cast.spell, x, y, radius });
	let bite = Math.min(most, least + count * each);
	ringing(zone, () => field.burst(world, cast, zone, { power: cast.power, radius, bite }));
}
