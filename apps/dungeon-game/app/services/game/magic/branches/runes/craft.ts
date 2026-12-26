/**
 * What runes do: they wait on the floor and go off under whoever steps there, hold them with chains, or
 * close a ring around the character. A roll leaves a small one once a rune spell is trained.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Vector } from "../../../types";
import type { Aimed, Circle, Craft, Release, ZoneRules } from "../../craft";
import type { Cast, SpellField, SpellWorld, SpellZone } from "../../field";
import type { Magic } from "../../magic";
import type { MagicStats } from "../../progress";
import type { Crafts } from "../crafts";

import { directionTo } from "../../../combat";
import { isBeaten, isUnseen } from "../../../foes/state";
import { pointAhead } from "../../aim";
import { aimedOf, calling, openZone } from "../../craft";
import { ownOf } from "../../objects";
import { effectsAt, SPELLBOOK, statsAt } from "../../spells";

import { BINDING, BLAST, RING, RUNES, TRACE } from "./balance";

/** Whether a rune is about to go off; until then its time is all that it can wait. */
export function isLit({ kind, length }: Pick<SpellZone, "kind" | "length">): boolean {
	return length < (kind === "trace" ? TRACE.waits : RUNES.waits);
}

/** Where a rune is thrown: under the foe aimed at, or on the floor as far as the player chose. */
function thrownAt({ hero, room, spell, target }: Aimed): Vector {
	let { direction, far, foe } = target;
	if (foe !== null) return { x: foe.x, y: foe.y };
	let { range } = SPELLBOOK[spell].numbers;
	let ahead = far === undefined ? RUNES.ahead : RUNES.near + (range - RUNES.near) * far;
	return pointAhead(room, hero, direction, ahead);
}

/** How far a rune reaches as it goes off. */
function reachOf(
	{ effects }: Pick<Cast, "effects">,
	{ radius, wider }: { radius: number; wider: number },
): number {
	return effects.has("reach") ? wider : radius;
}

/** Whether somebody a rune goes off for stands on it. */
function isStepped({ room }: SpellWorld, { x, y }: SpellZone): boolean {
	return room.foes.some(
		(foe) => !isBeaten(foe) && !isUnseen(foe) && Math.hypot(foe.x - x, foe.y - y) <= RUNES.touch,
	);
}

/**
 * Lights a rune: at once when it lands under a foe, so it goes off after its fuse wherever that foe goes,
 * and afterwards as soon as somebody steps on it.
 */
function watch(world: SpellWorld, zone: SpellZone, seconds: number): void {
	if (isLit(zone) || !isStepped(world, zone)) return;
	if (zone.time <= seconds) zone.length = RUNES.fuse;
	else if (zone.time >= RUNES.fuse) zone.length = zone.time;
}

/** Puts a rune on the floor, where the ones that wait for the longest make room for it. */
function lay(field: SpellField, cast: Cast, at: Vector, kind: SpellZone["kind"]): void {
	let isSmall = kind === "trace";
	let most = isSmall ? TRACE.most : RUNES.most + (cast.waits ?? 0);
	let isRune = (zone: SpellZone) =>
		isSmall ? zone.kind === kind : zone.kind === "blast-rune" || zone.kind === "binding-rune";
	let waiting = field.zones.filter((zone) => isRune(zone) && !isLit(zone));
	let gone = new Set(waiting.slice(0, Math.max(0, waiting.length + 1 - most)));
	field.zones = field.zones.filter((zone) => !gone.has(zone));
	let length = isSmall ? TRACE.waits : RUNES.waits;
	let place = { kind, x: at.x, y: at.y, radius: RUNES.touch, length, every: 0 };
	openZone({ cast: { ...cast, lasts: 1 }, field }, place);
}

/** A spell that throws a rune, with the circle it will reach as its aim. */
function throwing(
	kind: "binding-rune" | "blast-rune",
	reach: { radius: number; wider: number },
): Craft {
	return {
		shapes: (aimed) => ({
			circles: [{ ...thrownAt(aimed), radius: reachOf(aimed, reach) }],
		}),
		release: (release) => lay(release.field, release.cast, thrownAt(aimedOf(release)), kind),
	};
}

/** Goes off under whoever is near. */
function explode(world: SpellWorld, { cast, x, y }: SpellZone, field: SpellField): void {
	let radius = reachOf(cast, BLAST);
	world.emit({ kind: "explosion", spell: cast.spell, x, y, radius });
	field.burst(world, cast, { x, y }, { power: cast.power, radius });
}

