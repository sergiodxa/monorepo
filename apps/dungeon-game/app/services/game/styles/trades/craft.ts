/**
 * What the ones with a trade do besides their attacks: the goblin with a shield loses its courage along with it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe } from "../../types";
import type { StyleCraft } from "../craft";

import { mindOf } from "../../foes/mind";

import { LID } from "./goblin-shield";

/** The goblins that still had their lid at the last step. */
const COVERED = new WeakSet<Foe>();

/** What each one does. */
export const TRADES_CRAFT: StyleCraft = {
	monsters: {
		"goblin-shield": {
			/** Runs away for a while as soon as its lid breaks. */
			step(_game, foe) {
				if ((foe.shield ?? 0) > 0) COVERED.add(foe);
				else if (COVERED.delete(foe))
					mindOf(foe).afraid = { left: LID.runs, isBare: false, spreads: false };
				return false;
			},
		},
	},
};
