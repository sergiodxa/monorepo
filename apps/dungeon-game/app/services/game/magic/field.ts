/**
 * What spells leave moving through a room: bolts that fly, zones that hurt whoever is inside, things
 * about to land, and storms. It advances them by fixed steps and strikes foes through the callback of
 * its {@link SpellWorld}, so the same casts always play the same way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyKind } from "../allies/balance";
import type { Hit } from "../combat";
import type { Foe, Room, Vector } from "../types";
import type { HitEffects } from "../weapons/effects";

import { directionTo } from "../combat";
import { dummyAt, isClear, isSolid, sizeOf, TILE } from "../floor";
import { isUnseen, swayOf } from "../foes/state";

import type { SpellEffect, SpellId } from "./spells";

import {
	BOUNCE,
	BURN,
	CHARGE_LEFT,
	ECLIPSE,
	EXPLOSION,
	GEAR_ZONE,
	LEFTOVER,
	OPENING,
	OWN_PUSH,
	POISONED,
	RETURNS,
	SLOWED,
	SPELL_NUMBERS,
	SPELL_PUSH,
	SPLINTERS,
	STORM,
	STUN,
} from "./balance";
import { SPELLBOOK } from "./spells";
import { tend } from "./zones";

/** The size of a foe for a spell, and how high above its feet bolts fly. */
const FOE = { radius: 7, height: 4 } as const;

/** No direction, for what comes from above or below, where no shield is in front of it. */
const EVERYWHERE: Readonly<Vector> = { x: 0, y: 0 };

/** A spell's hit on a foe, for the engine to resolve against its shield and armor. */
export interface Blow {
	spell: SpellId;
	/**
	 * Its power, the way it travels, and what stays with a foe it gets to: fire, slowness and poison. A
	 * direction of zero gets past any shield.
	 */
	hit: Hit;
	/** The life it takes once it is through the armor; zero only holds the foe. */
	bite: number;
	/** Seconds the foe is left open. */
	stagger: number;
	/** The speed it is pushed at, in pixels each second. */
	push: Vector;
	/** The number of the cast it came from; missing for what a weapon left. */
	cast?: number;
	/** Whether a weapon left it there, and no spell was cast. */
	isGear?: boolean;
	/** The foes the effects of the gear already went to in this cast; missing for what a weapon left. */
	given?: Set<number>;
	/** Whether Hecate made its spell stronger, for being another one than the last. */
	isWoven?: boolean;
}

/** Something about magic for the page to draw and sound. */
export interface SpellEvent extends Vector {
	kind:
		| "chanting"
		| "cancelled"
		| "cast"
		| "echo"
		| "cooling"
		| "no-mana"
		| "impact"
		| "explosion"
		| "bolt"
		| "frozen"
		| "mended"
		| "improved";
	spell: SpellId;
	/** Whether a cast was stronger and cheaper by the favor of Hecate. */
	isWoven?: boolean;
	/** The other end of a bolt of lightning. */
	to?: Vector;
	/** How far an explosion reaches. */
	radius?: number;
	/** How much of a chant had passed when it was cut, from 0 to 1. */
	share?: number;
	/** The level a spell has just reached. */
	level?: number;
	/** The effect that level gave, when it gave one. */
	effect?: SpellEffect;
}

/** What magic needs from the engine in a step. */
export interface SpellWorld {
	/** The room and the foes in it. A foe that falls leaves by giving `room.foes` a new list. */
	room: Room;
	hero: Readonly<Vector>;
	/** Resolves a hit on a foe, and answers whether it got past its shield. */
	strike(foe: Foe, blow: Blow): boolean;
	/** Has an ally rise at a place, by the cast that called it. */
	call(ally: AllyKind, at: Vector, cast: Cast): void;
	/** A number from 0 up to 1, which decides whether a spell echoes. */
	random(): number;
	/** Gives stamina back to the character, up to all of it. */
	refresh(stamina: number): void;
	/** Treats some wounds of the character, once on each floor of a trip, and answers how many. */
	mend(most: number): number;
	/** Adds experience to the magic attribute. */
	learn(amount: number): void;
	emit(event: SpellEvent): void;
}

/** One cast of a spell, as strong as it was when it left. */
export interface Cast {
	spell: SpellId;
	power: number;
	effects: ReadonlySet<SpellEffect>;
	/** The foes it has already reached. */
	reached: Set<number>;
	/** The foes that already got what the gear adds, which goes once to each. */
	given?: Set<number>;
	/** Counts the casts of a playthrough; an echo shares the number of its spell. */
	number?: number;
	/** Whether a weapon left it, which trains no spell. */
	isGear?: boolean;
	/** Whether the favor of Hecate is in its power. */
	isWoven?: boolean;
	/** The mana or the stamina its hits have already given back. */
	returned?: number;
}

