/**
 * What the Swamp does: bubbles that burst, a tail that answers from behind, a swimmer that is faster in the water, ink that
 * stays on the floor and a dish that spills and fills again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../../engine";
import type { Throw } from "../../foes/throws";
import type { Foe, Room, Vector } from "../../types";
import type { StyleCraft } from "../craft";

import { directionTo, FACINGS, facingOf } from "../../combat";
import { mindOf } from "../../foes/mind";
import { begin, walk } from "../../foes/perform";
import { hasShield, isAwake, isTired, moveOf, speedOf } from "../../foes/state";
import { wayTo } from "../../movement";
import { groundAt } from "../../world/conditions";
import { TILE } from "../../world/geometry";
import { leave } from "../../world/leavings";
import { strikeWithDetail } from "../detail";

import type { Vents } from "./bubbles";

import { BUBBLES, burstsBetween, hitBubbles } from "./bubbles";
import { SWIM } from "./fishman";
import { SPILL } from "./kappa";
import { TAIL } from "./lizardman";
import { INK } from "./octopus";

/** The clock of each room with bubbles at its last step, which tells a blow how old each bubble is. */
const CLOCKS = new WeakMap<Vents, number>();

/** The ball of ink each octopus has in the air. */
const SPAT = new WeakMap<Foe, Throw>();

/** The seconds each kappa has been without its shell, and the ones it has been filling its dish for. */
const SPILT = new WeakMap<Foe, { since: number; filled: number }>();

/** Whether the character is behind a foe and near enough for its tail. */
function isBehind(game: Game, foe: Foe): boolean {
	let { hero } = game;
	if (Math.hypot(hero.x - foe.x, hero.y - foe.y) > TAIL.near) return false;
	let front = FACINGS[foe.facing];
	let way = directionTo(foe, hero);
	return way.x * front.x + way.y * front.y < -0.2;
}

/** Leaves a pool where the ball an octopus spat has burst, unless somebody sent it back. */
function spill(game: Game, foe: Foe): void {
	let flying = SPAT.get(foe);
	let { throws = [] } = game.room;
	if (flying !== undefined && !throws.includes(flying)) {
		SPAT.delete(foe);
		let { lasts, radius } = INK;
		if (!flying.turned) leave(game.room, { ...flying.to, kind: "ink", radius, lasts });
	}
	let spat = throws.find(({ by }) => by.id === foe.id);
	if (spat !== undefined) SPAT.set(foe, spat);
}

/** The middle of the water nearest to a point of a room, or null in a dry one. */
function waterNear(room: Room, { x, y }: Vector): Vector | null {
	let best: Vector | null = null;
	let least = Infinity;
	for (let [row, line] of (room.world?.ground ?? []).entries()) {
		for (let [column, ground] of Array.from(line).entries()) {
			if (ground !== "~" || room.tiles[row]?.[column] !== ".") continue;
			let at = { x: (column + 0.5) * TILE, y: (row + 0.5) * TILE };
			let far = Math.hypot(at.x - x, at.y - y);
			if (far >= least) continue;
			[best, least] = [at, far];
		}
	}
	return best;
}

/** Takes a kappa without its water to the nearest one, and answers whether it is on its way or filling its dish. */
function refill(game: Game, foe: Foe, seconds: number): boolean {
	if (hasShield(foe)) {
		SPILT.delete(foe);
		mindOf(foe).haste = 1;
		return false;
	}
	mindOf(foe).haste = SPILL.walks;
	let known = SPILT.get(foe) ?? { since: 0, filled: 0 };
	SPILT.set(foe, known);
	known.since += seconds;
	if (foe.action.kind === "stagger") known.filled = 0;
	if (foe.action.kind !== "hunt" || known.since < SPILL.waits) return false;
	if (groundAt(game.room, foe) === "~") {
		known.filled += seconds;
		if (known.filled < SPILL.fills) return true;
		foe.shield = 1;
		game.emit("emerged", foe);
		return false;
	}
	let water = waterNear(game.room, foe);
	if (water === null) return false;
	let way = wayTo(game.room, foe, water);
	foe.facing = facingOf(way);
	walk(game, foe, way, speedOf(foe), seconds);
	return true;
}

/** What the style does. */
export const SWAMP_CRAFT: StyleCraft<Vents> = {
	/** Bursts the bubbles whose time is over on whoever is near; a foe that waits asleep is let be. */
	step(game, { from, laid, to }) {
		CLOCKS.set(laid, to);
		for (let at of burstsBetween(laid, from, to)) {
			strikeWithDetail(
				game,
				{
					damage: "wind",
					direction: { x: 0, y: 0 },
					power: BUBBLES.power,
					effects: { poison: BUBBLES.poison },
				},
				(one) => {
					if (game.room.foes.some((foe) => foe === one && !isAwake(foe))) return false;
					return Math.hypot(one.x - at.x, one.y - at.y) <= BUBBLES.radius;
				},
			);
		}
	},
	/** Has the bubbles a blow, an arrow or a spell passes over burst early. */
	touch(_game, { laid }, { covers }) {
		hitBubbles(laid, CLOCKS.get(laid) ?? 0, covers);
	},
	monsters: {
		lizardman: {
			/** Turns on whoever is behind it while it rests, tail first. */
			step(game, foe) {
				if (foe.action.kind !== "rest" || isTired(foe)) return false;
				let tail = moveOf(game, foe, TAIL.move);
				let isReady = (mindOf(foe).cooldowns.get(tail.id) ?? 0) <= 0;
				if (isReady && foe.stamina >= tail.cost && isBehind(game, foe)) begin(game, foe, tail);
				return false;
			},
		},
		fishman: {
			/** Goes faster in the water, and slower out of it. */
			step(game, foe) {
				mindOf(foe).haste = groundAt(game.room, foe) === "~" ? SWIM.wet : SWIM.dry;
				return false;
			},
		},
		octopus: {
			/** Leaves its ink on the floor. */
			step(game, foe) {
				spill(game, foe);
				return false;
			},
		},
		kappa: {
			/** Goes for more water once it has spilt its own. */
			step: refill,
			/** Is hurt more while its dish is empty. */
			take: (_game, foe, hit) =>
				hasShield(foe) ? hit : { ...hit, power: hit.power * SPILL.weaker },
		},
	},
};
