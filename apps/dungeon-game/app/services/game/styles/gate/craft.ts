/**
 * What the Gate of Demons does step by step: the columns of fire of its glyphs, the bomb that rolls and blows up, the ring imps
 * come from, the thread of the succubus and the turns of the three heads of Cerberus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../../engine";
import type { Mark } from "../../foes/mind";
import type { Foe, Vector } from "../../types";
import type { StyleCraft } from "../craft";

import { quarryOf } from "../../allies/state";
import { directionTo } from "../../combat";
import { isInSight } from "../../floor";
import { blowUp, isBlown, wholeHit } from "../../foes/blasts";
import { strike } from "../../foes/marks";
import { mindOf } from "../../foes/mind";
import { walk } from "../../foes/perform";
import { stepRings } from "../../foes/rings";
import { fullLifeOf, moveOf, powerOf } from "../../foes/state";
import { isVeiled } from "../../veil";
import { aimBlow, hasBitten } from "../castle/drain";
import { figuresOn, strikeWithDetail } from "../detail";

import type { Glyphs } from "./glyphs";

import { HEADS, HOWL_RING } from "./cerberus";
import { glyphAt, GLYPHS, lightGlyph } from "./glyphs";
import { IMP_RING } from "./greater-demon";
import { LIVE_BOMB_FUSE } from "./live-bomb";
import { PALE_THREAD } from "./succubus";

/** Whom the column of each glyph has already burned, by its number, since it was last lit. */
const BURNED = new WeakMap<Glyphs, Map<number, Set<object>>>();

/** The way each bomb rolls and how fast, for the ones a blow has sent. */
const ROLLING = new WeakMap<Foe, { way: Vector; speed: number }>();

/** Whose turn it is among the heads of each Cerberus, and the rest that last changed it. */
const TURNS = new WeakMap<Foe, { turn: number; rest: object | null }>();

/** Everyone the column of a glyph has already burned. */
function burnedBy(laid: Glyphs, index: number): Set<object> {
	let columns = BURNED.get(laid) ?? new Map<number, Set<object>>();
	BURNED.set(laid, columns);
	let burned = columns.get(index) ?? new Set<object>();
	columns.set(index, burned);
	return burned;
}

/** Burns whoever is in the column of a glyph, once each. */
function burnIn(game: Game, laid: Glyphs, index: number): void {
	let at = laid.things[index]!;
	let burned = burnedBy(laid, index);
	let { burn, power, radius } = GLYPHS;
	let hit = { damage: "fire", direction: { x: 0, y: 0 }, effects: { burn }, power } as const;
	let reached = strikeWithDetail(
		game,
		hit,
		(one) => !burned.has(one) && Math.hypot(one.x - at.x, one.y - at.y) <= radius,
	);
	for (let one of reached) burned.add(one);
}

/** The mark a lit bomb shows its blast with, or undefined while its fuse is out. */
function fuseOn(foe: Foe): Mark | undefined {
	return mindOf(foe).marks.find(({ kind }) => kind === "burst");
}

/** Lights the fuse of a bomb, or leaves one already lit with some seconds at least and at most. */
function light(foe: Foe, { least, most }: { least: number; most: number }): void {
	let lit = fuseOn(foe);
	if (lit === undefined) {
		lit = {
			kind: "burst",
			x: foe.x,
			y: foe.y,
			radius: LIVE_BOMB_FUSE.blast.radius,
			time: 0,
			lands: most,
			lasts: 0,
			power: 0,
			effects: null,
			tied: false,
			follows: false,
		};
		mindOf(foe).marks.push(lit);
	}
	lit.tied = false;
	let left = Math.max(least, Math.min(most, lit.lands - lit.time));
	lit.lands = lit.time + left;
	foe.action = { kind: "windup", time: 0, aim: { x: 0, y: 1 }, move: "bomb-fuse" };
}

/** Rolls a bomb on, and answers whether it has met another foe. */
function roll(game: Game, foe: Foe, seconds: number): boolean {
	let rolling = ROLLING.get(foe);
	if (rolling === undefined) return false;
	let { bump, slows } = LIVE_BOMB_FUSE;
	if (walk(game, foe, rolling.way, rolling.speed, seconds)) rolling.speed *= 0.5;
	rolling.speed *= Math.max(0, 1 - slows * seconds);
	return game.room.foes.some(
		(other) =>
			other !== foe &&
			!mindOf(other).hidden &&
			!isBlown(other) &&
			Math.hypot(other.x - foe.x, other.y - foe.y) <= bump,
	);
}

/** Stops a foe in the middle of something for some seconds. */
function cut(foe: Foe, length: number): void {
	foe.action = { kind: "stagger", time: 0, length, push: { x: 0, y: 0 } };
}

/** Whether a foe is in the middle of an attack, from the first sign of it. */
function isIn({ action }: Foe, move: string): boolean {
	return (action.kind === "windup" || action.kind === "act") && action.move === move;
}

/** Whether the thread between a succubus and whoever she reached holds: near enough, and with nothing between. */
function isHolding(game: Game, foe: Foe, one: Vector): boolean {
	if (one === game.hero && isVeiled(game.hero)) return false;
	let far = Math.hypot(one.x - foe.x, one.y - foe.y);
	return far <= PALE_THREAD.breaks && isInSight(game.room, foe, one);
}

/** Takes life at the end of a thread that lasted whole, which mends the succubus as much as it wounds. */
function drink(game: Game, foe: Foe): void {
	let { hero } = game;
	aimBlow(game, foe);
	let power = powerOf(foe, PALE_THREAD);
	strike(game, foe, { direction: directionTo(foe, hero), power, effects: null });
	if (!hasBitten(game, foe)) return;
	foe.life = Math.min(fullLifeOf(foe), foe.life + 1);
	foe.armor.condition = Math.min(1, foe.armor.condition + PALE_THREAD.mends);
	game.emit("drank", foe);
}

