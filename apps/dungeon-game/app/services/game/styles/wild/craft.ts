/**
 * What the monsters of no stratum do that no other one does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleCraft } from "../craft";

import { findEquipment } from "../../loot";
import { takenIn } from "../../named/having";
import { leaveItem } from "../../pack";

import { MIMICS } from "./mimic";

/** What each one does. */
export const WILD_CRAFT: StyleCraft = {
	monsters: {
		mimic: {
			/** Leaves what it had swallowed: always a piece, and better than those of its floor. */
			fall(game, foe) {
				if (foe.isSpawned === true) return;
				let making = { level: Math.max(1, game.floor), luck: MIMICS.luck, taken: takenIn(game) };
				leaveItem(game, findEquipment(game.seed, game.progress, making), foe);
			},
		},
	},
};
