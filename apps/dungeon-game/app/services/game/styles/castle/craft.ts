/**
 * What the castle does: chandeliers that creak and come down, and what each of its monsters does that no other one does,
 * from the mist of a vampire to the pages of a book.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../../engine";
import type { DiveMove } from "../../foes/moves";
import type { Foe, Vector } from "../../types";
import type { MonsterCraft, StyleCraft } from "../craft";

import { quarryOf } from "../../allies/state";
import { directionTo } from "../../combat";
import { markDive } from "../../foes/marks";
import { mindOf } from "../../foes/mind";
import { act } from "../../foes/perform";
import { fullLifeOf, isLost, moveOf } from "../../foes/state";
import { isBlocked } from "../../movement";
import { figuresOn, strikeWithDetail } from "../detail";

import type { Chandeliers } from "./chandeliers";

import { CHANDELIERS, looseIn } from "./chandeliers";
import { SMOKE } from "./dark-mage";
import { aimBlow, hasBitten } from "./drain";
import { BLIND } from "./headless-rider";
import { SPELL_BOOK } from "./spell-book";
import { BLOOD } from "./vampire";

/** The turns around the character tried for a place to come out at, the ones behind the monster first. */
const TURNS = [0, 0.6, -0.6, 1.3, -1.3, 2, -2, Math.PI] as const;

/** A free place some way from whoever a monster goes for, on its own side of them where there is one. */
function placeAway(game: Game, foe: Foe, away: number): Vector {
	let quarry = quarryOf(game, foe);
	let angle = Math.atan2(foe.y - quarry.y, foe.x - quarry.x);
	for (let far of [away, away * 0.7]) {
		for (let turn of TURNS) {
			let at = {
				x: quarry.x + Math.cos(angle + turn) * far,
				y: quarry.y + Math.sin(angle + turn) * far,
			};
			if (!isBlocked(game, at)) return at;
		}
	}
	return { x: foe.x, y: foe.y };
}

/** Takes a monster out of reach, with a sign on the floor where it will be back, which stays where it is. */
function vanish(game: Game, foe: Foe, id: string, away: number): void {
	let move = moveOf(game, foe, id) as DiveMove;
	let mind = mindOf(foe);
	mind.marks = [];
	act(foe, move.id, move.time);
	mind.hidden = true;
	Object.assign(markDive(game, foe, move), placeAway(game, foe, away), { follows: false });
	game.emit("hid", foe);
}

/** The vampires that already turned to mist. */
const MISTED = new WeakSet<Foe>();

/** The vampire: fed by the blows it lands, and mist once when little is left of it. */
const vampire: MonsterCraft = {
	step(game, foe) {
		if (hasBitten(game, foe)) foe.life = Math.min(fullLifeOf(foe), foe.life + BLOOD.gives);
		let isWhole = foe.life > fullLifeOf(foe) * BLOOD.mist;
		if (isWhole || MISTED.has(foe) || foe.action.kind === "idle") return false;
		MISTED.add(foe);
		vanish(game, foe, "vampire-mist", BLOOD.away);
		return false;
	},
	land(game, foe, hit) {
		aimBlow(game, foe);
		return hit;
	},
};

/** The rides that have already gone off their aim. */
const ASTRAY = new WeakSet<object>();

/** The rider: without its head, its horse goes to one side of where it was pointed. */
const rider: MonsterCraft = {
	step(_game, foe) {
		let { action } = foe;
		if (action.kind !== "windup" || action.move !== "blind-ride" || ASTRAY.has(action))
			return false;
		ASTRAY.add(action);
		let turn = mindOf(foe).attacks % 2 === 0 ? BLIND.astray : -BLIND.astray;
		let [cos, sin] = [Math.cos(turn), Math.sin(turn)];
		let { x, y } = action.aim;
		action.aim = { x: x * cos - y * sin, y: x * sin + y * cos };
		mindOf(foe).lost = Math.max(mindOf(foe).lost, 0.6);
		return false;
	},
};

/** The mage: it aims each bolt anew, and is gone in smoke when the character comes close between two spells. */
const mage: MonsterCraft = {
	step(game, foe) {
		let { action } = foe;
		let mind = mindOf(foe);
		if (action.kind === "act" && action.move === "dark-bolts")
			action.aim = directionTo(foe, quarryOf(game, foe));
		if (action.kind !== "hunt" || isLost(foe) || (mind.cooldowns.get("mage-smoke") ?? 0) > 0)
			return false;
		if (Math.hypot(game.hero.x - foe.x, game.hero.y - foe.y) > SMOKE.near) return false;
		mind.cooldowns.set("mage-smoke", moveOf(game, foe, "mage-smoke").cooldown ?? 0);
		vanish(game, foe, "mage-smoke", SMOKE.away);
		return false;
	},
};

/** The book: open at the page it is about to read, which its drawing takes its color from. */
const book: MonsterCraft = {
	step(_game, foe) {
		let { action } = foe;
		if (action.kind !== "windup") return false;
		let page = SPELL_BOOK.species.moves.findIndex(({ id }) => id === action.move);
		if (page >= 0) mindOf(foe).phase = page;
		return false;
	},
};

/** What the style does. */
export const CASTLE_CRAFT: StyleCraft<Chandeliers> = {
	/** Loosens the chandeliers somebody walks under, and brings down the ones that have creaked long enough. */
	step(game, { laid, seconds, spent }) {
		let loose = looseIn(laid);
		let figures = figuresOn(game);
		for (let [index, thing] of laid.things.entries()) {
			let since = loose.get(index);
			if (since === undefined) {
				if (spent.includes(index)) continue;
				let isUnder = figures.some(
					({ x, y }) => Math.hypot(x - thing.x, y - thing.y) <= CHANDELIERS.under,
				);
				if (isUnder) loosen(index, loose, spent);
				continue;
			}
			let lands = CHANDELIERS.creaks + CHANDELIERS.falls;
			loose.set(index, since + seconds);
			if (since >= lands || since + seconds < lands) continue;
			strikeWithDetail(
				game,
				{
					damage: "blunt",
					direction: { x: 0, y: 0 },
					power: CHANDELIERS.power,
					effects: { stun: CHANDELIERS.stun },
				},
				({ x, y }) => Math.hypot(x - thing.x, y - thing.y) <= CHANDELIERS.radius,
			);
		}
	},
	/** Loosens the chandeliers a blow, an arrow or a spell passes under. */
	touch(_game, { laid, spent }, { covers }) {
		let loose = looseIn(laid);
		for (let [index, thing] of laid.things.entries())
			if (!spent.includes(index) && covers(thing)) loosen(index, loose, spent);
	},
	monsters: { vampire, "headless-rider": rider, "dark-mage": mage, "spell-book": book },
};

/** Starts the creak of a chandelier, which counts as used from then on. */
function loosen(index: number, loose: Map<number, number>, spent: number[]): void {
	loose.set(index, 0);
	spent.push(index);
}
