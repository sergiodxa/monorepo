/**
 * What the mountain does: a drum that throws everyone back when it is struck, and what each of its monsters does that no
 * other one does, from the wounds a troll closes to the copy a cat leaves behind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../../engine";
import type { Foe } from "../../types";
import type { MonsterCraft, StyleCraft } from "../craft";

import { quarryOf } from "../../allies/state";
import { directionTo } from "../../combat";
import { mindOf } from "../../foes/mind";
import { act, bring } from "../../foes/perform";
import { fullLifeOf, isLost, isThreatened } from "../../foes/state";
import { isBlocked, move } from "../../movement";
import { figuresOn, strikeWithDetail } from "../detail";

import type { Drums } from "./war-drum";

import { RAGE } from "./oni";
import { HEALING } from "./troll";
import { COPY } from "./two-tailed-cat";
import { beatsOf, DRUMS, ringOf } from "./war-drum";
import { HUNGER } from "./wendigo";
import { WILD } from "./werewolf";

/** How long each monster has gone without a hit, and what was left of it then. */
const UNHIT = new WeakMap<Foe, { life: number; condition: number; since: number }>();

/** Counts the seconds a monster has gone without a hit or a flame, starting over with each one. */
function secondsUnhit(foe: Foe, seconds: number): number {
	let last = UNHIT.get(foe) ?? { life: foe.life, condition: foe.armor.condition, since: 0 };
	let isLess = foe.life < last.life || foe.armor.condition < last.condition;
	let isHurt = isLess || foe.action.kind === "stagger" || foe.burning > 0;
	return isHurt ? 0 : last.since + seconds;
}

/** Notes how a monster is at the end of a step, to tell a hit on the next one. */
function note(foe: Foe, since: number): void {
	UNHIT.set(foe, { life: foe.life, condition: foe.armor.condition, since });
}

/** Gives a troll back some of its wounds and of its hide; a shield already broken stays broken. */
function mend(foe: Foe, seconds: number): void {
	let hide = HEALING.hide * seconds;
	foe.life = Math.min(fullLifeOf(foe), foe.life + HEALING.wounds * seconds);
	foe.armor.condition = Math.min(1, foe.armor.condition + hide);
	if (foe.shield !== null && foe.shield > 0) foe.shield = Math.min(1, foe.shield + hide);
}

/** The troll: closes its wounds and its hide while nobody hits it, unless it burns. */
const troll: MonsterCraft = {
	step(_game, foe, seconds) {
		let since = secondsUnhit(foe, seconds);
		if (since >= HEALING.after) mend(foe, seconds);
		note(foe, since);
		return false;
	},
};

/** The oni: red once badly hurt, and in the air for the last part of its jump. */
const oni: MonsterCraft = {
	step(game, foe, seconds) {
		let mind = mindOf(foe);
		let { action } = foe;
		if (mind.phase === 0 && foe.life <= fullLifeOf(foe) * RAGE.under) {
			mind.phase = 1;
			foe.might *= RAGE.harder;
			game.emit("called", foe);
		}
		if (mind.phase === 1 && action.kind === "rest") action.time -= seconds * (1 - 1 / RAGE.rests);
		if (action.kind === "windup" && action.move === "oni-leap")
			leap(game, foe, action.time, seconds);
		return false;
	},
};

/** Carries an oni toward the mark of its jump, so that it lands on it as the mark does. */
function leap(game: Game, foe: Foe, time: number, seconds: number): void {
	let mark = mindOf(foe).marks.find(({ tied }) => tied);
	if (mark === undefined || time < mark.lands * RAGE.crouches) return;
	let far = Math.hypot(mark.x - foe.x, mark.y - foe.y);
	let left = Math.max(seconds, mark.lands - time);
	let gone = Math.max(0, Math.min(far - 8, (far * seconds) / left));
	let way = directionTo(foe, mark);
	move(game.room, foe, { x: way.x * gone, y: way.y * gone }, { foe: true });
}

/** The werewolf: wild once badly hurt, after a howl that wakes the blood of the others. */
const werewolf: MonsterCraft = {
	step(_game, foe) {
		let mind = mindOf(foe);
		if (mind.phase === 1) return false;
		mind.cooldowns.set("werewolf-pounce", 0.5);
		let isFree = foe.action.kind === "hunt" || foe.action.kind === "rest";
		if (!isFree || foe.life > fullLifeOf(foe) * WILD.under) return false;
		mind.phase = 1;
		mind.haste = WILD.faster;
		act(foe, "werewolf-howl", 0.8);
		return false;
	},
};

/** The share of its growth a wendigo is at, from 0 for one just hit to 1. */
export function hungerOf(foe: Foe): number {
	return Math.min(1, (UNHIT.get(foe)?.since ?? 0) / HUNGER.grows);
}

/** What a share of growth multiplies something by. */
function grown(share: number, most: number): number {
	return 1 + (most - 1) * share;
}

/** The steps a wendigo is drawn growing in, few enough for its lines to stay sharp. */
const STEPS = 4;

