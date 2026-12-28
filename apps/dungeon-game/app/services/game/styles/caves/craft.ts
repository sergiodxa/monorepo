/**
 * What the monsters of the caves do that no other one does: the fire a goblin mage burns itself with when a spell
 * goes wrong.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../../engine";
import type { Foe } from "../../types";
import type { StyleCraft } from "../craft";

import { blowOf } from "../../last-blow";
import { trapPower } from "../../world/traps";

import { GOBLIN_MAGE, MISFIRE } from "./goblin-mage";

/** The spells each goblin mage has begun, and whether the one under way is going wrong. */
const SPELLS = new WeakMap<Foe, { cast: number; isWrong: boolean; isReading: boolean }>();

/** Whether the spell a goblin mage is casting is about to go off in its hands. */
export function isMisfiring(foe: Foe): boolean {
	return foe.action.kind === "windup" && SPELLS.get(foe)?.isWrong === true;
}

/** Sets off a spell in the hands of the one who was casting it, which burns whoever is near, foes included. */
function misfire(game: Game, foe: Foe): void {
	(game.room.bursts ??= []).push({
		x: foe.x,
		y: foe.y,
		kind: "fire",
		radius: MISFIRE.radius,
		time: 0,
		lands: MISFIRE.lands,
		lasts: 0,
		power: trapPower(game.floor, MISFIRE.power),
		effects: { burn: 1 },
		tied: false,
		follows: false,
		by: blowOf(game.room, foe),
		foes: MISFIRE.foes,
		damage: "fire",
	});
	foe.action = { kind: "rest", time: 0, length: MISFIRE.rests };
}

/** What each one does. */
export const CAVES_CRAFT: StyleCraft = {
	monsters: {
		"goblin-mage": {
			/** Counts its spells, and has one out of every few go wrong as it ends. */
			step(game, foe) {
				let spells = SPELLS.get(foe) ?? { cast: 0, isWrong: false, isReading: false };
				SPELLS.set(foe, spells);
				let isReading = foe.action.kind === "windup";
				if (isReading && !spells.isReading) {
					spells.cast++;
					spells.isWrong = spells.cast % MISFIRE.every === 0;
				}
				spells.isReading = isReading;
				let [move] = GOBLIN_MAGE.species.moves;
				if (!spells.isWrong || !isReading || foe.action.time < move!.windup * 0.9) return false;
				misfire(game, foe);
				return false;
			},
		},
	},
};
