/**
 * The fight with Tiamat: her heads come out of the circle and share one life bar, then her chest does, then all of her,
 * when each head has a part of the last bar and can fall. It says whose turn it is to strike, where every head goes and
 * how she moves, and the attacks themselves run as those of any other foe.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { MonsterCraft } from "../styles/craft";
import type { Facing, Foe, Vector } from "../types";
import type { WorldFixture } from "../world/types";

import { AIDS, FIXED_STEP } from "../balance";
import { createFoe } from "../foes/create";
import { markPath } from "../foes/marks";
import { mindOf } from "../foes/mind";
import { isHolding } from "../foes/patience";
import { act, begin } from "../foes/perform";
import { movesOf } from "../foes/state";
import { move } from "../movement";
import { isLair } from "../world/geometry";

import type { HeadSpecies } from "./kinds";
import type { Emergence, Spot } from "./poses";
import type { HeadFoe, Tiamat, TiamatStage } from "./tiamat";

import {
	CIRCLE,
	CLAWS,
	FALLS,
	FEET,
	GLIDE,
	LAST_RESTS,
	OPENINGS,
	PAUSES,
	RISES,
	SINKS,
	STRUCK,
	TURN,
	VANISHES,
	WALK,
	WEIGHT,
} from "./balance";
import { isHead, TIAMAT_HEADS } from "./kinds";
import { placeOf } from "./poses";
import { depthOf } from "./seals";
import { awake, headPose, isAttacking, spotOf } from "./tiamat";

/** The life a head keeps when a hit empties the bar of all of them, until the next bar fills it. */
const EMBER = 0.001;

/** How high a head has to be over the floor for no blow of a weapon in the hand to reach it, in pixels. */
const REACHED = 40;

/** One of her heads, which joins the others in the circle. */
function headOf(game: Game, species: HeadSpecies, id: number, at: Vector): HeadFoe {
	let floor = depthOf(game.seed, game.progress.world);
	return Object.assign(createFoe(id, species, at, { floor }), { species });
}

/** Begins something she does for a while, when nothing hurts her nor anybody else. */
function enter(game: Game, tiamat: Tiamat, stage: TiamatStage, length: number): void {
	Object.assign(tiamat, { stage, length, time: 0, clawing: null, turning: 0 });
	for (let { foe } of awake(tiamat)) {
		let mind = mindOf(foe);
		mind.marks = [];
		mind.turning = true;
		mind.steady = 0;
		act(foe, "roar", length + 1);
	}
	game.arrows = game.arrows.filter(({ by, returned }) => by?.by !== "foe" || returned);
}

/** Fills the bar of a phase, which is one for all of her heads until she is whole. */
function fill(tiamat: Tiamat, whole: number): void {
	let isShared = tiamat.phase < 2;
	let share = isShared ? 1 : 1 / TIAMAT_HEADS.length;
	for (let { foe } of awake(tiamat)) {
		let mind = mindOf(foe);
		foe.life = whole * share;
		foe.armor.condition = 1;
		foe.stamina = 100;
		Object.assign(foe, { burning: 0, poisoned: 0, slowed: 0, soaked: 0 });
		mind.whole = foe.life;
		mind.life = foe.life;
		mind.phase = tiamat.phase;
		mind.limits = { most: WEIGHT.most / share, ailing: WEIGHT.ailing / share };
	}
	tiamat.bar = whole * share;
	tiamat.isSpent = false;
}

/** Calls Tiamat out of the circle of her lair. */
export function wakeTiamat(game: Game, circle: WorldFixture): void {
	let { room } = game;
	if (circle.used === true || room.tiamat !== undefined) return;
	circle.used = true;
	let first = Math.max(0, ...room.foes.map(({ id }) => id)) + 1;
	let heads = TIAMAT_HEADS.map((species, index) => headOf(game, species, first + index, CIRCLE));
	let tiamat: Tiamat = {
		phase: 0,
		stage: "rises",
		time: 0,
		length: RISES.first,
		at: { x: CIRCLE.x, y: CIRCLE.y },
		facing: "down",
		heads,
		asleep: [],
		vanishing: [],
		bar: 0,
		isSpent: false,
		last: null,
		attacks: 0,
		wait: 0,
		claws: 0,
		clawing: null,
		walked: 0,
		turning: 0,
	};
	room.tiamat = tiamat;
	room.foes.push(...heads);
	fill(tiamat, heads[0]!.life);
	enter(game, tiamat, "rises", RISES.first);
	game.emit("tiamat-came", tiamat.at);
}

/**
 * Keeps a head without life in the fight while all of them share a bar: the bar is what a hit empties then.
 * @returns whether it stays.
 */