/** Hurts whoever is near and holds them in chains, which burst at the end once the spell has learned to. */
function bind(world: SpellWorld, { cast, x, y }: SpellZone, field: SpellField): void {
	let radius = reachOf(cast, BINDING);
	world.emit({ kind: "explosion", spell: cast.spell, x, y, radius });
	for (let foe of world.room.foes.slice()) {
		if (Math.hypot(foe.x - x, foe.y - y) > radius) continue;
		field.strike(world, cast, foe, { stagger: BINDING.hold });
	}
	openZone({ cast, field }, { kind: "chains", x, y, radius, length: BINDING.hold, every: 0 });
}

/** Breaks the chains, which hurt whoever is still in them once the spell has learned to. */
function release(
	world: SpellWorld,
	{ cast, power, radius, x, y }: SpellZone,
	field: SpellField,
): void {
	if (!cast.effects.has("explode")) return;
	world.emit({ kind: "explosion", spell: cast.spell, x, y, radius });
	let burst = { power: power * BINDING.breaks, bite: BINDING.bite, radius };
	field.burst(world, cast, { x, y }, burst);
}

/** The small blast of the rune a roll leaves. It practises no spell, since it costs no mana. */
function crackle(world: SpellWorld, { cast, x, y }: SpellZone, field: SpellField): void {
	for (let { id } of world.room.foes) cast.reached.add(id);
	let { bite, radius } = TRACE;
	world.emit({ kind: "explosion", spell: "blast-rune", x, y, radius });
	field.burst(world, cast, { x, y }, { power: cast.power, radius, bite });
}

/** A rune that waits, with what it does when it goes off; one nobody stepped on just fades. */
function waiting(goesOff: NonNullable<ZoneRules["end"]>): ZoneRules {
	return {
		isQuiet: true,
		tend: watch,
		end: (world, zone, field) => {
			if (isLit(zone)) goesOff(world, zone, field);
		},
	};
}

/** What the ring around the character covers. */
function ringOf(aimed: Pick<Aimed, "effects" | "hero">): Circle {
	return { x: aimed.hero.x, y: aimed.hero.y, radius: reachOf(aimed, RING) };
}

/** Closes the ring around where the character stands. */
function closeRing(cast: Release): void {
	let zone = { kind: "runic", ...ringOf(aimedOf(cast)), every: RING.every } as const;
	openZone(cast, { ...zone, length: RING.time });
}

/** Bursts all over the ring as it ends, once the spell has learned to. */
function burstRing(
	world: SpellWorld,
	{ cast, power, radius, x, y }: SpellZone,
	field: SpellField,
): void {
	if (!cast.effects.has("explode")) return;
	world.emit({ kind: "explosion", spell: cast.spell, x, y, radius });
	field.burst(world, cast, { x, y }, { power: power * RING.bursts, bite: RING.bite, radius });
}

/** The character who rolls, as the rune they leave needs them. */
interface Roller {
	hero: Readonly<Vector>;
	magic: Magic;
	magicStats: MagicStats;
}

/**
 * Leaves a small rune where a roll starts, for whoever has a rune spell trained enough. It is as strong as
 * a Blast Rune of the same level lets it be, whichever spell was trained.
 */
export function leaveTrace({ hero, magic, magicStats }: Roller): void {
	let [best] = magic.progress.slots
		.flatMap((known) => known ?? [])
		.filter(({ level, spell }) => level >= TRACE.level && SPELLBOOK[spell].element === "runes")
		.sort((one, other) => other.level - one.level);
	if (best === undefined) return;
	let { power } = ownOf(magicStats, best.spell);
	let cast: Cast = {
		spell: best.spell,
		power: statsAt("blast-rune", best.level).power * magicStats.power * power * TRACE.power,
		effects: effectsAt("blast-rune", 1),
		reached: new Set(),
		given: new Set(),
	};
	lay(magic.field, cast, { x: hero.x, y: hero.y }, "trace");
}

/** What the branch of runes does. */
export const RUNIC_CRAFTS: Crafts<"runes"> = {
	spells: {
		"blast-rune": throwing("blast-rune", BLAST),
		"binding-rune": throwing("binding-rune", BINDING),
		"runic-circle": {
			shapes: (aimed) => ({ circles: [ringOf(aimed)], foes: [], reach: 0 }),
			release: closeRing,
		},
		"rune-guardian": calling("sentinel"),
	},
	zones: {
		"blast-rune": waiting(explode),
		"binding-rune": waiting(bind),
		trace: waiting(crackle),
		chains: { isQuiet: true, end: release },
		runic: { push: directionTo, stuns: true, end: burstRing },
	},
	falls: {},
};
