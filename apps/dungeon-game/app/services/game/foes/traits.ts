/**
 * The traits a foe can have on top of its species: each changes how it fights and shows on its body
 * before the fight. Champions carry them, and any other foe does as soon as it has them in `traits`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Game } from "../engine";
import type { LastBlow } from "../last-blow";
import type { Landed } from "../strikes";
import type { Arrow, Foe, FoeSpecies, Vector } from "../types";

import { TRAITS as NUMBERS } from "../balance";
import { directionTo, FACINGS } from "../combat";
import { blowOf } from "../last-blow";

import type { Mark } from "./mind";

import { mindOf } from "./mind";
import { isAwake, isStronger, powerOf, statsOf } from "./state";

/** Every trait, in no order: the seed and the day decide which ones a champion has. */
export const TRAITS = [
	/** Bursts a moment after it falls. */
	"burst",
	/** Protects the foes around it. */
	"ward",
	/** Leaves fire where it walks. */
	"embers",
	/** Calls others of its kind when it is badly hurt. */
	"call",
	/** Acts faster with each wound. */
	"frenzy",
	/** Gets a wound back with each one it gives. */
	"thirst",
	/** Throws back the arrows and the spells that reach its front. */
	"mirror",
	/** Steps through the shadows to the character's back. */
	"shadow",
] as const;

/** What a fallen foe leaves about to burst, which still counts as its blow. */
export interface Burst extends Mark {
	by: LastBlow;
}

/** One of the traits. */
export type Trait = (typeof TRAITS)[number];

/**
 * The pairs that never come together, because one takes away the answer to the other: fire under those
 * who come close with a mirror against those who stay far, a crowd nobody can thin out, or an attack from
 * behind too fast to turn to.
 */
const APART: ReadonlyArray<readonly [Trait, Trait]> = [
	["embers", "mirror"],
	["embers", "shadow"],
	["ward", "embers"],
	["ward", "call"],
	["ward", "mirror"],
	["ward", "thirst"],
	["frenzy", "shadow"],
	["frenzy", "call"],
	["frenzy", "thirst"],
];

/** Whether two traits can be on the same foe. */
export function canJoin(one: Trait, other: Trait): boolean {
	if (one === other) return false;
	return !APART.some((pair) => pair.includes(one) && pair.includes(other));
}

/** Whether a species can have a trait: the ones that are about walking need one that walks. */
function suits(species: FoeSpecies, trait: Trait): boolean {
	return statsOf(species).speed > 0 || (trait !== "embers" && trait !== "shadow");
}

/** How many traits a champion of a floor has. */
export function traitsOn(floor: number): number {
	return NUMBERS.from.filter((from) => floor >= from).length;
}

/** Chooses some traits for a species, all of which can come together. */
export function pickTraits(random: SeededRandom, species: FoeSpecies, count: number): Trait[] {
	let picked: Trait[] = [];
	for (let trait of random.shuffle(TRAITS)) {
		if (picked.length >= count) break;
		if (suits(species, trait) && picked.every((other) => canJoin(other, trait))) picked.push(trait);
	}
	return picked;
}

/** Whether a foe has a trait. */
export function hasTrait({ traits }: Foe, trait: Trait): boolean {
	return traits?.includes(trait) === true;
}

/** How much faster than its kind a foe lives, which grows with its wounds; one off balance gains nothing. */
export function hasteOf(foe: Foe): number {
	if (foe.action.kind === "stagger" || !hasTrait(foe, "frenzy")) return 1;
	return 1 + NUMBERS.frenzy * Math.max(0, 1 - foe.life / mindOf(foe).whole);
}

/**
 * Whether a common hit wounds a foe with traits without stopping it, as happens for a moment after it was
 * thrown off balance and while it calls others. Any hit stops one that sinks into the shadows.
 */
export function isSteady(foe: Foe): boolean {
	if (foe.traits === undefined) return false;
	let { rite, steady } = mindOf(foe);
	return rite === null ? steady > 0 : rite.kind === "call";
}