/** The wendigo: grows while nobody hits it, and only once it has noticed somebody. */
const wendigo: MonsterCraft = {
	step(_game, foe, seconds) {
		let isAsleep = foe.action.kind === "idle";
		note(foe, isAsleep ? 0 : secondsUnhit(foe, seconds));
		mindOf(foe).haste = grown(hungerOf(foe), HUNGER.faster);
		return false;
	},
	land(_game, foe, hit) {
		return { ...hit, power: hit.power * grown(hungerOf(foe), HUNGER.harder) };
	},
	grows: (foe) => grown(Math.floor(hungerOf(foe) * STEPS) / STEPS, HUNGER.larger),
};

/** The cats that are only a copy of another. */
const COPIES = new WeakSet<Foe>();

/** Whether a cat is a copy that one hit undoes. */
export function isCopy(foe: Foe): boolean {
	return COPIES.has(foe);
}

/** Puts a copy where a cat stood, and the cat a jump away from whoever strikes. */
function leaveCopy(game: Game, foe: Foe): void {
	let { x, y } = foe;
	let quarry = quarryOf(game, foe);
	let angle = Math.atan2(y - quarry.y, x - quarry.x);
	let places = [0.7, -0.7, 1.4, -1.4, 0, 2.2, -2.2].map((turn) => ({
		x: x + Math.cos(angle + turn) * COPY.jumps,
		y: y + Math.sin(angle + turn) * COPY.jumps,
	}));
	let place = places.find((at) => !isBlocked(game, at));
	if (place === undefined) return;
	mindOf(foe).cooldowns.set("copy", COPY.again);
	Object.assign(foe, place);
	bring(game, [{ species: foe.species, at: { x, y } }]);
	let copy = game.room.foes.at(-1)!;
	COPIES.add(copy);
	Object.assign(copy, { isSpawned: true, life: 0.1, might: foe.might * COPY.power });
	copy.armor.protection = 0;
	mindOf(copy).protection = 0;
	copy.facing = foe.facing;
	game.emit("hid", { x, y });
}

/** The cat: jumps away from a blow of the character's and leaves a copy in its place. */
const cat: MonsterCraft = {
	step(game, foe) {
		if (isCopy(foe) || foe.isSpawned === true || foe.action.kind !== "hunt" || isLost(foe))
			return false;
		let isReady = (mindOf(foe).cooldowns.get("copy") ?? 0) <= 0;
		if (isReady && isThreatened(game, foe) && game.room.foes.length < COPY.crowd)
			leaveCopy(game, foe);
		return false;
	},
};

/** What the style does. */
export const MOUNTAIN_CRAFT: StyleCraft<Drums> = {
	/** Keeps everybody on foot out of the drums, and runs the ring of each beat over the floor. */
	step(game, { laid, seconds }) {
		let beats = beatsOf(laid);
		for (let [index, drum] of laid.things.entries()) {
			for (let one of figuresOn(game)) {
				let left = DRUMS.solid - Math.hypot(one.x - drum.x, one.y - drum.y);
				if (left <= 0) continue;
				let away = directionTo(drum, one);
				let by = { x: away.x * left - away.y * 0.6, y: away.y * left + away.x * 0.6 };
				move(game.room, one, by, { foe: one !== game.hero });
			}
			let beat = beats.get(index);
			if (beat === undefined) continue;
			beat.since += seconds;
			let ring = ringOf(beat);
			if (ring !== null) sweepRing(game, drum, beat.reached, ring);
			if (beat.since >= DRUMS.again) beats.delete(index);
		}
	},
	/** Makes a drum sound with any blow, arrow or spell that lands on it, whoever it comes from. */
	touch(_game, { laid }, { covers }) {
		let beats = beatsOf(laid);
		for (let [index, drum] of laid.things.entries()) {
			let isStruck = [
				[0, 0],
				[-DRUMS.reach, 0],
				[DRUMS.reach, 0],
				[0, -DRUMS.reach],
				[0, DRUMS.reach],
			].some(([x, y]) => covers({ x: drum.x + x!, y: drum.y + y! }));
			if (isStruck && !beats.has(index)) beats.set(index, { since: 0, reached: new Set() });
		}
	},
	monsters: { troll, oni, werewolf, wendigo, "two-tailed-cat": cat },
};

/** Throws back everyone the ring of a drum has just come to, each once a beat and away from it. */
function sweepRing(
	game: Game,
	drum: { x: number; y: number },
	reached: Set<object>,
	ring: number,
): void {
	for (let one of figuresOn(game)) {
		if (reached.has(one) || Math.hypot(one.x - drum.x, one.y - drum.y) > ring) continue;
		reached.add(one);
		strikeWithDetail(
			game,
			{
				damage: "blunt",
				direction: directionTo(drum, one),
				power: DRUMS.power,
				effects: { stun: DRUMS.stun, push: 2, drag: -DRUMS.push },
			},
			(figure) => figure === one,
		);
	}
}
