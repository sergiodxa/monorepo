/**
 * What the threads do: nets that wait on the floor and wrap whoever steps on them, and threads that tie foes
 * together for as long as they last.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, Vector } from "../../../types";
import type { Aimed, Circle, Craft, Release } from "../../craft";
import type { SpellField, SpellWorld, SpellZone } from "../../field";
import type { Crafts } from "../crafts";

import { isSpellClear } from "../../../floor";
import { isBeaten, isUnseen } from "../../../foes/state";
import { isGreat } from "../../../foes/stray";
import { slow, wrap } from "../../../weapons/effects";
import { nearestTo, pointAhead } from "../../aim";
import { aimedOf, calling, landingOf, openZone, throwBolts } from "../../craft";

import { FATES, SILK, WEB } from "./balance";

/** Whom each cast has already wrapped, by the list its nets share of the foes they touched. */
const WRAPPED = new WeakMap<SpellZone["next"], Set<number>>();

/** Whether a thread can be put on a foe. */
function isWithin(foe: Foe): boolean {
	return !isBeaten(foe) && !isUnseen(foe);
}

/** The nets of a cast: one where it lands, and one at each side of it once there are more. */
function netsOf(aimed: Aimed): Circle[] {
	let { effects, room, target } = aimed;
	let radius = effects.has("reach") ? WEB.wider : WEB.radius;
	let middle = { ...landingOf(aimed, WEB.ahead), radius };
	if (!effects.has("multiply")) return [middle];
	let { x, y } = target.direction;
	let sides = Array.from({ length: WEB.count - 1 }, (_, index) => {
		let way = index % 2 === 0 ? { x: -y, y: x } : { x: y, y: -x };
		let far = WEB.apart * (Math.floor(index / 2) + 1);
		return { ...pointAhead(room, middle, way, far), radius };
	});
	return [
		middle,
		...sides.filter((side) => Math.hypot(side.x - middle.x, side.y - middle.y) > radius / 2),
	];
}

/** Spreads the nets, which share whom they have touched, so a foe is held once by each cast. */
const NET: Craft = {
	shapes: (aimed) => ({ circles: netsOf(aimed) }),
	release: (release) => {
		let { cast, world } = release;
		let length = cast.effects.has("endure") ? WEB.longer : WEB.time;
		let next: SpellZone["next"] = new Map();
		WRAPPED.set(next, new Set());
		for (let net of netsOf(aimedOf(release))) {
			openZone(release, { kind: "web", ...net, length, every: Infinity, next });
			world.emit({ kind: "explosion", spell: cast.spell, ...net });
		}
	},
};

/** Slows a foe that walks over a place of the floor, and for a moment after it steps out of it. */
function drag(foe: Foe, { radius, x, y }: SpellZone, seconds: number): void {
	if (!isWithin(foe) || foe.action.kind === "stagger") return;
	if (Math.hypot(foe.x - x, foe.y - y) <= radius) slow(foe, seconds);
}

/** Has a great foe tear the silk off almost at once, so no net holds one for long. */
function tear({ action }: Foe): void {
	if (action.kind === "stagger") action.length = Math.min(action.length, WEB.brief);
}

/** Wraps whoever a net has just touched, and slows them while they walk out of it once they are free. */
function hold(world: SpellWorld, zone: SpellZone): void {
	let wrapped = WRAPPED.get(zone.next);
	for (let foe of world.room.foes) {
		if (wrapped === undefined || !zone.next.has(foe.id)) continue;
		if (wrapped.has(foe.id)) {
			drag(foe, zone, WEB.slows);
			continue;
		}
		wrapped.add(foe.id);
		if (isGreat(foe)) tear(foe);
		wrap(foe);
		world.emit({ kind: "impact", spell: zone.cast.spell, x: foe.x, y: foe.y });
	}
}

/** Slows every foe on the silk a spider left. */
function cling({ room }: SpellWorld, zone: SpellZone): void {
	for (let foe of room.foes) drag(foe, zone, SILK.slows);
}

/** The foes a cast ties: the one aimed at, or the nearest to where it goes, and the nearest to that one. */
function tiedOf(aimed: Aimed): Foe[] {
	let { effects, room, target } = aimed;
	let near = (from: Vector) =>
		nearestTo(from, room.foes).filter(
			(foe) =>
				isWithin(foe) &&
				Math.hypot(foe.x - from.x, foe.y - from.y) <= FATES.reach &&
				isSpellClear(room, from, foe),
		);
	let first = target.foe ?? near(landingOf(aimed, WEB.ahead))[0];
	if (first === undefined) return [];
	let most = effects.has("multiply") ? FATES.more : FATES.foes;
	return [first, ...near(first).filter((foe) => foe !== first)].slice(0, most);
}

/** The middle of some foes, where the threads between them hang from. */
function middleOf(foes: ReadonlyArray<Vector>): Vector {
	let sum = foes.reduce((all, { x, y }) => ({ x: all.x + x, y: all.y + y }), { x: 0, y: 0 });
	return { x: sum.x / foes.length, y: sum.y / foes.length };
}

/** Wounds the foes it reaches and leaves them tied, each by its number and the moment its next share can come. */
function tie(release: Release): void {
	let { cast, field, world } = release;
	let foes = tiedOf(aimedOf(release));
	if (foes.length === 0) return;
	let length = cast.effects.has("endure") ? FATES.longer : FATES.time;
	for (let foe of foes) {
		world.emit({ kind: "impact", spell: cast.spell, x: foe.x, y: foe.y });
		field.strike(world, cast, foe);
	}
	let next = new Map(foes.map(({ id }) => [id, 0]));
	openZone(release, {
		kind: "fates",
		...middleOf(foes),
		radius: FATES.reach,
		length,
		every: 0,
		next,
	});
}

/** Has the threads of whoever has fallen pull at the rest, once the spell has learned to. */
function pull(world: SpellWorld, { cast }: SpellZone, tied: Foe[], field: SpellField): void {
	if (!cast.effects.has("explode")) return;
	let { bite, power, stagger } = FATES.pull;
	for (let foe of tied) {
		world.emit({ kind: "impact", spell: cast.spell, x: foe.x, y: foe.y });
		field.strike(world, cast, foe, { power: cast.power * power, bite, stagger });
	}
}

/** Keeps the threads on whoever still stands, and cuts them once nobody does. */
function keepTied(world: SpellWorld, zone: SpellZone, _: number, field: SpellField): void {
	let { cast, next } = zone;
	let tied = world.room.foes.filter((foe) => next.has(foe.id) && !isBeaten(foe));
	let hasLost = tied.length < next.size;
	zone.next = new Map(tied.map(({ id }) => [id, next.get(id) ?? 0]));
	if (tied.length === 0) {
		zone.length = zone.time;
		return;
	}
	Object.assign(zone, middleOf(tied));
	if (cast.effects.has("slow")) for (let foe of tied) slow(foe, FATES.slows);
	if (hasLost) pull(world, zone, tied, field);
}

/** What the branch of threads does. */
export const THREAD_CRAFTS: Crafts<"threads"> = {
	spells: {
		needle: { release: (release) => throwBolts(release) },
		web: NET,
		"tied-fates": { shapes: (aimed) => ({ foes: tiedOf(aimed) }), release: tie },
		"giant-spider": calling("giant-spider"),
	},
	zones: {
		web: { tend: hold, opens: WEB.hold },
		fates: { isQuiet: true, tend: keepTied },
		silk: { isQuiet: true, tend: cling },
	},
	falls: {},
};