/** Something that flies in a straight line. */
export interface SpellBolt extends Vector {
	cast: Cast;
	velocity: Vector;
	radius: number;
	/** The distance it can still fly. */
	left: number;
	/** The foes it has already hit, shared by the bolts that left together. */
	struck: Set<number>;
	/** How many times it can still bounce, off a wall or to another foe. */
	bounces: number;
}

/** A place that hurts whoever is inside, again and again. */
export interface SpellZone extends Vector {
	kind:
		| "wall"
		| "blizzard"
		| "fire"
		| "ice"
		| "charge"
		| "whirlwind"
		| "hurricane"
		| "gale"
		| "sanctuary"
		| "mist"
		| "eclipse";
	cast: Cast;
	/** From its middle to one of its ends; zero for a round one. */
	half: Vector;
	/** How far it reaches from there; infinite for one that fills the room. */
	radius: number;
	time: number;
	length: number;
	every: number;
	power: number;
	bite: number;
	/** How fast it follows the nearest foe; zero for one that stays. */
	chase: number;
	/** When each foe can be hit again, by its id. */
	next: Map<number, number>;
}

/** Something that lands on a point after a moment; the page shows where from the start. */
export interface SpellFall extends Vector {
	kind: "meteor" | "prison" | "bolt" | "spike";
	cast: Cast;
	time: number;
	length: number;
	radius: number;
	/** The foes already hit by the ones that left with it, when each is only hit once. */
	struck?: Set<number>;
	/** The way it pushes; one without it pushes away from its middle. */
	way?: Vector;
}

/** The zones a weapon can leave. */
export type GearZone = "fire" | "ice" | "charge";

/** What each zone of a weapon is like: the spell it looks like, and what it leaves on a foe. */
const GEAR_ZONES: Readonly<
	Record<GearZone, { spell: SpellId; effects: ReadonlyArray<SpellEffect> }>
> = {
	fire: { spell: "fireball", effects: ["burn"] },
	ice: { spell: "shard", effects: ["slow"] },
	charge: { spell: "spark", effects: [] },
};

/** Bolts falling on the foes of a room for a while. */
export interface SpellStorm {
	cast: Cast;
	time: number;
	next: number;
	/** How many bolts each foe has received, by its id. */
	turns: Map<number, number>;
}

/** What a cast tells whoever trains the spell and keeps the mana. */
export interface FieldListener {
	/** A foe was reached for the first time by a cast. */
	reached(world: SpellWorld, cast: Cast): void;
	/** A spell gave some mana back. */
	restored(mana: number): void;
}

/** What a hit changes from the plain one of its spell. */
interface Blowing {
	direction?: Vector;
	/** The way it pushes. */
	away?: Vector;
	power?: number;
	bite?: number;
	/** Replaces the seconds the foe is left open, stun included. */
	stagger?: number;
}

/** The distance from a point to a zone's middle line. */
function distanceTo(zone: SpellZone, { x, y }: Vector): number {
	let { half } = zone;
	let length = half.x * half.x + half.y * half.y;
	let along = length === 0 ? 0 : ((x - zone.x) * half.x + (y - zone.y) * half.y) / length;
	let share = Math.min(1, Math.max(-1, along));
	return Math.hypot(x - zone.x - half.x * share, y - zone.y - half.y * share);
}

/** The kinds of zone made of wind that push whoever they touch away from their middle. */
const BLOWS: ReadonlySet<SpellZone["kind"]> = new Set<SpellZone["kind"]>(["hurricane", "gale"]);

/** The way a zone pushes a foe, or null for one that leaves it where it is. */
function pushOf(zone: SpellZone, foe: Vector): Vector | null {
	if (BLOWS.has(zone.kind)) return directionTo(zone, foe);
	return zone.kind === "wall" && zone.cast.effects.has("push") ? awayFrom(zone, foe) : null;
}

/** What stays on a foe after a cast touches it. */
function lastingOf({ effects, spell }: Cast): HitEffects {
	let lasting: HitEffects = {};
	if (effects.has("burn")) lasting.burn = BURN;
	if (effects.has("slow")) lasting.slow = SLOWED;
	let poison = effects.has("poison") ? POISONED[spell] : undefined;
	if (poison !== undefined) lasting.poison = poison;
	return lasting;
}

