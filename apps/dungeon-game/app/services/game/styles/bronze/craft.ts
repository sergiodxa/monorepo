/**
 * What the City of Bronze does step by step: its belts carry everybody on them, the Automaton keeps its
 * rhythm, two hounds take a side each, and the owl holds its light on the character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../../engine";
import type { Mark } from "../../foes/mind";
import type { Foe, Vector } from "../../types";
import type { StyleCraft } from "../craft";

import { quarryOf } from "../../allies/state";
import { directionTo, facingOf, FACINGS } from "../../combat";
import { isInSight } from "../../floor";
import { mindOf } from "../../foes/mind";
import { begin, walk } from "../../foes/perform";
import {
	companyOf,
	isConfused,
	isLost,
	isSurrounding,
	isTired,
	moveOf,
	speedOf,
	statsOf,
} from "../../foes/state";
import { isBlocked, move as shift, wayTo } from "../../movement";
import { figuresOn } from "../detail";

import type { Belts } from "./belts";

import { KEY, RHYTHM } from "./automaton";
import { BELT, beltAt } from "./belts";
import { PAIR } from "./bronze-hound";
import { BEAM } from "./bronze-owl";

/** The last of its blows each automaton has given since it began to count. */
const COUNTS = new WeakMap<Foe, number>();

/** Goes on with the next blow as soon as one is over, and starts to count again after anything else. */
function keepTime(game: Game, foe: Foe): void {
	let { action } = foe;
	if (action.kind === "windup" || action.kind === "act") {
		let index = RHYTHM.findIndex((id) => id === action.move);
		if (index >= 0) COUNTS.set(foe, index);
		return;
	}
	let next = RHYTHM[(COUNTS.get(foe) ?? RHYTHM.length) + 1];
	if (action.kind !== "rest" || next === undefined) {
		COUNTS.delete(foe);
		return;
	}
	if (isTired(foe) || isSurrounding(game, foe)) return;
	foe.facing = facingOf(directionTo(foe, quarryOf(game, foe)));
	begin(game, foe, moveOf(game, foe, next));
}

/** The other hound of a pair: they go two by two, in the order they came. */
function partnerOf(game: Game, foe: Foe): Foe | null {
	let pack = [foe, ...companyOf(game, foe)]
		.filter(({ species }) => species === foe.species)
		.sort((one, other) => one.id - other.id);
	let index = pack.indexOf(foe);
	return pack[index % 2 === 0 ? index + 1 : index - 1] ?? null;
}

/** How far a hound is from a place. */
function away(one: Vector, place: Vector): number {
	return Math.hypot(one.x - place.x, one.y - place.y);
}

/**
 * The place of a hound when a pair closes on its prey: one end of the first line through it with room at both,
 * so the two always agree on the line and neither crosses the other. Null where no line has room.
 */
function sideFor(game: Game, foe: Foe, partner: Foe, quarry: Vector): Vector | null {
	for (let { x, y } of PAIR.lines) {
		let ends = [1, -1].map((side) => ({
			x: quarry.x + x * side * PAIR.orbit,
			y: quarry.y + y * side * PAIR.orbit,
		}));
		if (ends.some((end) => isBlocked(game, end) || !isInSight(game.room, quarry, end))) continue;
		let [near, far] = ends as [Vector, Vector];
		let isStraight = away(foe, near) + away(partner, far) <= away(foe, far) + away(partner, near);
		return isStraight ? near : far;
	}
	return null;
}

/**
 * Goes to the side of its prey the other hound is not on.
 * @returns whether it is still on its way; there, or tired of looking for its place, it hunts as any other.
 */
