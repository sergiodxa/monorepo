/**
 * What each spell puts in the room at the moment it leaves the character's hands, with the shape its
 * effects give it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, Vector } from "../types";

import { directionTo } from "../combat";
import { isClear } from "../floor";

import type { Target } from "./aim";
import type { Cast, SpellField, SpellWorld } from "./field";
import type { SpellId } from "./spells";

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

/** Where a spell that lands somewhere lands: on the foe aimed at, or some way ahead. */
function landingOf({ target, world }: Release, ahead: number): Vector {
	if (target.foe !== null) return { x: target.foe.x, y: target.foe.y };
	return pointAhead(world.room, world.hero, target.direction, ahead);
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

/** Raises a wall of flames across the way the character aims, on the foe aimed at or close to them. */
function raiseWall(release: Release): void {
	let { cast, field, target } = release;
	let at = landingOf(release, WALL.ahead);
	let half = cast.effects.has("reach") ? WALL.longer : WALL.half;
	field.zones.push({
		kind: "wall",
		cast,
		...at,
		half: { x: -target.direction.y * half, y: target.direction.x * half },
		radius: WALL.thick,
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
		...landingOf(release, BLIZZARD.ahead),
		half: { x: 0, y: 0 },
		radius: cast.effects.has("reach") ? BLIZZARD.wider : BLIZZARD.radius,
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
	let { cast, field, target, world } = release;
	let center = landingOf(release, METEOR.ahead);
	let count = cast.effects.has("multiply") ? METEOR.count : 1;
	for (let index = 0; index < count; index++) {
		let side = turned(target.direction, index % 2 === 0 ? Math.PI / 2 : -Math.PI / 2);
		let at = index === 0 ? center : pointAhead(world.room, center, side, METEOR.apart);
		let length = METEOR.fall + index * METEOR.between;
		field.falls.push({ kind: "meteor", cast, ...at, time: 0, length, radius: METEOR.radius });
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
	let { cast, world } = release;
	let first = landingOf(release, PRISON.ahead);
	let others = cast.effects.has("multiply")
		? nearestTo(first, world.room.foes)
				.filter((foe) => {
					let distance = Math.hypot(foe.x - first.x, foe.y - first.y);
					return distance > PRISON.radius && distance <= PRISON.apart;
				})
				.slice(0, PRISON.count - 1)
				.map(({ x, y }) => ({ x, y }))
		: [];
	for (let at of [first, ...others]) closePrison(release, at);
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
