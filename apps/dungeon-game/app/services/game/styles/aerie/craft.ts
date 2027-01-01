/**
 * What the Harpies' Nest does: the wind that takes along whoever is in its lane, and a bear that always looks at
 * whoever it is after.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, Vector } from "../../types";
import type { StyleCraft } from "../craft";

import { quarryOf } from "../../allies/state";
import { directionTo, facingOf } from "../../combat";
import { mindOf } from "../../foes/mind";
import { statsOf } from "../../foes/state";
import { move } from "../../movement";
import { resistanceTo } from "../../named/resists";

import type { Lane } from "./gusts";

import { gustAt, GUSTS, isInLane, wayOf } from "./gusts";
import { LANDED } from "./harpy";

/** The harpies that are swooping. */
const SWOOPING = new WeakSet<Foe>();

/** What the style does. */
export const AERIE_CRAFT: StyleCraft<Lane> = {
	/** Takes along everybody in the lane, on foot or in the air, while the wind blows. */
	step(game, { laid, seconds, to }) {
		if (gustAt(to).kind !== "blowing") return;
		let way = wayOf(laid);
		let by: Vector = { x: way.x * GUSTS.speed * seconds, y: way.y * GUSTS.speed * seconds };
		let { allies, hero, room } = game;
		let isHeld = hero.action.kind === "fallen" || resistanceTo(game, "wind") !== null;
		if (isInLane(laid, hero) && !isHeld) move(room, hero, by);
		for (let ally of allies) if (isInLane(laid, ally)) move(room, ally, by);
		for (let foe of room.foes) {
			if (mindOf(foe).hidden || statsOf(foe.species).speed === 0 || !isInLane(laid, foe)) continue;
			move(room, foe, by, { foe: true });
		}
	},
	monsters: {
		harpy: {
			/** Brings it down out of breath at the end of each swoop, so there is always a time to reach it. */
			step(_game, foe) {
				let isSwooping = foe.action.kind === "charge";
				if (SWOOPING.has(foe) && foe.action.kind === "rest")
					foe.stamina = Math.min(foe.stamina, LANDED.stamina);
				if (isSwooping) SWOOPING.add(foe);
				else SWOOPING.delete(foe);
				return false;
			},
		},
		"feathered-bear": {
			/** Turns its head to whoever it is after, unless a blow or its own run has it busy. */
			step(game, foe) {
				let { kind } = foe.action;
				if (kind === "hunt" || kind === "rest")
					foe.facing = facingOf(directionTo(foe, quarryOf(game, foe)));
				return false;
			},
		},
	},
};