function flank(game: Game, foe: Foe, seconds: number): boolean {
	let partner = partnerOf(game, foe);
	if (foe.action.kind !== "hunt" || partner === null) return false;
	if (isLost(foe) || isConfused(foe) || foe.action.time > PAIR.patience) return false;
	let quarry = quarryOf(game, foe);
	let mine = directionTo(quarry, foe);
	let other = directionTo(quarry, partner);
	let isApart = mine.x * other.x + mine.y * other.y <= PAIR.apart;
	let isNear = Math.hypot(foe.x - quarry.x, foe.y - quarry.y) <= PAIR.orbit + PAIR.near;
	if (isApart && isNear) return false;
	if (isApart) return go(game, foe, quarry, seconds);
	let place = sideFor(game, foe, partner, quarry);
	return place !== null && go(game, foe, place, seconds);
}

/** Runs toward a place looking at its prey, answering whether it moved. */
function go(game: Game, foe: Foe, to: Vector, seconds: number): boolean {
	foe.facing = facingOf(directionTo(foe, quarryOf(game, foe)));
	let before = foe.walked;
	let isStopped = walk(game, foe, wayTo(game.room, foe, to), speedOf(foe), seconds);
	return !isStopped && foe.walked > before;
}

/** The light of an owl on the floor, which goes out with its signal. */
function lightOf(foe: Foe): Mark | undefined {
	return mindOf(foe).marks.find(({ kind }) => kind === "beam");
}

/** Lights the floor under its prey and follows them slowly, rousing the others for as long as they stand in it. */
function shine(game: Game, foe: Foe, seconds: number): boolean {
	let { action } = foe;
	let mind = mindOf(foe);
	let light = lightOf(foe);
	if (action.kind !== "act" || action.move !== "owl-beam") {
		if (light !== undefined) mind.marks = mind.marks.filter((mark) => mark !== light);
		return false;
	}
	let quarry = quarryOf(game, foe);
	if (light === undefined) {
		light = {
			x: quarry.x,
			y: quarry.y,
			kind: "beam",
			radius: BEAM.radius,
			time: 0,
			lands: action.length,
			lasts: 0,
			power: 0,
			effects: null,
			tied: true,
			follows: false,
			isWay: true,
		};
		mind.marks.push(light);
	}
	let far = Math.hypot(quarry.x - light.x, quarry.y - light.y);
	let way = directionTo(light, quarry);
	let gone = Math.min(far, BEAM.follows * seconds);
	light.x += way.x * gone;
	light.y += way.y * gone;
	foe.facing = facingOf(directionTo(foe, light));
	if (far <= BEAM.radius)
		for (let other of companyOf(game, foe)) {
			let mate = mindOf(other);
			mate.roused = Math.max(mate.roused, BEAM.lingers);
		}
	if (action.time < action.length) return true;
	mind.marks = mind.marks.filter((mark) => mark !== light);
	foe.action = { kind: "rest", time: 0, length: moveOf(game, foe, "owl-beam").rest };
	return true;
}

/** What the style does. */
export const BRONZE_CRAFT: StyleCraft<Belts> = {
	/** Carries everybody who stands on a belt, up to whatever is in the way. */
	step(game, { laid, seconds }) {
		for (let one of figuresOn(game)) {
			let belt = beltAt(laid, one);
			if (belt === null || one.action.kind === "fallen") continue;
			let species = "species" in one ? one.species : null;
			if (species !== null && statsOf(species).speed === 0) continue;
			let far = belt.way * BELT.speed * seconds;
			let by = belt.along === "x" ? { x: far, y: 0 } : { x: 0, y: far };
			shift(game.room, one, by, { foe: one !== game.hero });
		}
	},
	monsters: {
		automaton: {
			step(game, foe) {
				keepTime(game, foe);
				return false;
			},
			/** A blow from behind while it winds itself up reaches its key. */
			take(_game, foe, hit) {
				let front = FACINGS[foe.facing];
				let isBehind = front.x * hit.direction.x + front.y * hit.direction.y > KEY.back;
				if (!isTired(foe) || !isBehind) return hit;
				let stun = (hit.effects?.stun ?? 0) + KEY.stun;
				return { ...hit, power: hit.power * KEY.power, effects: { ...hit.effects, stun } };
			},
		},
		"bronze-hound": { step: flank },
		"bronze-owl": { step: shine },
	},
};