/** The speed a cast pushes a foe at; the wind moves the heavy ones less. */
function forceOf({ effects, spell }: Cast, foe: Foe): number {
	let force = (OWN_PUSH[spell] ?? SPELL_PUSH)[effects.has("push") ? "strong" : "plain"];
	return SPELLBOOK[spell].element === "wind" ? force * swayOf(foe) : force;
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

/** Everything the spells already cast are doing in the room. */
export class SpellField {
	bolts: SpellBolt[] = [];
	zones: SpellZone[] = [];
	falls: SpellFall[] = [];
	storms: SpellStorm[] = [];
	#listener: FieldListener;

	/** Starts with nothing in the air. */
	constructor(listener: FieldListener) {
		this.#listener = listener;
	}

	/** Takes everything away, as when the character leaves the room or falls. */
	clear(): void {
		this.bolts = [];
		this.zones = [];
		this.falls = [];
		this.storms = [];
	}

	/** Advances everything by a step. */
	step(world: SpellWorld, seconds: number): void {
		this.storms = this.storms.filter((storm) => this.#stepStorm(world, storm, seconds));
		this.bolts = this.bolts.filter((bolt) => this.#stepBolt(world, bolt, seconds));
		this.zones = this.zones.filter((zone) => this.#stepZone(world, zone, seconds));
		let landing = this.falls.filter((fall) => (fall.time += seconds) >= fall.length);
		this.falls = this.falls.filter((fall) => fall.time < fall.length);
		for (let fall of landing) this.#land(world, fall);
	}

	/** Strikes a foe with a cast, unless it has already fallen, and answers whether it got past the shield. */
	strike(world: SpellWorld, cast: Cast, foe: Foe, blowing: Blowing = {}): boolean {
		if (!world.room.foes.includes(foe)) return false;
		let { effects, spell } = cast;
		let { direction = EVERYWHERE, away = direction, power = cast.power } = blowing;
		let { bite = SPELL_NUMBERS[spell].bite, stagger } = blowing;
		let force = forceOf(cast, foe);
		let stun = effects.has("stun") ? STUN[spell] : undefined;
		let isGear = cast.isGear === true;
		if (!isGear && foe.isDummy !== true && !cast.reached.has(foe.id)) {
			cast.reached.add(foe.id);
			this.#listener.reached(world, cast);
		}
		let passed = world.strike(foe, {
			spell,
			hit: { power, direction, effects: lastingOf(cast) },
			bite,
			stagger: stagger ?? stun ?? OPENING.plain,
			push: { x: away.x * force, y: away.y * force },
			...(isGear ? { isGear } : {}),
			...(cast.isWoven === true ? { isWoven: true } : {}),
			...(cast.given === undefined ? {} : { given: cast.given }),
			...(cast.number === undefined ? {} : { cast: cast.number }),
		});
		if (passed) this.#giveBack(world, cast);
		return passed;
	}

	/** Whether an eclipse darkens the room, where foes hit less hard. */
	get isDark(): boolean {
		return this.zones.some(({ kind }) => kind === "eclipse");
	}

	/** Gives back what a hit of some spells returns, up to the most of each cast. */
	#giveBack(world: SpellWorld, cast: Cast): void {
		let { effects, returned = 0, spell } = cast;
		if (spell !== "hurricane" && spell !== "eclipse") return;
		let { each, gives, most } = RETURNS[spell];
		if (!effects.has(gives)) return;
		let amount = Math.min(each, most - returned);
		cast.returned = returned + amount;
		if (gives === "mana") this.#listener.restored(amount);
		else world.refresh(amount);
	}

	/** Leaves the zone of a weapon on the floor, or keeps alive the one already under the point. */
	scorch(
		{ x, y }: Vector,
		{ kind, power, seconds }: { kind: GearZone; power: number; seconds: number },
	): void {
		let { bite, every, power: share, radius } = GEAR_ZONE;
		let isHere = (zone: SpellZone) =>
			zone.cast.isGear === true && Math.hypot(zone.x - x, zone.y - y) < radius;
		let known = this.zones.find(isHere);
		if (known !== undefined) {
			known.length = Math.max(known.length, known.time + seconds);
			return;
		}
		let { effects, spell } = GEAR_ZONES[kind];
		this.zones.push({
			kind,
			cast: { spell, power, effects: new Set(effects), reached: new Set(), isGear: true },
			x,
			y,
			half: { x: 0, y: 0 },
			radius,
			time: 0,
			length: seconds,
			every,
			power: power * share,
			bite,
			chase: 0,
			next: new Map(),
		});
	}

	/** Strikes every foe around a point, except those already struck. */
	burst(
		world: SpellWorld,
		cast: Cast,
		at: Vector,
		{
			power,
			radius,
			struck,
			bite,
			away,
		}: {
			power: number;
			radius: number;
			struck?: ReadonlySet<number>;
			bite?: number;
			away?: Vector;
		},
	): void {
		let { foes } = world.room;
		for (let foe of foes) {
			if (struck?.has(foe.id) || Math.hypot(foe.x - at.x, foe.y - at.y) > radius) continue;
			this.strike(world, cast, foe, {
				power,
				away: away ?? directionTo(at, foe),
				...(bite === undefined ? {} : { bite }),
			});
		}
	}

	/** Moves a bolt until it meets a foe or a wall, or runs out of distance. */
	#stepBolt(world: SpellWorld, bolt: SpellBolt, seconds: number): boolean {
		let { cast, velocity } = bolt;
		let speed = Math.hypot(velocity.x, velocity.y);
		bolt.x += velocity.x * seconds;
		bolt.y += velocity.y * seconds;
		bolt.left -= speed * seconds;
		let { columns, rows } = sizeOf(world.room);
		let outside =
			bolt.x < 0 || bolt.y < 0 || bolt.x > columns * TILE || bolt.y > rows * TILE || bolt.left <= 0;
		if (outside) return false;
		let dummy = dummyAt(world.room, bolt.x, bolt.y);
		if (dummy !== undefined) this.strike(world, cast, dummy, { away: velocity });
		if (isSolid(world.room, bolt.x, bolt.y)) {
			this.#impact(world, bolt);
			return rebound(world.room, bolt, seconds);
		}
		let foe = world.room.foes.find(
			({ id, x, y }) =>
				!bolt.struck.has(id) &&
				Math.hypot(x - bolt.x, y - FOE.height - bolt.y) < bolt.radius + FOE.radius,
		);
		if (foe === undefined) return true;
		bolt.struck.add(foe.id);
		let direction = { x: velocity.x / speed, y: velocity.y / speed };
		let passed = this.strike(world, cast, foe, { direction });
		this.#impact(world, bolt);
		return (passed && cast.effects.has("pierce")) || leapOn(world.room, bolt);
	}

	/** What a bolt does where it hits something. */
	#impact(world: SpellWorld, { cast, struck, x, y }: SpellBolt): void {
		let { spell } = cast;
		if (!cast.effects.has("explode")) {
			world.emit({ kind: "impact", spell, x, y });
			return;
		}
		let { bite, radius, share } = spell === "rock" ? SPLINTERS : EXPLOSION;
		world.emit({ kind: "explosion", spell, x, y, radius });
		let at = { x, y: y + FOE.height };
		this.burst(world, cast, at, { power: cast.power * share, radius, struck, bite });
	}

	/** Hits whoever is inside a zone, each foe at its own rhythm, and moves the zones that follow. */
	#stepZone(world: SpellWorld, zone: SpellZone, seconds: number): boolean {
		zone.time += seconds;
		if (zone.time >= zone.length) {
			this.#end(world, zone);
			return false;
		}
		if (zone.chase > 0) this.#follow(world, zone, seconds);
		this.#listener.restored(tend(world, zone, seconds));
		let { foes } = world.room;
		for (let foe of foes) {
			if (distanceTo(zone, foe) > zone.radius) continue;
			if (zone.time < (zone.next.get(foe.id) ?? 0)) continue;
			let isFirst = !zone.next.has(foe.id);
			zone.next.set(foe.id, zone.time + zone.every);
			let away = pushOf(zone, foe);
			let stuns = isFirst && zone.kind === "hurricane";
			this.strike(world, zone.cast, foe, {
				away: away ?? EVERYWHERE,
				power: zone.power,
				bite: zone.bite,
				...(stuns ? {} : { stagger: away === null ? OPENING.repeated : OPENING.plain }),
			});
		}
		return true;
	}

	/** Lets the last strength of an eclipse out over the whole room, when it has it. */
	#end(world: SpellWorld, { cast, kind, power, radius }: SpellZone): void {
		if (kind !== "eclipse" || !cast.effects.has("explode")) return;
		let { x, y } = world.hero;
		world.emit({ kind: "explosion", spell: cast.spell, x, y });
		let { burst } = ECLIPSE;
		this.burst(world, cast, { x, y }, { radius, power: power * burst.power, bite: burst.bite });
	}

	/** Moves a zone toward the foe nearest to its middle, over walls and pillars. */
	#follow({ room }: SpellWorld, zone: SpellZone, seconds: number): void {
		let nearest = nearestTo(zone, room.foes)[0];
		if (nearest === undefined) return;
		let distance = Math.hypot(nearest.x - zone.x, nearest.y - zone.y);
		let way = directionTo(zone, nearest);
		let gone = Math.min(distance, zone.chase * seconds);
		zone.x += way.x * gone;
		zone.y += way.y * gone;
	}

	/** Strikes where something lands, and leaves what the spell leaves on the floor. */
	#land(world: SpellWorld, fall: SpellFall): void {
		let { cast, kind, radius, x, y } = fall;
		world.emit({ kind: "explosion", spell: cast.spell, x, y, radius });
		let { struck, way } = fall;
		let inside = world.room.foes.filter((foe) => Math.hypot(foe.x - x, foe.y - y) <= radius);
		this.burst(world, cast, fall, {
			power: cast.power,
			radius,
			...(struck === undefined ? {} : { struck }),
			...(way === undefined ? {} : { away: way }),
		});
		for (let { id } of inside) struck?.add(id);
		if (kind === "spike" || !cast.effects.has("area")) return;
		let left = kind === "bolt" ? { ...LEFTOVER, ...CHARGE_LEFT } : LEFTOVER;
		this.zones.push({
			kind: ({ meteor: "fire", prison: "ice", bolt: "charge" } as const)[kind],
			cast,
			x,
			y,
			half: { x: 0, y: 0 },
			radius: left.radius,
			time: 0,
			length: left.time,
			every: left.every,
			power: cast.power * left.power,
			bite: left.bite,
			chase: 0,
			next: new Map(),
		});
	}

	/** Drops a storm's next bolts on the foes that have received fewest, the nearest to the character first. */
	#stepStorm(world: SpellWorld, storm: SpellStorm, seconds: number): boolean {
		storm.time += seconds;
		if (storm.time >= STORM.time) return false;
		if (storm.time < storm.next) return true;
		storm.next += STORM.every;
		let { cast, turns } = storm;
		let foes = nearestTo(world.hero, world.room.foes).sort(
			(one, other) => (turns.get(one.id) ?? 0) - (turns.get(other.id) ?? 0),
		);
		for (let foe of foes.slice(0, cast.effects.has("multiply") ? STORM.count : 1)) {
			turns.set(foe.id, (turns.get(foe.id) ?? 0) + 1);
			let { fall: length, radius } = STORM;
			this.falls.push({ kind: "bolt", cast, x: foe.x, y: foe.y, time: 0, length, radius });
		}
		return true;
	}
}