export function holdHead({ room }: Game, foe: Foe): boolean {
	let { tiamat } = room;
	if (tiamat === undefined || !isHead(foe.species) || tiamat.phase === 2) return false;
	foe.life = EMBER;
	tiamat.isSpent = true;
	return true;
}

/** Has a head that falls vanish with its neck, and the circle carry her away with the last of them. */
export function noteHead(game: Game, foe: Foe): void {
	let { tiamat } = game.room;
	if (tiamat === undefined || !isHead(foe.species)) return;
	if (tiamat.asleep.includes(foe.species)) return;
	tiamat.asleep.push(foe.species);
	game.emit("tiamat-slept", foe, { species: foe.species });
	if (tiamat.asleep.length < TIAMAT_HEADS.length) {
		tiamat.vanishing.push({ index: TIAMAT_HEADS.indexOf(foe.species), time: 0 });
		return;
	}
	enter(game, tiamat, "falls", FALLS);
}

/** Takes from the bar all of her heads share the largest loss of any of them, so a blow that reaches several counts once. */
function drain(tiamat: Tiamat): void {
	if (tiamat.phase === 2) return;
	let least = Math.min(...awake(tiamat).map(({ foe }) => foe.life));
	tiamat.bar = tiamat.isSpent ? 0 : Math.max(0, least);
	for (let { foe } of awake(tiamat)) {
		foe.life = Math.max(EMBER, tiamat.bar);
		mindOf(foe).life = foe.life;
	}
}

/** Brings out more of her, with the next bar full. */
function emerge(game: Game, tiamat: Tiamat): void {
	let whole = mindOf(tiamat.heads[0]!).whole;
	tiamat.phase = (tiamat.phase + 1) as Emergence;
	Object.assign(tiamat, { attacks: 0, claws: CLAWS.cooldown, last: null, wait: 0.4 });
	fill(tiamat, whole);
	enter(game, tiamat, "rises", RISES.bar);
	game.emit("tiamat-rose", tiamat.at);
}

/** Opens the circle in the next of its places that is far enough from the character. */
function reopen(game: Game, tiamat: Tiamat): void {
	let { hero } = game;
	let { clear, spots } = OPENINGS;
	let from = spots.findIndex(({ x, y }) => x === tiamat.at.x && y === tiamat.at.y);
	let turns = spots.map((_, step) => spots[(from + 1 + step) % spots.length]!);
	let far = turns.find(({ x, y }) => Math.hypot(x - hero.x, y - hero.y) >= clear) ?? turns[0]!;
	tiamat.at = { ...far };
	tiamat.attacks = 0;
	tiamat.facing = sideOf(game, tiamat);
	enter(game, tiamat, "rises", RISES.again);
}

/** The side of her the character is on; only her body, never her heads alone, turns to a side. */
function sideOf({ hero }: Game, { at, phase }: Pick<Tiamat, "at" | "phase">): Facing {
	let [x, y] = [hero.x - at.x, hero.y - at.y];
	let isBeside = Math.abs(x) > TURN.side && Math.abs(x) > Math.abs(y) * TURN.share;
	if (phase > 0 && isBeside) return x < 0 ? "left" : "right";
	return y < 0 ? "up" : "down";
}

/** Turns her to the character once they have been on another side for a moment and no head is striking. */
function turn(game: Game, tiamat: Tiamat): void {
	let side = sideOf(game, tiamat);
	tiamat.turning = side === tiamat.facing ? 0 : tiamat.turning + FIXED_STEP;
	let isBusy = tiamat.heads.some(isAttacking) || tiamat.clawing !== null;
	if (isBusy || tiamat.turning < TURN.after) return;
	tiamat.facing = side;
	tiamat.turning = 0;
}

/** Walks her toward the character on her four legs, while no head is striking. */
function step(game: Game, tiamat: Tiamat): void {
	let { hero } = game;
	let { at } = tiamat;
	let far = Math.hypot(hero.x - at.x, (hero.y - at.y) * 2) - feetOf(tiamat).x;
	let isStriking = tiamat.heads.some(({ action }) => action.kind === "rest");
	if (far < WALK.near || isStriking || tiamat.clawing !== null) return;
	let away = Math.hypot(hero.x - at.x, hero.y - at.y);
	let gone = WALK.speed * FIXED_STEP;
	let { bottom, left, right, top } = WALK.within;
	at.x = Math.min(right, Math.max(left, at.x + ((hero.x - at.x) / away) * gone));
	at.y = Math.min(bottom, Math.max(top, at.y + ((hero.y - at.y) / away) * gone));
	tiamat.walked += gone;
}

