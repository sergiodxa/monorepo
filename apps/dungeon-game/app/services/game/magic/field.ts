/**
 * What spells leave moving through a room: bolts that fly, zones that hurt whoever is inside, things
 * about to land, and storms. It advances them by fixed steps and strikes foes through the callback of
 * its {@link SpellWorld}, so the same casts always play the same way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hit } from "../combat";
import type { Foe, Room, Vector } from "../types";
import type { HitEffects } from "../weapons/effects";

import { directionTo } from "../combat";
import { dummyAt, isSolid, sizeOf, TILE } from "../floor";

import type { SpellEffect, SpellId } from "./spells";

import {
	BURN,
	CHARGE_LEFT,
	EXPLOSION,
	GEAR_ZONE,
	LEFTOVER,
	OPENING,
	SLOWED,
	SPELL_NUMBERS,
	SPELL_PUSH,
	STORM,
	STUN,
} from "./balance";

/** The size of a foe for a spell, and how high above its feet bolts fly. */
const FOE = { radius: 7, height: 4 } as const;

/** No direction, for what comes from above or below, where no shield is in front of it. */
const EVERYWHERE: Readonly<Vector> = { x: 0, y: 0 };

/** A spell's hit on a foe, for the engine to resolve against its shield and armor. */
export interface Blow {
	spell: SpellId;
	/**
	 * Its power, the way it travels, and what stays with a foe it gets to: fire and slowness. A direction
	 * of zero gets past any shield.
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
	/** A number from 0 up to 1, which decides whether a spell echoes. */
	random(): number;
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
}

/** A place that hurts whoever is inside, again and again. */
export interface SpellZone extends Vector {
	kind: "wall" | "blizzard" | "fire" | "ice" | "charge";
	cast: Cast;
	/** From its middle to one of its ends; zero for a round one. */
	half: Vector;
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
	kind: "meteor" | "prison" | "bolt";
	cast: Cast;
	time: number;
	length: number;
	radius: number;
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
		let lasting: HitEffects = {};
		if (effects.has("burn")) lasting.burn = BURN;
		if (effects.has("slow")) lasting.slow = SLOWED;
		let force = effects.has("push") ? SPELL_PUSH.strong : SPELL_PUSH.plain;
		let stun = effects.has("stun") ? STUN[spell] : undefined;
		let isGear = cast.isGear === true;
		if (!isGear && foe.isDummy !== true && !cast.reached.has(foe.id)) {
			cast.reached.add(foe.id);
			this.#listener.reached(world, cast);
		}
		return world.strike(foe, {
			spell,
			hit: { power, direction, effects: lasting },
			bite,
			stagger: stagger ?? stun ?? OPENING.plain,
			push: { x: away.x * force, y: away.y * force },
			...(isGear ? { isGear } : {}),
			...(cast.isWoven === true ? { isWoven: true } : {}),
			...(cast.given === undefined ? {} : { given: cast.given }),
			...(cast.number === undefined ? {} : { cast: cast.number }),
		});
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
	#burst(
		world: SpellWorld,
		cast: Cast,
		at: Vector,
		{
			power,
			radius,
			struck,
			bite,
		}: { power: number; radius: number; struck?: ReadonlySet<number>; bite?: number },
	): void {
		let { foes } = world.room;
		for (let foe of foes) {
			if (struck?.has(foe.id) || Math.hypot(foe.x - at.x, foe.y - at.y) > radius) continue;
			this.strike(world, cast, foe, {
				power,
				away: directionTo(at, foe),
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
			return false;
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
		return passed && cast.effects.has("pierce");
	}

	/** What a bolt does where it hits something. */
	#impact(world: SpellWorld, { cast, struck, x, y }: SpellBolt): void {
		let { spell } = cast;
		if (!cast.effects.has("explode")) {
			world.emit({ kind: "impact", spell, x, y });
			return;
		}
		let { bite, radius, share } = EXPLOSION;
		world.emit({ kind: "explosion", spell, x, y, radius });
		let at = { x, y: y + FOE.height };
		this.#burst(world, cast, at, { power: cast.power * share, radius, struck, bite });
	}

	/** Hits whoever is inside a zone, each foe at its own rhythm, and moves the zones that follow. */
	#stepZone(world: SpellWorld, zone: SpellZone, seconds: number): boolean {
		zone.time += seconds;
		if (zone.time >= zone.length) return false;
		if (zone.chase > 0) this.#follow(world, zone, seconds);
		let pushes = zone.kind === "wall" && zone.cast.effects.has("push");
		let { foes } = world.room;
		for (let foe of foes) {
			if (distanceTo(zone, foe) > zone.radius) continue;
			if (zone.time < (zone.next.get(foe.id) ?? 0)) continue;
			zone.next.set(foe.id, zone.time + zone.every);
			this.strike(world, zone.cast, foe, {
				away: pushes ? awayFrom(zone, foe) : EVERYWHERE,
				power: zone.power,
				bite: zone.bite,
				stagger: pushes ? OPENING.plain : OPENING.repeated,
			});
		}
		return true;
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
		this.#burst(world, cast, fall, { power: cast.power, radius });
		if (!cast.effects.has("area")) return;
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

/** The foes from the nearest to a point to the furthest. */
export function nearestTo(point: Vector, foes: ReadonlyArray<Foe>): Foe[] {
	/** How far a foe is from the point. */
	function distance({ x, y }: Foe): number {
		return Math.hypot(x - point.x, y - point.y);
	}
	return Array.from(foes).sort((one, other) => distance(one) - distance(other));
}