/** What the style does. */
export const GATE_CRAFT: StyleCraft<Glyphs> = {
	/** Lights each glyph somebody steps on, and burns whoever is still there when its column comes. */
	step(game, { laid, to }) {
		for (let [index, at] of laid.things.entries()) {
			let { kind } = glyphAt(laid, index, to);
			if (kind === "burning") burnIn(game, laid, index);
			if (kind !== "dark") continue;
			let isStepped = figuresOn(game).some(
				(one) => Math.hypot(one.x - at.x, one.y - at.y) <= GLYPHS.step,
			);
			if (!isStepped) continue;
			burnedBy(laid, index).clear();
			lightGlyph(laid, index, to);
		}
	},
	monsters: {
		"live-bomb": {
			/** Burns its fuse down wherever it is, rolls when a blow sent it, and blows up at its end or against another foe. */
			step(game, foe, seconds) {
				if (isBlown(foe)) return true;
				let lit = fuseOn(foe);
				if (lit === undefined) {
					ROLLING.delete(foe);
					return false;
				}
				let hasMet = roll(game, foe, seconds);
				Object.assign(lit, { x: foe.x, y: foe.y });
				if (hasMet || lit.time + seconds >= lit.lands) blowUp(game, foe, LIVE_BOMB_FUSE.blast);
				return true;
			},
			/**
			 * Only water puts it out; fire makes it burn faster, and any other blow lights it and sends it rolling. Only the
			 * first blow gives it more time, so it always goes off.
			 */
			take(_game, foe, hit) {
				if (isBlown(foe)) return wholeHit(hit);
				if (hit.damage === "water" || hit.damage === "ice") {
					mindOf(foe).marks = [];
					return hit;
				}
				let { caught, fuse, rolled, speed } = LIVE_BOMB_FUSE;
				if (hit.damage === "fire") {
					light(foe, { least: 0, most: caught });
					return null;
				}
				light(foe, { least: ROLLING.has(foe) ? 0 : rolled, most: fuse });
				let length = Math.hypot(hit.direction.x, hit.direction.y);
				if (length === 0) return null;
				let way = { x: hit.direction.x / length, y: hit.direction.y / length };
				ROLLING.set(foe, { way, speed });
				return null;
			},
		},
		"greater-demon": {
			/** Shows the ring while it opens, and counts the imps that came out of it as called. */
			step(game, foe) {
				let mind = mindOf(foe);
				for (let imp of game.room.foes)
					if (imp.species === "imp" && mindOf(imp).calls === Infinity) imp.isSpawned = true;
				let ring = mind.marks.find(({ kind, tied }) => tied && kind === "fire");
				if (!isIn(foe, "imp-ring")) {
					if (ring !== undefined) mind.marks = mind.marks.filter((mark) => mark !== ring);
					return false;
				}
				if (ring !== undefined) return false;
				let move = moveOf(game, foe, "imp-ring");
				mind.marks.push({
					kind: "fire",
					x: foe.x,
					y: foe.y,
					radius: IMP_RING.radius,
					time: 0,
					lands: move.windup + (move.kind === "call" ? move.time : 0) + 0.2,
					lasts: 0,
					power: 0,
					effects: null,
					tied: true,
					follows: false,
				});
				return false;
			},
			/** Any blow closes the ring, even one its hide stops. */
			take(game, foe, hit) {
				if (!isIn(foe, "imp-ring")) return hit;
				cut(foe, 0.6);
				game.emit("broken", foe);
				return hit;
			},
		},
		succubus: {
			/** Draws stamina and mana through her thread while it holds, and life once it has lasted whole. */
			step(game, foe, seconds) {
				let { action } = foe;
				if (action.kind !== "act" || action.move !== "pale-thread") return false;
				let { hero, magic } = game;
				let quarry = quarryOf(game, foe);
				if (!isHolding(game, foe, quarry)) {
					foe.action = { kind: "rest", time: 0, length: PALE_THREAD.open };
					return true;
				}
				if (quarry === hero) {
					hero.stamina = Math.max(0, hero.stamina - PALE_THREAD.stamina * seconds);
					magic.mana = Math.max(0, magic.mana - PALE_THREAD.mana * seconds);
				}
				if (action.time < action.length) return true;
				foe.action = { kind: "rest", time: 0, length: moveOf(game, foe, "pale-thread").rest };
				if (quarry === hero) drink(game, foe);
				return true;
			},
			/** Any blow cuts the thread, even one her clothes stop. */
			take(game, foe, hit) {
				if (!isIn(foe, "pale-thread")) return hit;
				cut(foe, PALE_THREAD.open);
				game.emit("broken", foe);
				return hit;
			},
		},
		cerberus: {
			/** Passes the turn to the next head after each attack, and lets the ring of the howl go. */
			step(game, foe, seconds) {
				let turns = TURNS.get(foe) ?? { turn: 0, rest: null };
				TURNS.set(foe, turns);
				if (foe.action.kind === "rest" && turns.rest !== foe.action)
					Object.assign(turns, { turn: (turns.turn + 1) % HEADS.length, rest: foe.action });
				mindOf(foe).phase = turns.turn;
				foe.moves = [HEADS[turns.turn]!];
				stepRings(game, foe, seconds, { after: "cerberus-howl", ring: HOWL_RING });
				return false;
			},
		},
	},
};
