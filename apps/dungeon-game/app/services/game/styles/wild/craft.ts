/**
 * What the monsters of no stratum do that no other one does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../../engine";
import type { Foe } from "../../types";
import type { StyleCraft } from "../craft";

import { DROPS } from "../../balance";
import { findEquipment } from "../../loot";
import { chanceIn } from "../../luck";
import { leaveItem } from "../../pack";

import { SWALLOWED } from "./gel-cube";
import { MIMICS } from "./mimic";
import { LID } from "./wandering-eye";

/** Whether the lid of an eye is shut: it opens to aim, and it takes its rest after the ray to close. */
export function isLidShut({ action }: Pick<Foe, "action">): boolean {
	return action.kind === "idle" || action.kind === "hunt";
}

/** Leaves the piece a monster had inside, as good as its luck says. */
function giveBack(game: Game, foe: Foe, { luck }: { luck: number }): void {
	if (foe.isSpawned === true) return;
	let making = {
		level: Math.max(1, game.floor),
		luck,
		most: DROPS.most,
		...chanceIn(game),
	};
	leaveItem(game, findEquipment(game.seed, game.progress, making), foe);
}

/** What each one does. */
export const WILD_CRAFT: StyleCraft = {
	monsters: {
		mimic: {
			/** Leaves what it had swallowed: always a piece, and better than those of its floor. */
			fall: (game, foe) => giveBack(game, foe, MIMICS),
		},
		"gel-cube": {
			/** Leaves what still floated in it, a piece like any other of its floor. */
			fall: (game, foe) => giveBack(game, foe, SWALLOWED),
		},
		"wandering-eye": {
			/** Stops most of a hit with the lid, unless it is open to shoot. */
			take(_game, foe, hit) {
				return isLidShut(foe) ? { ...hit, power: hit.power * LID.lets } : hit;
			},
		},
	},
};