/** The next head to strike: every second one, so it is never the neighbor of the last, among those that are free. */
function nextHead(tiamat: Tiamat): { foe: HeadFoe; index: number } | null {
	let heads = awake(tiamat);
	let { last } = tiamat;
	for (let turn = 1; turn <= TIAMAT_HEADS.length; turn++) {
		let index = ((last ?? 3) + turn * 2) % TIAMAT_HEADS.length;
		let head = heads.find((one) => one.index === index);
		if (head !== undefined && ["hunt", "idle"].includes(head.foe.action.kind)) return head;
	}
	return null;
}

/** The seconds after an attack begins until another may, which some wait for with every head at rest. */
function pauseAfter({ attacks, phase }: Tiamat, left: number): number {
	if (phase === 0) return PAUSES.alone;
	if (phase === 1) return attacks % 2 === 1 ? PAUSES.pair.inside : PAUSES.pair.after;
	return PAUSES.left[left - 1]!;
}

/** Has the next head strike once its turn comes. */
function strike(game: Game, tiamat: Tiamat): void {
	let heads = awake(tiamat);
	let striking = heads.filter(({ foe }) => isAttacking(foe)).length;
	let isPair = tiamat.phase === 1 && tiamat.attacks % 2 === 1;
	let most = isPair || (tiamat.phase === 2 && heads.length > 1) ? 2 : 1;
	if (striking >= most) return;
	tiamat.wait = Math.max(0, tiamat.wait - FIXED_STEP);
	if (tiamat.wait > 0) return;
	let head = nextHead(tiamat);
	if (head === null) return;
	let first = movesOf(game, head.foe)[0]!;
	head.foe.stamina = 100;
	mindOf(head.foe).mouth = mouthAt(tiamat, head.index);
	begin(game, head.foe, first);
	tiamat.last = head.index;
	tiamat.attacks++;
	tiamat.wait = pauseAfter(tiamat, heads.length);
}

/** Where the breath of a head starts on the floor. */
function mouthAt(tiamat: Tiamat, index: number): Vector {
	return placeOf(tiamat.at, tiamat.facing, spotOf(tiamat, index, "strike"));
}

/** The half across and the half down of the room she takes on the floor. */
function feetOf({ facing, phase, stage }: Tiamat): Vector {
	if (stage !== "fights") return FEET.rising;
	let feet = FEET.bars[phase];
	let isAside = phase > 0 && (facing === "left" || facing === "right");
	return isAside ? { x: FEET.side, y: feet.y } : feet;
}

/** How far a figure is from her feet, where 1 is their edge. */
function nearness(tiamat: Tiamat, one: Vector): number {
	let feet = feetOf(tiamat);
	return Math.hypot((one.x - tiamat.at.x) / feet.x, (one.y - tiamat.at.y) / feet.y);
}

/** Moves the character and their allies off the place she takes, faster while she comes out of it. */
function clear(game: Game, tiamat: Tiamat): void {
	if (tiamat.stage === "falls") return;
	let isRising = tiamat.stage !== "fights";
	let far = (isRising ? FEET.pushes : FEET.clears) * FIXED_STEP;
	for (let one of [game.hero, ...game.allies]) {
		if (nearness(tiamat, one) >= 1) continue;
		let feet = feetOf(tiamat);
		let x = (one.x - tiamat.at.x) / feet.x ** 2;
		let y = (one.y - tiamat.at.y) / feet.y ** 2;
		let long = Math.hypot(x, y);
		let way = long === 0 ? { x: 0, y: 1 } : { x: x / long, y: y / long };
		move(game.room, one, { x: way.x * far, y: way.y * far });
	}
}

/** Strikes the floor with her claws, one and then the other, where whoever is too close stands. */
function claw(game: Game, tiamat: Tiamat): void {
	let [head] = awake(tiamat).map(({ foe }) => foe);
	if (tiamat.clawing !== null) {
		if (head === undefined || !isHolding(game, head)) tiamat.clawing += FIXED_STEP;
		if (tiamat.clawing > CLAWS.lands + CLAWS.apart + STRUCK) tiamat.clawing = null;
		return;
	}
	tiamat.claws = Math.max(0, tiamat.claws - FIXED_STEP);
	let { hero } = game;
	let { at } = tiamat;
	let feet = feetOf(tiamat);
	let isNear =
		Math.hypot((hero.x - at.x) / (feet.x + CLAWS.near), (hero.y - at.y) / (feet.y + CLAWS.near)) <
		1;
	if (tiamat.claws > 0 || !isNear || head === undefined) return;
	let warning = game.aids.warnings ? AIDS.warning : 0;
	tiamat.clawing = -warning;
	tiamat.claws = CLAWS.cooldown;
	let side = hero.x < at.x ? 1 : -1;
	for (let blow of [0, 1]) {
		markPath(
			head,
			{
				kind: "slam",
				radius: CLAWS.radius,
				lands: warning + CLAWS.lands + blow * CLAWS.apart,
				lasts: 0,
				power: CLAWS.power,
				effects: { push: 0.8 },
			},
			{ x: hero.x + blow * side * CLAWS.radius, y: hero.y },
		);
	}
	game.emit("tiamat-clawed", at);
}