/** Notes that a foe with traits was thrown off balance for some seconds, so it is steady after them. */
export function steadyAfter(foe: Foe, seconds: number): void {
	if (foe.traits !== undefined) mindOf(foe).steady = seconds + NUMBERS.steady;
}

/** Whether another foe protects this one now. Those who protect are never protected. */
export function isWarded(game: Game, foe: Foe): boolean {
	if (hasTrait(foe, "ward")) return false;
	return game.room.foes.some((other) => {
		let distance = Math.hypot(other.x - foe.x, other.y - foe.y);
		return hasTrait(other, "ward") && distance <= NUMBERS.ward.radius;
	});
}

/** Whether the mirror of a foe is up: awake, and neither off balance nor resting. */
export function isMirroring(foe: Foe): boolean {
	if (!hasTrait(foe, "mirror") || !isAwake(foe) || mindOf(foe).hidden) return false;
	return foe.action.kind !== "stagger" && foe.action.kind !== "rest";
}

/** Whether what travels in a direction meets the mirror of a foe; what comes from above or behind passes. */
export function reflects(foe: Foe, { x, y }: Vector): boolean {
	if (!isMirroring(foe)) return false;
	let front = FACINGS[foe.facing];
	return x * front.x + y * front.y < -NUMBERS.mirror.front * Math.hypot(x, y);
}

/**
 * Sends what met a mirror at the character, slower than it came, so it can be dodged or blocked. An
 * arrow turns around; a spell leaves a bolt of its own.
 */
export function throwBack(game: Game, foe: Foe, arrow?: Arrow): void {
	let from = arrow ?? { x: foe.x, y: foe.y - 4 };
	let way = directionTo(from, { x: game.hero.x, y: game.hero.y - 4 });
	let { power, speed } = NUMBERS.mirror;
	let back: Arrow = {
		x: from.x,
		y: from.y,
		velocity: { x: way.x * speed, y: way.y * speed },
		power: powerOf(foe) * power,
		returned: false,
		strong: isStronger(foe),
		by: blowOf(game.room, foe),
		...(arrow === undefined ? { look: "bolt" as const } : {}),
	};
	if (arrow === undefined) game.arrows.push(back);
	else {
		delete arrow.shot;
		Object.assign(arrow, back);
	}
	game.emit("blocked", foe);
	game.alert(foe);
}

/** Gives a foe with thirst a wound back for one its attack has just given; a dodge or a block gives none. */
export function quench(game: Game, foe: Foe | undefined, result: Landed): void {
	if (foe === undefined || result !== "wounded" || !hasTrait(foe, "thirst")) return;
	let { whole } = mindOf(foe);
	if (foe.life >= whole || foe.life <= 0) return;
	foe.life = Math.min(whole, foe.life + 1);
	game.emit("drank", foe);
}

/** Leaves the burst of a foe that has just fallen, which the room keeps until it goes off. */
export function leaveBurst(game: Game, foe: Foe): void {
	if (!hasTrait(foe, "burst")) return;
	let { delay, power, radius } = NUMBERS.burst;
	let burst: Burst = {
		x: foe.x,
		y: foe.y,
		kind: "burst",
		radius,
		time: 0,
		lands: delay,
		lasts: 0,
		power: powerOf(foe) * power,
		effects: null,
		tied: false,
		follows: false,
		by: blowOf(game.room, foe),
	};
	(game.room.bursts ??= []).push(burst);
}

/** Runs the bursts of the room out, and hits the character once if they are still inside one. */
export function stepBursts(game: Game, seconds: number): void {
	let { hero, room } = game;
	if (room.bursts === undefined || room.bursts.length === 0) return;
	for (let burst of room.bursts) {
		burst.time += seconds;
		if (burst.time < burst.lands) continue;
		game.emit("slam", burst);
		if (Math.hypot(hero.x - burst.x, hero.y - burst.y) > burst.radius) continue;
		let { by, power } = burst;
		game.strikeHero({ power, direction: directionTo(burst, hero), strong: true, by });
	}
	room.bursts = room.bursts.filter(({ lands, time }) => time < lands);
}
