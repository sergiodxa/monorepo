/**
 * What each spell puts in the room at the moment it leaves the character's hands, with the shape its
 * effects give it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, Room, Vector } from "../types";

import { directionTo } from "../combat";
import { isClear } from "../floor";
import { isUnseen } from "../foes/state";

import type { Target } from "./aim";
import type { Cast, SpellField, SpellWorld } from "./field";
import type { SpellEffect, SpellId } from "./spells";

import { pointAhead } from "./aim";
import { BLIZZARD, BOLTS, CHAIN, METEOR, PRISON, SPELL_NUMBERS, STORM, WALL } from "./balance";
import { nearestTo } from "./field";

/** How far above the character's feet a spell leaves. */
const HAND = 4;

/** A cast on its way out. */
export interface Release {
	field: SpellField;
	world: SpellWorld;
	cast: Cast;
	target: Target;
}

/** Turns a direction by an angle. */
function turned({ x, y }: Vector, angle: number): Vector {
	let [cos, sin] = [Math.cos(angle), Math.sin(angle)];
	return { x: x * cos - y * sin, y: x * sin + y * cos };
}

/** A spell about to leave, with the foe or the way it is aimed at. */
export interface Aimed {
	room: Room;
	hero: Readonly<Vector>;
	target: Target;
	spell: SpellId;
	effects: ReadonlySet<SpellEffect>;
}

/** A round place a spell will cover. */
export interface Circle extends Vector {
	radius: number;
}

/** Where a spell will go: the way it leaves, the foes it is for, and what it covers of the floor. */
export interface Landing {
	/** The way it leaves. */
	direction: Vector;
	/** How far it goes that way before it lands, meets a foe or ends; zero for one that falls all around. */
	distance: number;
	foes: ReadonlyArray<Foe>;
	circles: ReadonlyArray<Circle>;
	/** A wall across the way: its middle, half of its length to one end, and half of its thickness. */
	wall: (Vector & { half: Vector; radius: number }) | null;
}

/** What a cast on its way out is aimed at. */
function aimedOf({ cast, target, world }: Release): Aimed {
	return { room: world.room, hero: world.hero, target, spell: cast.spell, effects: cast.effects };
}

/** Where a spell that lands somewhere lands: on the foe aimed at, or some way ahead. */
function landingOf({ hero, room, target }: Aimed, ahead: number): Vector {
	if (target.foe !== null) return { x: target.foe.x, y: target.foe.y };
	return pointAhead(room, hero, target.direction, ahead);
}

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

/** What a blizzard covers as it starts. */
function blizzardOf(aimed: Aimed): Circle {
	let radius = aimed.effects.has("reach") ? BLIZZARD.wider : BLIZZARD.radius;
	return { ...landingOf(aimed, BLIZZARD.ahead), radius };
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

/** What each prison closes on: the first, and then the foes nearest to it. */
function prisonsOf(aimed: Aimed): Circle[] {
	let { effects, room } = aimed;
	let first = landingOf(aimed, PRISON.ahead);
	let others = effects.has("multiply")
		? nearestTo(first, room.foes)
				.filter((foe) => {
					let distance = Math.hypot(foe.x - first.x, foe.y - first.y);
					return distance > PRISON.radius && distance <= PRISON.apart;
				})
				.slice(0, PRISON.count - 1)
		: [];
	return [first, ...others].map(({ x, y }) => ({ x, y, radius: PRISON.radius }));
}

/** Where a spell would go if it left now, exactly as {@link releaseSpell} sends it. */
export function landingsOf(aimed: Aimed): Landing {
	let { hero, room, spell, target } = aimed;
	let { direction, foe } = target;
	let foes = foe === null ? [] : [foe];
	if (spell === "storm") {
		return {
			direction,
			distance: 0,
			foes: room.foes.filter((one) => !isUnseen(one)),
			circles: [],
			wall: null,
		};
	}
	let circles: Circle[] = [];
	if (spell === "blizzard") circles = [blizzardOf(aimed)];
	if (spell === "meteor") circles = meteorsOf(aimed);
	if (spell === "ice-prison") circles = prisonsOf(aimed);
	let wall = spell === "wall-of-flames" ? wallOf(aimed) : null;
	let range = spell === "chain-lightning" ? CHAIN.jump : SPELL_NUMBERS[spell].range;
	let end = foe ?? circles[0] ?? wall ?? pointAhead(room, hero, direction, range);
	let distance = Math.hypot(end.x - hero.x, end.y - hero.y);
	return { direction, distance, foes, circles, wall };
}

/** Throws one bolt, or a fan of them that hits each foe once. */
function throwBolts(release: Release, spell: keyof typeof BOLTS): void {
	let { cast, field, target, world } = release;
	let { count, radius, speed, spread } = BOLTS[spell];
	let struck = new Set<number>();
	let bolts = cast.effects.has("multiply") ? count : 1;
	for (let index = 0; index < bolts; index++) {
		let way = turned(target.direction, (index - (bolts - 1) / 2) * spread);
		field.bolts.push({
			cast,
			x: world.hero.x,
			y: world.hero.y - HAND,
			velocity: { x: way.x * speed, y: way.y * speed },
			radius,
			left: SPELL_NUMBERS[spell].range,
			struck,
		});
	}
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
		bite: SPELL_NUMBERS[cast.spell].bite,
		chase: 0,
		next: new Map(),
	});
}

