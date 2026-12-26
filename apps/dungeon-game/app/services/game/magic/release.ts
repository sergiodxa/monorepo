/**
 * What each spell puts in the room at the moment it leaves the character's hands, with the shape its
 * effects give it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyKind } from "../allies/balance";
import type { Foe, Vector } from "../types";

import { directionTo } from "../combat";
import { isClear } from "../floor";
import { isUnseen } from "../foes/state";
import { isBlocked } from "../movement";

import type { Aimed, Circle, Craft, Landing, Release } from "./craft";
import type { SpellId } from "./spells";

import { pointAhead } from "./aim";
import { BLIZZARD, CHAIN, METEOR, PRISON, RISING, SPELL_NUMBERS, STORM, WALL } from "./balance";
import { aimedOf, landingOf, throwBolts, turned } from "./craft";
import { CLOUD, DARK_SUN, DART } from "./darkness";
import { LINE_OF_SPIKES, ROCK } from "./earth";
import { nearestTo } from "./field";
import { HEALING_LIGHT, LIT_CIRCLE, RAY } from "./light";
import { GUST, STORM_OF_WIND, WHIRL } from "./wind";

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

/** Where an ally rises: short of the foe aimed at, or a few steps ahead, on ground somebody can stand on. */
function risingOf({ hero, room, target: { direction, foe } }: Aimed): Circle {
	let { ahead, radius, short } = RISING;
	let most = foe === null ? ahead : Math.hypot(foe.x - hero.x, foe.y - hero.y) - short;
	for (let far = Math.max(short, most); far > 0; far -= 6) {
		let spot = pointAhead(room, hero, direction, far);
		if (!isBlocked({ room }, spot)) return { ...spot, radius };
	}
	return { x: hero.x, y: hero.y, radius };
}

/** A spell that calls an ally, which rises where the aim shows. */
function calling(ally: AllyKind): Craft {
	return {
		shapes: (aimed) => ({ circles: [risingOf(aimed)], foes: [] }),
		release: (release) => release.world.call(ally, risingOf(aimedOf(release)), release.cast),
	};
}

/** Everything each spell does as it leaves. A new spell plugs in here, with its numbers in `balance.ts`. */
const CRAFTS: Readonly<Record<SpellId, Craft>> = {
	fireball: { release: (release) => throwBolts(release, "fireball") },
	"wall-of-flames": { shapes: (aimed) => ({ wall: wallOf(aimed) }), release: raiseWall },
	meteor: { shapes: (aimed) => ({ circles: meteorsOf(aimed) }), release: callMeteors },
	shard: { release: (release) => throwBolts(release, "shard") },
	blizzard: { shapes: (aimed) => ({ circles: [blizzardOf(aimed)] }), release: startBlizzard },
	"ice-prison": { shapes: (aimed) => ({ circles: prisonsOf(aimed) }), release: closePrisons },
	spark: { release: (release) => throwBolts(release, "spark") },
	"chain-lightning": { shapes: () => ({ reach: CHAIN.jump }), release: jumpBetween },
	storm: {
		shapes: ({ room }) => ({ foes: room.foes.filter((one) => !isUnseen(one)), reach: 0 }),
		release: ({ cast, field }) => {
			field.storms.push({ cast, time: 0, next: STORM.every / 2, turns: new Map() });
		},
	},
	gust: GUST,
	whirlwind: WHIRL,
	hurricane: STORM_OF_WIND,
	rock: ROCK,
	spikes: LINE_OF_SPIKES,
	"ray-of-light": RAY,
	sanctuary: LIT_CIRCLE,
	healing: HEALING_LIGHT,
	"venom-dart": DART,
	mist: CLOUD,
	eclipse: DARK_SUN,
	golem: calling("golem"),
	"skeleton-warrior": calling("warrior"),
	"skeleton-archer": calling("archer"),
	"skeleton-mage": calling("mage"),
};

/** Where a spell would go if it left now, exactly as {@link releaseSpell} sends it. */
export function landingsOf(aimed: Aimed): Landing {
	let { hero, room, spell, target } = aimed;
	let { direction, foe } = target;
	let {
		circles = [],
		foes = foe === null ? [] : [foe],
		reach = SPELL_NUMBERS[spell].range,
		wall = null,
	} = CRAFTS[spell].shapes?.(aimed) ?? {};
	if (reach === 0) return { direction, distance: 0, foes, circles, wall };
	let end = foe ?? circles[0] ?? wall ?? pointAhead(room, hero, direction, reach);
	let distance = Math.hypot(end.x - hero.x, end.y - hero.y);
	return { direction, distance, foes, circles, wall };
}

/** Lets a cast out into the room; `restore` gives mana back for the spells that recover it. */
export function releaseSpell(release: Release, restore: (mana: number) => void): void {
	CRAFTS[release.cast.spell].release(release, restore);
}
