/**
 * What the lair of the dragons does step by step: the puffs of its vents, the sting of the Wyvern, the turns of the heads
 * of the Chimera and the riddle of the Sphinx.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../../engine";
import type { Foe, Vector } from "../../types";
import type { StyleCraft } from "../craft";

import { quarryOf } from "../../allies/state";
import { FACINGS } from "../../combat";
import { mindOf } from "../../foes/mind";
import { begin } from "../../foes/perform";
import { stepRings } from "../../foes/rings";
import { moveOf } from "../../foes/state";
import { fits } from "../../movement";
import { leave } from "../../world/leavings";
import { strikeWithDetail } from "../detail";

import type { Vents } from "./vents";

import { HEADS } from "./chimera";
import { COATS } from "./colors";
import { ask, isAnswered, RIDDLE, riddleOf } from "./sphinx";
import { ventAt, VENTS } from "./vents";
import { STING } from "./wyvern";

/** Whom each vent has already reached, by the puff it did. */
const PUFFED = new WeakMap<Vents, Map<number, { pass: number; struck: Set<object> }>>();

/** The pass of each wyvern that its tail has already answered for. */
const STUNG = new WeakSet<Foe["action"]>();

/** The chimeras whose leading head has attacked and has not given its turn away yet. */
const TURNS = new WeakSet<Foe>();

/** Lands a puff on whoever is over the vent and leaves on the floor what the breath of its color leaves. */
function puff(game: Game, vents: Vents, { index, pass }: { index: number; pass: number }): void {
	let puffs = PUFFED.get(vents) ?? new Map<number, { pass: number; struck: Set<object> }>();
	PUFFED.set(vents, puffs);
	let { breath } = COATS[vents.color];
	let at = vents.at[index]!;
	let known = puffs.get(index);
	if (known?.pass !== pass) {
		known = { pass, struck: new Set() };
		puffs.set(index, known);
		if (breath.leaves !== undefined) {
			let { kind } = breath.leaves;
			leave(game.room, { kind, x: at.x, y: at.y, radius: VENTS.radius, lasts: VENTS.leaves });
		}
	}
	let { struck } = known;
	let { damage } = BLOWS[vents.color];
	let covers = (one: Vector & object) =>
		!struck.has(one) && Math.hypot(one.x - at.x, one.y - at.y) <= VENTS.radius;
	let hit = {
		damage,
		direction: { x: 0, y: 0 },
		power: VENTS.power,
		strong: false,
		effects: breath.effects ?? {},
	};
	for (let one of strikeWithDetail(game, hit, covers)) struck.add(one);
}

/** What the puff of each color is made of. */
const BLOWS = {
	red: { damage: "fire" },
	blue: { damage: "water" },
	white: { damage: "ice" },
	black: { damage: "darkness" },
	green: { damage: "earth" },
} as const;

/** Whether somebody is behind a foe, by where it looks. */
function isBehind({ facing, x, y }: Foe, one: Vector): boolean {
	let ahead = FACINGS[facing];
	return ahead.x * (one.x - x) + ahead.y * (one.y - y) < 0;
}

/** Places the three signs around whoever has to answer, where they can stand, one of them safe. */
function askAt(game: Game, foe: Foe): void {
	let quarry = quarryOf(game, foe);
	let move = moveOf(game, foe, "sphinx-riddle");
	let turned = mindOf(foe).attacks * 0.9 + foe.id;
	let signs = [0, 1, 2].map((index) => {
		let angle = turned + (index / 3) * Math.PI * 2;
		for (let far = RIDDLE.apart; far > 0; far -= 6) {
			let place = {
				x: quarry.x + Math.cos(angle) * far,
				y: quarry.y + Math.sin(angle) * far,
			};
			if (fits(game.room, place)) return place;
		}
		return { x: quarry.x, y: quarry.y };
	});
	let lasts = move.windup + RIDDLE.ring.time + RIDDLE.stays;
	ask(foe, { signs, safe: (mindOf(foe).attacks + foe.id) % 3, time: 0, lasts });
}

/** What the style does. */
export const DRAGONS_CRAFT: StyleCraft<Vents> = {
	/** Has each vent puff at its moment, once on whoever is over it. */
	step(game, { laid, to }) {
		for (let index = 0; index < laid.at.length; index++) {
			let { kind, pass } = ventAt(laid, index, to);
			if (kind === "puffing") puff(game, laid, { index, pass });
		}
	},
	monsters: {
		wyvern: {
			/** Stings, once after each pass, whoever stayed behind it. */
			step(game, foe) {
				let { action } = foe;
				if (action.kind !== "rest" || STUNG.has(action)) return false;
				STUNG.add(action);
				let quarry = quarryOf(game, foe);
				let isNear = Math.hypot(quarry.x - foe.x, quarry.y - foe.y) <= STING.reach;
				let isPass = mindOf(foe).cooldowns.get("wyvern-sting") === undefined;
				if (!isNear || !isPass || !isBehind(foe, quarry)) return false;
				let { facing } = foe;
				begin(game, foe, { ...moveOf(game, foe, "wyvern-sting"), cooldown: 1.5 });
				foe.facing = facing;
				return false;
			},
		},
		chimera: {
			/** Lets only the head whose turn it is attack, and gives the turn to the next one afterwards. */
			step(_game, foe) {
				let mind = mindOf(foe);
				let { action } = foe;
				if (action.kind === "windup") TURNS.add(foe);
				else if (action.kind !== "charge" && action.kind !== "act" && TURNS.has(foe)) {
					TURNS.delete(foe);
					mind.phase = (mind.phase + 1) % HEADS.length;
				}
				for (let [index, id] of HEADS.entries()) {
					if (index === mind.phase) mind.cooldowns.delete(id);
					else mind.cooldowns.set(id, 1);
				}
				return false;
			},
		},
		sphinx: {
			/** Asks its riddle while its paw is up, and has the floor shake from where it comes down. */
			step(game, foe, seconds) {
				let { action } = foe;
				let riddle = riddleOf(foe);
				let isAsking = action.kind === "windup" && action.move === "sphinx-riddle";
				if (isAsking && riddle === null) askAt(game, foe);
				else if (riddle !== null) {
					riddle.time += seconds;
					let isBroken = !isAsking && action.kind !== "rest" && action.kind !== "hunt";
					if (riddle.time >= riddle.lasts || isBroken) ask(foe, null);
				}
				stepRings(game, foe, seconds, { after: "sphinx-riddle", ring: RIDDLE.ring });
				return false;
			},
			/** Whoever stands on the sign that is unlike the other two feels nothing. */
			land(game, foe, hit) {
				return isAnswered(foe, game.hero) ? null : hit;
			},
		},
	},
};