/** Starts a blizzard on the foe aimed at, or ahead. */
function startBlizzard(release: Release): void {
	let { cast, field } = release;
	field.zones.push({
		kind: "blizzard",
		cast,
		...blizzardOf(aimedOf(release)),
		half: { x: 0, y: 0 },
		time: 0,
		length: BLIZZARD.time,
		every: BLIZZARD.every,
		power: cast.power,
		bite: SPELL_NUMBERS[cast.spell].bite,
		chase: cast.effects.has("chase") ? BLIZZARD.chase : 0,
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

/** Closes the ice around whoever is at a point, which breaks at the end of the hold. */
function closePrison({ cast, field, world }: Release, at: Vector): void {
	world.emit({ kind: "frozen", spell: cast.spell, ...at });
	let { foes } = world.room;
	for (let foe of foes) {
		if (Math.hypot(foe.x - at.x, foe.y - at.y) > PRISON.radius) continue;
		field.strike(world, cast, foe, {
			power: PRISON.closing,
			bite: 0,
			stagger: PRISON.hold,
		});
	}
	let radius = cast.effects.has("explode") ? PRISON.explodes : PRISON.radius;
	field.falls.push({ kind: "prison", cast, ...at, time: 0, length: PRISON.hold, radius });
}

/** Closes one prison, or one on each of the foes nearest to the first. */
function closePrisons(release: Release): void {
	for (let { x, y } of prisonsOf(aimedOf(release))) closePrison(release, { x, y });
}

/** Sends lightning to the foe aimed at and on to the nearest ones it has not reached, weaker each time. */
function jumpBetween(release: Release, restore: (mana: number) => void): void {
	let { cast, field, target, world } = release;
	let { spell } = cast;
	let from: Vector = { x: world.hero.x, y: world.hero.y };
	let foe: Foe | null = target.foe;
	if (foe === null) {
		let to = pointAhead(world.room, from, target.direction, CHAIN.jump);
		world.emit({ kind: "bolt", spell, ...from, to });
		return;
	}
	let struck = new Set<Foe>();
	let most = cast.effects.has("reach") ? CHAIN.more : CHAIN.foes;
	for (let power = cast.power; foe !== null && struck.size < most; power *= CHAIN.kept) {
		struck.add(foe);
		let to: Vector = { x: foe.x, y: foe.y };
		world.emit({ kind: "bolt", spell, ...from, to });
		field.strike(world, cast, foe, { power, direction: directionTo(from, to) });
		if (cast.effects.has("mana")) restore(CHAIN.restores);
		let next = nearestTo(to, world.room.foes).find(
			(other) =>
				!struck.has(other) &&
				Math.hypot(other.x - to.x, other.y - to.y) <= CHAIN.jump &&
				isClear(world.room, to, other),
		);
		from = to;
		foe = next ?? null;
	}
}

/** Lets a cast out into the room; `restore` gives mana back for the spells that recover it. */
export function releaseSpell(release: Release, restore: (mana: number) => void): void {
	let { cast, field } = release;
	let releases: Record<SpellId, () => void> = {
		fireball: () => throwBolts(release, "fireball"),
		"wall-of-flames": () => raiseWall(release),
		meteor: () => callMeteors(release),
		shard: () => throwBolts(release, "shard"),
		blizzard: () => startBlizzard(release),
		"ice-prison": () => closePrisons(release),
		spark: () => throwBolts(release, "spark"),
		"chain-lightning": () => jumpBetween(release, restore),
		storm: () => {
			field.storms.push({ cast, time: 0, next: STORM.every / 2, turns: new Map() });
		},
	};
	releases[cast.spell]();
}