/** Turns a bolt that bounces back from the wall it has just met, and answers whether it goes on. */
function rebound(room: Room, bolt: SpellBolt, seconds: number): boolean {
	if (bolt.bounces <= 0) return false;
	bolt.bounces--;
	let { velocity, x, y } = bolt;
	let before = { x: x - velocity.x * seconds, y: y - velocity.y * seconds };
	let isAcross = isSolid(room, x, before.y);
	let isAlong = isSolid(room, before.x, y);
	let isCorner = isAcross === isAlong;
	bolt.velocity = {
		x: isAcross || isCorner ? -velocity.x : velocity.x,
		y: isAlong || isCorner ? -velocity.y : velocity.y,
	};
	Object.assign(bolt, before);
	bolt.left = Math.max(bolt.left, BOUNCE.reach);
	return true;
}

/** Sends a bolt that bounces from the foe it has just hit to the nearest one in sight, if there is any. */
function leapOn(room: Room, bolt: SpellBolt): boolean {
	if (bolt.bounces <= 0) return false;
	let next = nearestTo(bolt, room.foes).find(
		(foe) => !bolt.struck.has(foe.id) && !isUnseen(foe) && isClear(room, bolt, foe),
	);
	if (next === undefined || Math.hypot(next.x - bolt.x, next.y - bolt.y) > BOUNCE.reach)
		return false;
	bolt.bounces--;
	let speed = Math.hypot(bolt.velocity.x, bolt.velocity.y);
	let way = directionTo(bolt, { x: next.x, y: next.y - FOE.height });
	bolt.velocity = { x: way.x * speed, y: way.y * speed };
	bolt.left = Math.max(bolt.left, BOUNCE.reach);
	return true;
}

/** The foes from the nearest to a point to the furthest. */
export function nearestTo(point: Vector, foes: ReadonlyArray<Foe>): Foe[] {
	/** How far a foe is from the point. */
	function distance({ x, y }: Foe): number {
		return Math.hypot(x - point.x, y - point.y);
	}
	return Array.from(foes).sort((one, other) => distance(one) - distance(other));
}