/** Moves a head toward where its pose takes it, and says whether a weapon in the hand reaches it there. */
function settle(tiamat: Tiamat, { foe, index }: { foe: HeadFoe; index: number }): void {
	let spot: Spot = spotOf(tiamat, index);
	let to = placeOf(tiamat.at, tiamat.facing, spot);
	let far = Math.hypot(to.x - foe.x, to.y - foe.y);
	let gone = tiamat.stage === "fights" ? Math.min(far, GLIDE * FIXED_STEP) : far;
	if (far > 0) {
		foe.x += ((to.x - foe.x) / far) * gone;
		foe.y += ((to.y - foe.y) / far) * gone;
	}
	let mind = mindOf(foe);
	let pose = headPose(tiamat, index);
	let isDown = pose === "tired" || pose === "strike";
	mind.raised = !(isDown && far < REACHED);
	mind.mouth = mouthAt(tiamat, index);
	foe.facing = tiamat.facing;
	let { action } = foe;
	let isLast = awake(tiamat).length === 1;
	if (isLast && action.kind === "rest" && action.time === 0) action.length *= LAST_RESTS;
}

/** Ends whatever she does for a while: she fights once she is out, comes out elsewhere, or is gone. */
function conclude(game: Game, tiamat: Tiamat): void {
	if (tiamat.stage === "sinks") {
		reopen(game, tiamat);
		game.emit("tiamat-moved", tiamat.at);
		return;
	}
	if (tiamat.stage === "falls") {
		delete game.room.tiamat;
		game.emit("tiamat-gone", tiamat.at);
		return;
	}
	Object.assign(tiamat, { stage: "fights", time: 0, length: Infinity });
	tiamat.wait = Math.max(tiamat.wait, 0.5);
	for (let { foe } of awake(tiamat)) {
		mindOf(foe).turning = false;
		foe.action = { kind: "hunt", time: 0 };
	}
}

/** Advances the fight in her lair by a step, after her heads have taken theirs. */
export function stepTiamat(game: Game): void {
	let { tiamat } = game.room;
	if (tiamat === undefined) return;
	tiamat.time += FIXED_STEP;
	for (let head of tiamat.vanishing) head.time += FIXED_STEP;
	tiamat.vanishing = tiamat.vanishing.filter(({ time }) => time < VANISHES);
	if (tiamat.stage === "fights") {
		drain(tiamat);
		if (tiamat.isSpent) emerge(game, tiamat);
		else {
			turn(game, tiamat);
			if (tiamat.phase === 2) step(game, tiamat);
			if (tiamat.phase > 0) claw(game, tiamat);
			let isDone = tiamat.phase === 0 && tiamat.attacks >= SINKS.after;
			let isStill = awake(tiamat).every(({ foe }) => foe.action.kind === "hunt");
			if (!isDone) strike(game, tiamat);
			else if (isStill) enter(game, tiamat, "sinks", SINKS.time);
		}
	} else {
		for (let { foe } of awake(tiamat)) {
			mindOf(foe).turning = true;
			if (foe.action.kind !== "act") act(foe, "roar", tiamat.length + 1);
		}
		if (tiamat.time >= tiamat.length) conclude(game, tiamat);
	}
	clear(game, tiamat);
	for (let head of awake(tiamat)) settle(tiamat, head);
}

/** Leaves the lair as it was before anybody touched its circle, once the character is in another room. */
export function leaveLair({ room, rooms }: Game): void {
	let lair = rooms.find(isLair);
	if (lair === undefined || lair === room || lair.tiamat === undefined) return;
	let isBeaten = lair.tiamat.stage === "falls";
	delete lair.tiamat;
	lair.foes = lair.foes.filter(({ species }) => !isHead(species));
	let circle = lair.world?.fixtures.find(({ kind }) => kind === "circle");
	if (circle !== undefined) circle.used = isBeaten;
}

/** What every head does on its own: nothing until its turn comes. */
const HEAD: MonsterCraft = {
	step: (_, { action }) => action.kind === "hunt" || action.kind === "idle",
};

/** What each head does that no other foe does. */
export const HEAD_CRAFTS: Readonly<Record<HeadSpecies, MonsterCraft>> = {
	"tiamat-red": HEAD,
	"tiamat-blue": HEAD,
	"tiamat-white": HEAD,
	"tiamat-black": HEAD,
	"tiamat-green": HEAD,
};
